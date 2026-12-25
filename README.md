# Workflow - AI coding skills

A collection of reusable skills and assistant instructions that extend LLM capabilities with specialized knowledge and workflows.

## What's inside

### Skills

Reusable skills that provide specialized knowledge and capabilities:

| Skill | Description |
| --- | --- |
| [code-review](./skills/code-review/) | Review code changes and report issues |
| [code-review-comment-handling](./skills/code-review-comment-handling/) | Check code review comments and replies, explain findings, and draft responses |
| [cost-aware-development](./skills/cost-aware-development/) | Assess the cost impact of development decisions |
| [commit-creator](./skills/commit-creator/) | Create conventional commits and commit messages |
| [design-md](./skills/design-md/) | Document an existing design system in DESIGN.md from design files, code or a rendered site |
| [drizzle-orm](./skills/drizzle-orm/) | Write and review database queries with Drizzle ORM |
| [github-release](./skills/github-release/) | Create GitHub releases and release notes |
| [harness-evaluation](./skills/harness-evaluation/) | Study agent failures and compare changes to the agent setup |
| [implementation-workflow](./skills/implementation-workflow/) | Plan, implement, and verify repository changes |
| [instructions-master](./skills/instructions-master/) | Write and improve skills and assistant instructions |
| [markdownlint](./skills/markdownlint/) | Set up and troubleshoot Markdown linting |
| [penpot](./skills/penpot/) | Inspect and edit Penpot designs through MCP |
| [performance-optimisation](./skills/performance-optimisation/) | Plan and verify improvements to speed and resource use |
| [playwright-e2e-testing](./skills/playwright-e2e-testing/) | Write and maintain browser and API tests with Playwright |
| [pr-creator](./skills/pr-creator/) | Create and update GitHub pull requests |
| [repository-updater](./skills/repository-updater/) | Review and apply dependency and tooling updates |
| [test-audit](./skills/test-audit/) | Assess test quality and usefulness |
| [typescript-conventions](./skills/typescript-conventions/) | Use consistent conventions for TypeScript code |
| [ui-design-direction](./skills/ui-design-direction/) | Choose and review an app’s visual direction, create mockups or write a design brief |
| [vitest-unit-testing](./skills/vitest-unit-testing/) | Write and maintain TypeScript unit tests with Vitest |
| [vue-components](./skills/vue-components/) | Build and review Vue components and composables |
| [web-interface-conventions](./skills/web-interface-conventions/) | Build and review usable, accessible web interfaces |
| [web-to-native-adaptation](./skills/web-to-native-adaptation/) | Adapt web app changes to native mobile apps |

### Repository-local skills

| Skill | Description |
| --- | --- |
| [codex-release-review](./.agents/skills/codex-release-review/) | Review Codex CLI releases and audit this repository's configuration |
| [skill-freshness-audit](./.agents/skills/skill-freshness-audit/) | Check which skills need updates after changes to tools, services or models |

Use `$codex-release-review` for a Codex release and configuration audit. Use `$skill-freshness-audit` for the whole harness or add a skill name to narrow the check.

## Quick start

### Using skills

Install or update the global skills and Playwright CLI, including Chromium. Requires Git, Node.js 26 and Vite+ (`vp` and `vpx`). Run this command from the repository root on Windows, macOS, or Linux:

```sh
pnpm run setup:skills
```

To run setup directly from PowerShell on Windows:

```powershell
.\scripts\setup-global-skills.ps1
```

Setup checks installed skills while Git finds published Workflow skills under `skills/` without a GitHub API token. In a terminal, each check shows its count as soon as it finishes.

Once both checks pass, setup processes the repositories in parallel. In a terminal, each repository shows its first result as soon as it is ready, then adds a row every 150 ms. Several groups can grow at once. The progress bar counts results across all repositories. If space is limited, only the latest rows stay visible until the full group appears in the terminal history.

Use `--verbose` for details. Verbose and redirected output use a fixed repository order with no animation or delay. The log groups diagnostics by repository.

Setup logs each repository's results before animating them. If a batch fails, the report keeps confirmed successes and marks individual failures as `Failed`. An `Unverified` result can mean that the source no longer lists the skill. Check the log at the path shown.

If a command fails, setup waits for the other repositories to finish and skips the Playwright steps. Run setup again after fixing the error. Setup preserves your existing Playwright config.

Setup includes the full official Figma skill packages from [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide/tree/main/skills), including their references and scripts: `figma-use` for editable Figma elements through MCP, `figma-generate-library` for tokens, styles, and component libraries from code, `figma-generate-design` for screens built from design system components, and `figma-create-new-file` for new files.

To install only these Figma skills:

```bash
vpx skills add figma/mcp-server-guide --global --skill figma-use figma-generate-library figma-generate-design figma-create-new-file --agent universal --yes
```

The upstream Figma packages also link to separate Code Connect, Slides, and motion skills, which are outside this set. The token scope link in `figma-use/references/working-with-design-systems/wwds-variables.md` has the wrong relative path upstream; use `../../../figma-generate-library/references/token-creation.md` from that file instead.

Setup also installs the [`hono` skill](https://github.com/honojs/skills/tree/main/skills/hono) for building and testing Hono apps. To install it on its own, run the following command.

```bash
vpx skills add honojs/skills --global --skill hono --agent universal --yes
```

Start a new agent session after installation so it can discover the skills. If they are still missing, restart the agent app.

To install only the skills from this repository:

```bash
vpx skills add https://github.com/perdolique/workflow/tree/master/skills --global --skill '*' --agent universal --yes
```

### Non-standard coding assistant instructions

This repository includes my personal custom instructions for coding assistants. The canonical file is `non-standard/codex/AGENTS.md`; Copilot-specific files point to it where that setup is useful for my tools.

| File | Target | Description |
| --- | --- | --- |
| [AGENTS.md](./non-standard/codex/AGENTS.md) | Codex | Personal instructions that guide the assistant across projects |
| [config.toml](./non-standard/codex/config.toml) | Codex CLI, IDE, and desktop app | Personal Codex configuration |
| [personal.rules](./non-standard/codex/rules/personal.rules) | Codex command policy | Personal Codex execution rules |
| [copilot-instructions.md](./non-standard/copilot/copilot-instructions.md) | GitHub Copilot CLI | Symlink to the canonical Codex instructions |

#### Codex global instructions

Codex reads my global guidance from `~/.codex/AGENTS.md`.

```bash
mkdir -p ~/.codex
ln -s /path/to/workflow/non-standard/codex/AGENTS.md ~/.codex/AGENTS.md
```

#### Codex configuration

Copy the tracked configuration into a new Codex home:

```bash
mkdir -p ~/.codex
cp /path/to/workflow/non-standard/codex/config.toml ~/.codex/config.toml
```

Merge it manually when `~/.codex/config.toml` already exists.

#### Set up only MCP servers

Run `pnpm run setup:mcp` to add missing servers from [the MCP catalogue](non-standard/codex/mcp-servers.json) to your user config. The catalogue holds the Codex settings and authentication method for each server. Pass names after `--` to select specific servers:

```bash
pnpm run setup:mcp -- figma context7 openpencil-local
```

For `openpencil-local`, start the [OpenPencil Desktop MCP server](https://openpencil.dev/developers/mcp-server) and make sure the `openpencil-mcp` command from `@open-pencil/mcp` is on `PATH`. In WSL, setup uses `openpencil-mcp.exe` from Windows. The client connects to Desktop without a Codex OAuth login.

The command keeps existing entries. It skips servers with the same name or a valid Codex alias with the same full HTTP URL and connection settings. If there is no match, setup adds the catalogue entry and reports any existing entries with the same URL, including entries with invalid names.

In an interactive terminal, a spinner shows when Codex starts, configures servers or checks OAuth. Setup shows each server's result and offers sign-in if needed before moving to the next server. This includes servers already in the configuration. Status lines are at least 500 ms apart, including the time spent checking OAuth or signing in. Non-interactive runs only install missing entries.

Run `pnpm run setup:mcp -- figma` to check Figma again, or `codex mcp login <name>` to sign in directly.

Run `pnpm run setup:mcp -- --help` to see the available servers and how they authenticate. To switch an existing Context7 entry to OAuth, set its URL to `https://mcp.context7.com/mcp/oauth`, remove its API-key settings and run `codex mcp login context7`.

#### Penpot MCP

Run `pnpm run setup:mcp -- penpot` in a terminal to set up the hosted server and sign in.

Open the design file in Penpot and choose **MCP → Connect** in its toolbar. Signing in alone leaves the file disconnected. Keep the tab open and active while you work. See the [Penpot connection guide](https://help.penpot.app/mcp/) for other setups.

#### Figma MCP

The MCP catalogue includes the official remote Figma server. To sign in directly, run:

```bash
codex mcp login figma
```

For a first design on the free Starter plan, ask the agent to create self-contained HTML and import it with `html_to_figma`. This [supported path](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/) creates plain editable layers without links to library components. Native canvas editing through `use_figma` [requires a paid plan](https://developers.figma.com/docs/figma-mcp-server/write-to-canvas/).

#### Codex command rules

Review and install the tracked personal rules separately:

```bash
mkdir -p ~/.codex/rules
cp /path/to/workflow/non-standard/codex/rules/personal.rules \
  ~/.codex/rules/personal.rules
```

#### GitHub Copilot CLI instructions

GitHub Copilot CLI reads local user instructions from `$HOME/.copilot/copilot-instructions.md`.

```bash
mkdir -p ~/.copilot
ln -s /path/to/workflow/non-standard/copilot/copilot-instructions.md ~/.copilot/copilot-instructions.md
```

#### GitHub Copilot in VS Code

VS Code can use repository-wide instructions from `.github/copilot-instructions.md` or `AGENTS.md`. For my user-level prompt instructions, VS Code can also read `.instructions.md` files from `~/.copilot/instructions/`. Those files need `applyTo` frontmatter to apply automatically, so do not symlink the Codex `AGENTS.md` file directly as a VS Code instructions file.

```bash
mkdir -p ~/.copilot/instructions
{
  printf '%s\n' '---' 'applyTo: "**"' '---' ''
  cat /path/to/workflow/non-standard/codex/AGENTS.md
} > ~/.copilot/instructions/global.instructions.md
```

Replace `/path/to/workflow` with the actual path to this repository.

Official references:

- [Codex AGENTS.md guidance](https://developers.openai.com/codex/codex-manual.md#custom-instructions-with-agentsmd)
- [GitHub Copilot CLI custom instructions](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions)
- [GitHub Copilot custom instructions support](https://docs.github.com/en/copilot/reference/custom-instructions-support)
- [VS Code custom instructions](https://code.visualstudio.com/docs/copilot/customization/custom-instructions)

> [!WARNING]
> These instructions override assistant defaults and contain opinionated communication style preferences. Review the file before installing.

### LSP configuration

The repository includes an LSP (Language Server Protocol) configuration for GitHub Copilot CLI's `/lsp` command. This configuration enables language-specific features and autocompletion by specifying LSP servers for different file types.

**Configuration file**: [non-standard/copilot/lsp-config.json](./non-standard/copilot/lsp-config.json)

**Supported language servers**:

- TypeScript/JavaScript - `typescript-language-server`
- Vue - `vue-language-server`

#### Installation

Place the configuration file in your Copilot directory:

```bash
cp /path/to/workflow/non-standard/copilot/lsp-config.json ~/.copilot/lsp-config.json
```

Or symlink it:

```bash
ln -s /path/to/workflow/non-standard/copilot/lsp-config.json ~/.copilot/lsp-config.json
```

Replace `/path/to/workflow` with the actual path to this repository.

#### Prerequisites

Install the required language servers globally:

```bash
npm install -g typescript-language-server typescript
npm install -g @vue/language-server
```

Make sure the language servers are available in your PATH before using the configuration.

## Research

[Codex context-window research](research/context-window/README.md) preserves aggregate results, the history of recommendations, and a procedure for incremental updates from another computer.

[Agent harness research](research/harness-evaluation/README.md) records trials of the evaluation workflow.

## License

Unlicense (unless otherwise specified for individual components)

---

> [!NOTE]
> This is a personal collection of opinionated and sometimes quirky skills. Feel free to explore, use, and adapt them for your own projects.
