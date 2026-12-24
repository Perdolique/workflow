import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import timers from 'node:timers/promises'
import { debuglog, isDeepStrictEqual, styleText } from 'node:util'
import { SetupProgress, supportsProgress } from './setup-progress.ts'

type CodexRequest = (method: string, params: Record<string, unknown>) => Promise<unknown>

const authenticationMethods = ['none', 'oauth', 'api-key'] as const
const codexServerName = /^[a-zA-Z0-9_:@/.-]+$/
const defaultStartupTimeoutSeconds = 30
const minimumRowIntervalMs = 500
const debug = debuglog('workflow-mcp')

interface McpEntry {
  config: Record<string, unknown>;
  authentication: typeof authenticationMethods[number];
  installByDefault?: boolean;
}

type McpCatalogue = Record<string, McpEntry>

interface LayerSource {
  type: string;
}

interface ConfigLayer {
  name: LayerSource;
  version: string;
  config: Record<string, unknown>;
}

interface ConfigReadResult {
  layers: ConfigLayer[] | null;
}

interface RpcError {
  message: string;
}

interface RpcResponse {
  id?: number;
  error?: RpcError;
  result?: unknown;
}

interface AddedMcp {
  status: 'added';
  name: string;
  sameUrl: string[];
  invalidAliases?: string[];
}

interface SkippedMcp {
  status: 'skipped';
  name: string;
  existingName?: string;
}

type McpSetupResult = (AddedMcp | SkippedMcp) & {
  oauthServer?: string;
}

interface OAuthSignIn {
  request: CodexRequest;
  confirm: (name: string) => Promise<boolean>;
  signIn: (name: string) => Promise<void>;
}

interface McpAuthStatus {
  name: string;
  authStatus: string;
  toolsError?: string | null;
}

interface McpStatusResult {
  data: McpAuthStatus[];
}

class SetupCancelled extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readCatalogue(value: unknown): McpCatalogue {
  if (!isRecord(value)) throw new Error('Expected the MCP catalogue to be a JSON object.')

  for (const [name, entry] of Object.entries(value)) {
    if (!isRecord(entry) || !isRecord(entry.config)) throw new Error(`Missing Codex configuration for ${name}.`)

    const { authentication, installByDefault } = entry

    if (!authenticationMethods.some(method => method === authentication)) {
      throw new Error(`Unknown authentication method for ${name}.`)
    }

    if (installByDefault !== undefined && typeof installByDefault !== 'boolean') {
      throw new Error(`Expected a boolean installByDefault for ${name}.`)
    }
  }

  return value as McpCatalogue
}

function httpConnection(server: unknown) {
  if (!isRecord(server) || typeof server.url !== 'string' || 'command' in server) return

  // Match Codex's precedence for the current seconds field and the legacy milliseconds field.
  const legacyTimeout = typeof server.startup_timeout_ms === 'number' ? server.startup_timeout_ms / 1000 : defaultStartupTimeoutSeconds
  const startupTimeoutSeconds = server.startup_timeout_sec ?? legacyTimeout

  return {
    url: server.url,
    startupTimeoutSeconds,
    environment: server.environment_id ?? 'local',
    auth: server.auth ?? 'oauth',
    bearerTokenEnvVar: server.bearer_token_env_var,
    headers: server.http_headers ?? {},
    envHeaders: server.env_http_headers ?? {},
    headersHelper: server.http_headers_helper,
    oauth: server.oauth ?? {},
    oauthResource: server.oauth_resource,
    scopes: server.scopes
  }
}

function canCheckOAuth(server: unknown) {
  if (!isRecord(server) || server.enabled === false) return false

  const connection = httpConnection(server)

  if (connection?.auth !== 'oauth' || connection.environment !== 'local') return false

  if (connection.bearerTokenEnvVar !== undefined || connection.headersHelper !== undefined) return false

  const headerTables = [connection.headers, connection.envHeaders]

  const hasAuthorization = headerTables.some(headers => {
    if (!isRecord(headers)) return false

    const names = Object.keys(headers)

    return names.some(name => name.toLowerCase() === 'authorization')
  })

  return !hasAuthorization
}

export async function setupMcp(catalogue: McpCatalogue, names: string[], request: CodexRequest) {
  const available = Object.keys(catalogue)
  const defaults = available.filter(name => catalogue[name].installByDefault !== false)
  const selected = names.length ? [...new Set(names)] : defaults
  const unknown = selected.filter(name => !Object.hasOwn(catalogue, name))

  if (unknown.length) {
    throw new Error(`Unknown MCP server(s): ${unknown.join(', ')}. Available: ${available.join(', ')}.`)
  }

  const config = await request('config/read', { includeLayers: true }) as ConfigReadResult
  const userLayer = config.layers?.find(layer => layer.name.type === 'user')

  if (!userLayer) throw new Error('Codex did not return its user configuration layer.')

  const existing = userLayer.config.mcp_servers ?? {}

  if (!isRecord(existing)) throw new Error('Expected mcp_servers to be a TOML table.')

  const connections = Object.entries(existing).flatMap(([name, server]) => {
    const connection = httpConnection(server)

    return connection ? [{
      name,
      connection
    }] : []
  })

  const results: McpSetupResult[] = []

  for (const name of selected) {
    if (Object.hasOwn(existing, name)) {
      results.push({
        status: 'skipped',
        name
      })

      continue
    }

    const connection = httpConnection(catalogue[name].config)
    const sameUrl = connection ? connections.filter(candidate => candidate.connection.url === connection.url) : []

    // Codex accepts other names in TOML but refuses to start connections that use them.
    const usable = sameUrl.filter(candidate => codexServerName.test(candidate.name))
    const match = usable.find(candidate => isDeepStrictEqual(candidate.connection, connection))

    if (match) {
      results.push({
        status: 'skipped',
        name,
        existingName: match.name
      })

      continue
    }

    const differentConnections = usable.map(candidate => candidate.name)
    const invalid = sameUrl.filter(candidate => !codexServerName.test(candidate.name))
    const invalidAliases = invalid.map(candidate => candidate.name)

    const result: AddedMcp = {
      status: 'added',
      name,
      sameUrl: differentConnections
    }

    if (invalidAliases.length) result.invalidAliases = invalidAliases

    results.push(result)

    if (connection) connections.push({
      name,
      connection
    })
  }

  const added = results.filter(result => result.status === 'added')

  if (added.length) {
    const entries = added.map(({ name }) => {
      const { config } = catalogue[name]

      if (name === 'openpencil-local' && process.platform === 'linux' && process.env.WSL_DISTRO_NAME) {
        return [name, {
          ...config,
          command: 'openpencil-mcp.exe',
          env_vars: ['WSL_INTEROP', 'WSL_DISTRO_NAME']
        }]
      }

      return [name, config]
    })

    const servers = Object.fromEntries(entries)

    await request('config/batchWrite', {
      expectedVersion: userLayer.version,

      edits: [{
        keyPath: 'mcp_servers',
        mergeStrategy: 'upsert',
        value: servers
      }]
    })
  }

  for (const server of results) {
    if (catalogue[server.name].authentication !== 'oauth') continue

    const name = server.status === 'skipped' ? server.existingName ?? server.name : server.name
    const effective = Object.hasOwn(existing, name) ? existing[name] : catalogue[name].config

    if (canCheckOAuth(effective)) server.oauthServer = name
  }

  return results
}

async function offerOAuthSignIn(name: string, { request, confirm, signIn }: OAuthSignIn) {
  let status: McpAuthStatus | undefined

  try {
    const result = await request('mcpServerStatus/list', {
      detail: 'toolsAndAuthOnly',
      serverName: name
    }) as McpStatusResult

    status = result.data.find(server => server.name === name)
  } catch (error) {
    debug('Could not check OAuth sign-in for %s: %O', name, error)
    console.warn(`Could not check OAuth sign-in for ${name}.`)

    return
  }

  const supportsOAuth = status?.authStatus === 'notLoggedIn' || status?.authStatus === 'oAuth'
  const authenticationRequired = /\b(?:(?:re)?authentication|auth)(?: is)? required\b|\b(?:401 Unauthorized|token expired)\b/i.test(status?.toolsError ?? '')

  if (!supportsOAuth || !authenticationRequired) {
    if (!status || status.authStatus === 'unknown' || status.toolsError) {
      console.warn(`Could not verify OAuth sign-in for ${name}.`)
    }

    return
  }

  if (!await confirm(name)) return

  try {
    await signIn(name)
  } catch (error) {
    debug('Sign-in did not complete for %s: %O', name, error)
    console.warn(`Sign-in did not complete for ${name}.`)
  }
}

export async function reportSetup(results: readonly McpSetupResult[], oauth?: OAuthSignIn) {
  if (!results.length) console.log('No default MCP servers in the catalogue.')

  const checked = new Set<string>()

  for (const [index, result] of results.entries()) {
    const { name, oauthServer } = result

    if (result.status === 'added') {
      const { sameUrl, invalidAliases } = result
      const status = styleText('green', 'Added')
      const warnings: string[] = []

      if (sameUrl.length) {
        const names = sameUrl.join(', ')

        warnings.push(`same URL as ${names}, different connection settings`)
      }

      if (invalidAliases?.length) {
        const names = invalidAliases.join(', ')

        warnings.push(`same URL as invalid Codex server name: ${names}`)
      }

      const details = warnings.join('. ')
      const warning = styleText('yellow', `(${details})`)
      const note = details ? `  ${warning}` : ''

      console.log(`${status}    ${name}${note}`)
    } else {
      const { existingName } = result
      const status = styleText('yellow', 'Skipped')
      const note = existingName ? `  (already configured as ${existingName})` : ''

      console.log(`${status}  ${name}${note}`)
    }

    const startedAt = performance.now()

    if (oauth && oauthServer && !checked.has(oauthServer)) {
      checked.add(oauthServer)
      await offerOAuthSignIn(oauthServer, oauth)
    }

    if (!oauth || index === results.length - 1) continue

    const elapsed = performance.now() - startedAt
    const remaining = Math.ceil(minimumRowIntervalMs - elapsed)

    if (remaining > 0) await timers.setTimeout(remaining)
  }
}

function confirmSignIn(name: string) {
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout
  })

  return new Promise<boolean>((resolve, reject) => {
    terminal.once('close', () => resolve(false))

    terminal.once('SIGINT', () => {
      process.stdout.write('\n')
      reject(new SetupCancelled())
      terminal.close()
    })

    terminal.question(`Sign in to ${name} now? [Y/n] `, answer => {
      const choice = answer.trim().toLowerCase()

      resolve(choice === '' || choice === 'y' || choice === 'yes')
      terminal.close()
    })
  })
}

async function signInToMcp(name: string) {
  const args = ['mcp', 'login', '--', name]
  const login = spawn('codex', args, { stdio: 'inherit' })
  let exitCode: number | null

  try {
    [exitCode] = await once(login, 'close')
  } catch (error) {
    if (process.platform !== 'win32' || !isRecord(error) || error.code !== 'ENOENT') throw error

    // cmd.exe is needed for codex.cmd. Allow spaces inside the quotes and exclude shell syntax.
    if (!name || /[^a-zA-Z0-9_:@/. -]/.test(name)) throw new Error('This MCP server name requires a native Codex executable.')

    const command = `codex mcp login -- "${name}"`

    const shim = spawn(command, {
      shell: true,
      stdio: 'inherit'
    })

    const [code] = await once(shim, 'close')

    exitCode = code
  }

  if (exitCode !== 0) throw new Error('Codex login failed.')
}

async function main() {
  const cataloguePath = new URL('../non-standard/codex/mcp-servers.json', import.meta.url)
  const source = await readFile(cataloguePath, 'utf8')
  const value = JSON.parse(source)
  const catalogue = readCatalogue(value)
  const args = process.argv.slice(2)
  const names = args[0] === '--' ? args.slice(1) : args

  if (names.includes('--help') || names.includes('-h')) {
    console.log('Usage: pnpm run setup:mcp [-- name ...]')

    for (const [name, entry] of Object.entries(catalogue)) {
      const optional = entry.installByDefault === false ? ', optional' : ''

      console.log(`  ${name}  (${entry.authentication}${optional})`)
    }

    return
  }

  const interactive = process.stdin.isTTY && process.stdout.isTTY
  const progress = interactive && supportsProgress ? new SetupProgress() : undefined

  // Keep the shell command fixed so Windows can resolve codex.cmd as well.
  const app = spawn('codex app-server --strict-config', {
    shell: true,
    stdio: ['pipe', 'pipe', 'pipe']
  })

  const lines = createInterface({ input: app.stdout })

  const diagnostics = createInterface({
    input: app.stderr,
    crlfDelay: Infinity
  })

  const replies = lines[Symbol.asyncIterator]()
  let nextId = 0
  let checkingOAuth = false

  diagnostics.on('line', line => {
    if (checkingOAuth && line.includes('rmcp::transport::worker:') && line.includes('when AuthRequired(AuthRequiredError')) {
      if (debug.enabled) progress?.clear()

      debug('%s', line)
    } else {
      progress?.clear()
      process.stderr.write(`${line}\n`)
    }
  })

  async function send(message: Record<string, unknown>) {
    const payload = JSON.stringify({
      jsonrpc: '2.0',
      ...message
    })

    await new Promise<void>((resolve, reject) => {
      app.stdin.write(`${payload}\n`, error => {
        if (error) reject(error)
        else resolve()
      })
    })
  }

  async function request(method: string, params: Record<string, unknown>) {
    const id = ++nextId

    await send({
      id,
      method,
      params
    })

    for (let line = await replies.next(); !line.done; line = await replies.next()) {
      const reply = JSON.parse(line.value) as RpcResponse

      if (reply.id !== id) continue

      if (reply.error) throw new Error(`${method}: ${reply.error.message}`)

      return reply.result
    }

    throw new Error(`Codex app server stopped before replying to ${method}.`)
  }

  async function requestWithOAuthProgress(method: string, params: Record<string, unknown>) {
    checkingOAuth = true

    const label = `Checking OAuth for ${params.serverName}`

    progress?.startTask(label)

    try {
      return await request(method, params)
    } finally {
      // The reply and an already-pending diagnostic can arrive on separate streams in either order.
      await timers.setImmediate()

      checkingOAuth = false

      progress?.stop()
    }
  }

  // Failed writes reach send's callback. Handle the parallel stream event too.
  app.stdin.on('error', () => {})

  try {
    progress?.startTask('Starting Codex')
    await once(app, 'spawn')

    await request('initialize', { clientInfo: {
      name: 'workflow_setup_mcp',
      version: '1.0'
    } })

    await send({ method: 'initialized' })
    progress?.startTask('Configuring MCP servers')

    const results = await setupMcp(catalogue, names, request)

    progress?.stop()

    const oauth = interactive ? {
      request: requestWithOAuthProgress,
      confirm: confirmSignIn,
      signIn: signInToMcp
    } : undefined

    await reportSetup(results, oauth)
  } finally {
    progress?.stop()
    app.stdin.end()
    lines.close()
  }
}

if (import.meta.main) {
  try {
    await main()
  } catch (error) {
    if (error instanceof SetupCancelled) {
      process.exitCode = 130
    } else {
      const message = error instanceof Error ? error.message : String(error)

      console.error(message)

      process.exitCode = 1
    }
  }
}
