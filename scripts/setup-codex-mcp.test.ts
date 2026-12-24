import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import timers from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify, stripVTControlCharacters } from 'node:util'
import { reportSetup, setupMcp } from './setup-codex-mcp.ts'

const template = {
  keyedDocs: {
    url: 'https://docs.example.invalid/mcp',
    env_http_headers: { DOCS_API_KEY: 'DOCS_API_KEY' }
  },

  vuetify: {
    url: 'https://mcp.vuetifyjs.com/mcp',
    tools: { get_exposed_exports: { approval_mode: 'approve' } }
  },

  canvas: { url: 'https://canvas.example.invalid/mcp' }
}

const catalogue = {
  keyedDocs: {
    config: template.keyedDocs,
    authentication: 'api-key'
  },

  vuetify: {
    config: template.vuetify,
    authentication: 'none'
  },

  canvas: {
    config: template.canvas,
    authentication: 'oauth'
  },

  manualServer: {
    config: { url: 'https://manual.example.invalid/mcp' },
    authentication: 'none',
    installByDefault: false
  }
} as const

function fixture(servers: Record<string, unknown> = {}) {
  const writes: Record<string, unknown>[] = []

  async function request(method: string, params: Record<string, unknown>) {
    if (method === 'config/read') {
      assert.deepEqual(params, { includeLayers: true })

      return {
        layers: [
          {
          name: { type: 'system' },
          version: 'system-version',
          config: {}
        },
          {
          name: { type: 'user' },
          version: 'user-version',
          config: { mcp_servers: servers }
        }
        ]
      }
    }

    assert.equal(method, 'config/batchWrite')
    writes.push(params)

    return { status: 'ok' }
  }

  return {
    request,
    writes
  }
}

test('the installed catalogue uses Context7 OAuth and only local OpenPencil', async () => {
  const path = new URL('../non-standard/codex/mcp-servers.json', import.meta.url)
  const source = await readFile(path, 'utf8')
  const entries = JSON.parse(source)
  const { request } = fixture()
  const results = await setupMcp(entries, [], request)
  const context7 = results.find(result => result.name === 'context7')

  assert.deepEqual(context7, {
    status: 'added',
    name: 'context7',
    sameUrl: [],
    oauthServer: 'context7'
  })

  const pencilNames = Object.keys(entries).filter(name => name.startsWith('openpencil'))
  const pencil = results.find(result => result.name === 'openpencil-local')

  assert.deepEqual(pencilNames, ['openpencil-local'])

  assert.deepEqual(pencil, {
    status: 'added',
    name: 'openpencil-local',
    sameUrl: []
  })

  assert.equal(entries['openpencil-local'].authentication, 'none')
  assert.ok(!Object.hasOwn(entries, 'openaiDeveloperDocs'))
  assert.ok(!Object.hasOwn(entries, 'cloudflare-api'))
  assert.deepEqual(entries.context7.config, { url: 'https://mcp.context7.com/mcp/oauth' })
})

test('uses the Windows OpenPencil client from WSL and the native client elsewhere', async t => {
  const path = new URL('../non-standard/codex/mcp-servers.json', import.meta.url)
  const source = await readFile(path, 'utf8')
  const entries = JSON.parse(source)

  t.mock.property(process, 'platform', 'linux')
  t.mock.property(process, 'env', { WSL_DISTRO_NAME: 'Ubuntu' })

  const wsl = fixture()

  await setupMcp(entries, ['openpencil-local'], wsl.request)

  assert.partialDeepStrictEqual(wsl.writes, [{
    edits: [{ value: {
      'openpencil-local': {
        command: 'openpencil-mcp.exe',
        env_vars: ['WSL_INTEROP', 'WSL_DISTRO_NAME'],
        startup_timeout_sec: 30
      }
    } }]
  }])

  delete process.env.WSL_DISTRO_NAME

  const native = fixture()

  await setupMcp(entries, ['openpencil-local'], native.request)

  assert.partialDeepStrictEqual(native.writes, [{
    edits: [{ value: { 'openpencil-local': {
      command: 'openpencil-mcp',
      startup_timeout_sec: 30
    } } }]
  }])
})

test('adds only missing default servers in one versioned write', async () => {
  const { request, writes } = fixture({
    canvas: {
      url: 'https://example.invalid/custom',
      enabled: false
    },

    unrelated: { command: 'my-server' }
  })

  const result = await setupMcp(catalogue, [], request)

  assert.deepEqual(result, [{
      status: 'added',
      name: 'keyedDocs',
      sameUrl: []
    }, {
      status: 'added',
      name: 'vuetify',
      sameUrl: []
    }, {
      status: 'skipped',
      name: 'canvas'
    }])

  assert.deepEqual(writes, [{
    expectedVersion: 'user-version',

    edits: [{
      keyPath: 'mcp_servers',
      mergeStrategy: 'upsert',

      value: {
        keyedDocs: {
          url: 'https://docs.example.invalid/mcp',
          env_http_headers: { DOCS_API_KEY: 'DOCS_API_KEY' }
        },

        vuetify: {
          url: 'https://mcp.vuetifyjs.com/mcp',
          tools: { get_exposed_exports: { approval_mode: 'approve' } }
        }
      }
    }]
  }])
})

test('installs only selected names and writes nothing when they already exist', async () => {
  const initial = fixture()
  const result = await setupMcp(catalogue, ['canvas', 'canvas'], initial.request)

  assert.deepEqual(result, [{
    status: 'added',
    name: 'canvas',
    sameUrl: [],
    oauthServer: 'canvas'
  }])

  assert.deepEqual(initial.writes, [{
    expectedVersion: 'user-version',

    edits: [{
      keyPath: 'mcp_servers',
      mergeStrategy: 'upsert',
      value: { canvas: { url: 'https://canvas.example.invalid/mcp' } }
    }]
  }])

  const rerun = fixture({ canvas: template.canvas })
  const repeated = await setupMcp(catalogue, ['canvas'], rerun.request)

  assert.deepEqual(repeated, [{
    status: 'skipped',
    name: 'canvas',
    oauthServer: 'canvas'
  }])

  assert.deepEqual(rerun.writes, [])
})

test('installs an optional server when explicitly requested', async () => {
  const { request, writes } = fixture()
  const result = await setupMcp(catalogue, ['manualServer'], request)

  assert.deepEqual(result, [{
    status: 'added',
    name: 'manualServer',
    sameUrl: []
  }])

  assert.deepEqual(writes, [{
    expectedVersion: 'user-version',

    edits: [{
      keyPath: 'mcp_servers',
      mergeStrategy: 'upsert',
      value: { manualServer: { url: 'https://manual.example.invalid/mcp' } }
    }]
  }])
})

test('skips an equivalent HTTP connection configured under another name', async () => {
  const { request, writes } = fixture({
    'my-docs': {
      url: 'https://docs.example.invalid/mcp',
      env_http_headers: { DOCS_API_KEY: 'DOCS_API_KEY' },
      environment_id: 'local',
      auth: 'oauth',
      enabled: false
    }
  })

  const result = await setupMcp(catalogue, ['keyedDocs'], request)

  assert.deepEqual(result, [{
    status: 'skipped',
    name: 'keyedDocs',
    existingName: 'my-docs'
  }])

  assert.deepEqual(writes, [])
})

test('adds distinct connections and reports existing names with the same full URL', async () => {
  const { request, writes } = fixture({
    'my-docs': {
      url: 'https://docs.example.invalid/mcp',
      env_http_headers: { DOCS_API_KEY: 'OTHER_DOCS_KEY' }
    },

    'cloud-scoped': {
      url: 'https://canvas.example.invalid/mcp',
      scopes: ['documents:read']
    },

    'cloud-remote': {
      url: 'https://canvas.example.invalid/mcp',
      environment_id: 'remote-executor'
    },

    'vuetify-preview': { url: 'https://mcp.vuetifyjs.com/mcp?profile=preview' }
  })

  const result = await setupMcp(catalogue, [], request)

  assert.deepEqual(result, [
      {
      status: 'added',
      name: 'keyedDocs',
      sameUrl: ['my-docs']
    },
      {
      status: 'added',
      name: 'vuetify',
      sameUrl: []
    },
      {
      status: 'added',
      name: 'canvas',
      sameUrl: ['cloud-scoped', 'cloud-remote'],
      oauthServer: 'canvas'
    }
  ])

  assert.deepEqual(writes, [{
    expectedVersion: 'user-version',

    edits: [{
      keyPath: 'mcp_servers',
      mergeStrategy: 'upsert',
      value: template
    }]
  }])
})

test('compares startup timeouts using Codex units and precedence', async () => {
  const name = 'canvas'
  const config = template[name]

  const entries = {
    [name]: {
      config: {
        ...config,
        startup_timeout_sec: 0.1
      },

      authentication: 'oauth'
    }
  } as const

  const alternate = {
    'fast-legacy': {
      ...config,
      startup_timeout_ms: 100
    },

    'fast-seconds': {
      ...config,
      startup_timeout_sec: 0.1,
      startup_timeout_ms: 10
    }
  }

  const different = fixture(alternate)
  const result = await setupMcp(catalogue, [name], different.request)

  assert.deepEqual(result, [{
    status: 'added',
    name,
    sameUrl: ['fast-legacy', 'fast-seconds'],
    oauthServer: name
  }])

  assert.equal(different.writes.length, 1)

  for (const [alias, matching] of Object.entries(alternate)) {
    const existing = fixture({ [alias]: matching })
    const matchingResult = await setupMcp(entries, [name], existing.request)

    assert.deepEqual(matchingResult, [{
      status: 'skipped',
      name,
      existingName: alias,
      oauthServer: alias
    }])

    assert.deepEqual(existing.writes, [])
  }

  const sameDefault = fixture({ 'default-timeout': {
    ...config,
    startup_timeout_sec: 30
  } })

  const defaultResult = await setupMcp(catalogue, [name], sameDefault.request)

  assert.deepEqual(defaultResult, [{
    status: 'skipped',
    name,
    existingName: 'default-timeout',
    oauthServer: 'default-timeout'
  }])

  assert.deepEqual(sameDefault.writes, [])
})

test('adds a usable server when an equivalent alias cannot start in Codex', async () => {
  const { request } = fixture({ 'my canvas': template.canvas })
  const result = await setupMcp(catalogue, ['canvas'], request)

  assert.deepEqual(result, [{
    status: 'added',
    name: 'canvas',
    sameUrl: [],
    invalidAliases: ['my canvas'],
    oauthServer: 'canvas'
  }])
})

test('rejects unknown names before trying to update the config', async () => {
  await assert.rejects(setupMcp(catalogue, ['keyedDocs', 'typo'], async () => {
    assert.fail('Unexpected Codex request')
  }), /Unknown MCP server\(s\): typo\. Available: keyedDocs, vuetify, canvas, manualServer\./)
})

test('checks a skipped OAuth alias while leaving an explicit bearer configuration alone', async () => {
  const entries = {
    ...catalogue,

    figma: {
      config: { url: 'https://mcp.figma.com/mcp' },
      authentication: 'oauth'
    }
  } as const

  const { request, writes } = fixture({
    'my-canvas': { url: 'https://canvas.example.invalid/mcp' },

    figma: {
      url: 'https://mcp.figma.com/mcp',
      bearer_token_env_var: 'FIGMA_TOKEN'
    }
  })

  const result = await setupMcp(entries, ['canvas', 'figma'], request)

  assert.deepEqual(result, [{
    status: 'skipped',
    name: 'canvas',
    existingName: 'my-canvas',
    oauthServer: 'my-canvas'
  }, {
    status: 'skipped',
    name: 'figma'
  }])

  assert.deepEqual(writes, [])
})

test('reports each server and finishes its OAuth check and prompt before moving to the next', async t => {
  const states = {
    'signed-in': { authStatus: 'oAuth' },
    keyless: { authStatus: 'notLoggedIn' },

    unavailable: {
      authStatus: 'notLoggedIn',
      toolsError: 'The connection timed out'
    },

    declined: {
      authStatus: 'notLoggedIn',
      toolsError: 'Transport error: Auth required'
    },

    'expired-token': {
      authStatus: 'notLoggedIn',
      toolsError: 'MCP startup failed: Token expired'
    },

    failed: {
      authStatus: 'oAuth',
      toolsError: 'MCP startup failed: 401 Unauthorized'
    },

    'my-figma': {
      authStatus: 'notLoggedIn',
      toolsError: 'Auth required'
    }
  }

  const names = Object.keys(states)

  const results = names.map(name => ({
    status: 'skipped' as const,
    name,
    oauthServer: name
  }))

  const events: string[] = []
  const prompts: string[] = []
  const logins: string[] = []
  const warnings: string[] = []
  const prompted = Promise.withResolvers<void>()
  const answer = Promise.withResolvers<boolean>()

  t.mock.method(console, 'log', (line: string) => events.push(stripVTControlCharacters(line)))
  t.mock.method(console, 'warn', (message: string) => warnings.push(message))
  t.mock.method(timers, 'setTimeout', async () => {})

  const reporting = reportSetup(results, {
    async request(method, params) {
      const name = params.serverName as keyof typeof states

      events.push(`check ${name}`)
      assert.equal(method, 'mcpServerStatus/list')

      assert.deepEqual(params, {
        detail: 'toolsAndAuthOnly',
        serverName: name
      })

      return { data: [{
        name,
        ...states[name]
      }] }
    },

    async confirm(name) {
      prompts.push(name)

      if (name === 'declined') {
        prompted.resolve()

        return answer.promise
      }

      return name !== 'expired-token'
    },

    async signIn(name) {
      logins.push(name)

      if (name === 'failed') throw new Error('Provider failed')
    }
  })

  await Promise.race([prompted.promise, reporting])

  try {
    assert.deepEqual(events, [
      'Skipped  signed-in', 'check signed-in',
      'Skipped  keyless', 'check keyless',
      'Skipped  unavailable', 'check unavailable',
      'Skipped  declined', 'check declined'
    ])
  } finally {
    answer.resolve(false)

    await reporting
  }

  assert.deepEqual(prompts, ['declined', 'expired-token', 'failed', 'my-figma'])
  assert.deepEqual(logins, ['failed', 'my-figma'])
  assert.deepEqual(warnings, ['Could not verify OAuth sign-in for unavailable.', 'Sign-in did not complete for failed.'])
})

test('paces interactive rows by the remaining time after OAuth', async t => {
  const results = [
    {
      status: 'skipped',
      name: 'public'
    },
    {
      status: 'skipped',
      name: 'fast',
      oauthServer: 'fast'
    },
    {
      status: 'skipped',
      name: 'slow',
      oauthServer: 'slow'
    },
    {
      status: 'skipped',
      name: 'final'
    }
  ] as const

  const rowTimes: number[] = []
  const waits: number[] = []
  let now = 0

  t.mock.method(performance, 'now', () => now)
  t.mock.method(console, 'log', () => rowTimes.push(now))

  t.mock.method(timers, 'setTimeout', async (ms: number) => {
    waits.push(ms)

    now += ms
  })

  await reportSetup(results, {
    async request(_method, { serverName }) {
      now += serverName === 'fast' ? 150 : 650

      return { data: [{
        name: serverName,
        authStatus: 'oAuth'
      }] }
    },

    confirm: async () => assert.fail('Already signed in'),
    signIn: async () => assert.fail('Already signed in')
  })

  assert.deepEqual(rowTimes, [0, 500, 1000, 1650])
  assert.deepEqual(waits, [500, 350])

  rowTimes.length = 0
  waits.length = 0

  await reportSetup(results)
  assert.deepEqual(rowTimes, [1650, 1650, 1650, 1650])
  assert.deepEqual(waits, [])
})

async function runMcpCli(mode: 'interactive' | 'redirected' | 'windows') {
  const server = `
const lines = require('node:readline').createInterface({ input: process.stdin });
lines.on('line', line => {
  const { id, method } = JSON.parse(line);
  if (!id) return;
  let result = {};
  if (method === 'config/read') {
    result = { layers: [{ name: { type: 'user' }, config: {}, version: 'test' }] };
  }
  if (method === 'mcpServerStatus/list') {
    console.error('Server diagnostic');
    result = { data: [{ name: 'figma', authStatus: 'notLoggedIn', toolsError: 'Auth required' }] };
  }
  console.log(JSON.stringify({ id, result }));
});
`

  const serverCode = JSON.stringify(server)
  const interactive = mode !== 'redirected'

  const preload = `
import childProcess from 'node:child_process';
import { EventEmitter } from 'node:events';
import { syncBuiltinESMExports } from 'node:module';
const spawn = childProcess.spawn;
childProcess.spawn = command => {
  if (command.startsWith('codex app-server')) return spawn(process.execPath, ['-e', ${serverCode}]);
  const login = new EventEmitter();
  if (command === 'codex') {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    const error = Object.assign(new Error('Only codex.cmd is installed'), { code: 'ENOENT' });
    process.nextTick(() => login.emit('error', error));
  } else {
    console.log(command);
    process.nextTick(() => login.emit('close', 0));
  }
  return login;
};
syncBuiltinESMExports();
process.stdin.isTTY = process.stdout.isTTY = ${interactive};
process.env.TERM = 'xterm-256color';
`

  const encoded = encodeURIComponent(preload)
  const scriptUrl = new URL('./setup-codex-mcp.ts', import.meta.url)
  const script = fileURLToPath(scriptUrl)
  const exec = promisify(execFile)
  const args = ['--import', `data:text/javascript,${encoded}`, script, 'figma']
  const run = exec(process.execPath, args, { timeout: 5000 })
  const answer = mode === 'windows' ? 'y\n' : 'n\n'

  run.child.stdin?.end(answer)

  return run
}

test('animates MCP setup and restores the cursor before asking about OAuth', async () => {
  const { stdout, stderr } = await runMcpCli('interactive')
  const output = stripVTControlCharacters(stdout)

  assert.match(output, /[\u2800-\u28ff] Starting Codex.*[\u2800-\u28ff] Configuring MCP servers.*Added +figma/s)
  assert.match(output, /[\u2800-\u28ff] Checking OAuth for figma/)
  assert.match(stdout, /Added.*\x1b\[\?25l.*Checking OAuth.*\x1b\[\?25h.*Sign in to figma now\?/s)

  const prompt = stdout.split('Sign in to figma now?')[1]

  assert.doesNotMatch(prompt, /[\u2800-\u28ff]|\x1b\[\?25l/)
  assert.equal(stderr.trim(), 'Server diagnostic')
})

test('accepts a successful Windows login when only codex.cmd is available', async () => {
  const { stdout, stderr } = await runMcpCli('windows')

  assert.match(stdout, /codex mcp login -- "figma"/)
  assert.doesNotMatch(stderr, /Sign-in did not complete/)
})

test('keeps redirected MCP output free of animation and OAuth prompts', async () => {
  const { stdout, stderr } = await runMcpCli('redirected')
  const output = stripVTControlCharacters(stdout)

  assert.equal(output, 'Added    figma\n')
  assert.doesNotMatch(stdout, /\x1b\[\?25/)
  assert.equal(stderr, '')
})
