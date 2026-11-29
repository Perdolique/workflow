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
| [drizzle-orm](./skills/drizzle-orm/) | Write and review database queries with Drizzle ORM |
| [github-release](./skills/github-release/) | Create GitHub releases and release notes |
| [implementation-workflow](./skills/implementation-workflow/) | Plan, implement, and verify repository changes |
| [instructions-master](./skills/instructions-master/) | Write and improve skills and assistant instructions |
| [markdownlint](./skills/markdownlint/) | Set up and troubleshoot Markdown linting |
| [playwright-e2e-testing](./skills/playwright-e2e-testing/) | Write and maintain browser and API tests with Playwright |
| [pr-creator](./skills/pr-creator/) | Create and update GitHub pull requests |
| [repository-updater](./skills/repository-updater/) | Review and apply dependency and tooling updates |
| [test-audit](./skills/test-audit/) | Assess test quality and usefulness |
| [typescript-conventions](./skills/typescript-conventions/) | Use consistent conventions for TypeScript code |
| [ui-design-direction](./skills/ui-design-direction/) | Choose an app’s visual direction and turn it into sketches, editable mockups, or a design brief |
| [vitest-unit-testing](./skills/vitest-unit-testing/) | Write and maintain TypeScript unit tests with Vitest |
| [vue-components](./skills/vue-components/) | Build and review Vue components and composables |
| [web-interface-conventions](./skills/web-interface-conventions/) | Build and review usable, accessible web interfaces |
| [web-to-native-adaptation](./skills/web-to-native-adaptation/) | Adapt web app changes to native mobile apps |

### Repository-local skills

| Skill | Description |
| --- | --- |
| [codex-release-review](./.agents/skills/codex-release-review/) | Review Codex CLI releases and audit this repository's configuration |

Use `$codex-release-review` in this repository to request a release review and configuration audit.

## Quick start

### Using skills

Install or update the global skills and Playwright CLI, including Chromium. Requires Node.js 26 and Vite+ (`vp` and `vpx`). Run this command from the repository root on Windows, macOS, or Linux:

```sh
pnpm run setup:skills
```

To run setup directly from PowerShell on Windows:

```powershell
.\scripts\setup-global-skills.ps1
```

Add `--verbose` to either command for detailed output. Setup prints the full log path and preserves your existing Playwright config.

Setup includes the full official Figma skill packages from [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide/tree/main/skills), including their references and scripts: `figma-use` for editable Figma elements through MCP, `figma-generate-library` for tokens, styles, and component libraries from code, `figma-generate-design` for screens built from design system components, and `figma-create-new-file` for new files.

To install only these Figma skills:

```bash
vpx skills add figma/mcp-server-guide --global --skill figma-use figma-generate-library figma-generate-design figma-create-new-file --agent universal --yes
```

The upstream Figma packages also link to separate Code Connect, Slides, and motion skills, which are outside this set. The token scope link in `figma-use/references/working-with-design-systems/wwds-variables.md` has the wrong relative path upstream; use `../../../figma-generate-library/references/token-creation.md` from that file instead.

Setup also includes the official [OpenPencil skill](https://github.com/open-pencil/open-pencil/tree/master/skills/open-pencil) and its design authoring reference for inspecting and editing design files and the running OpenPencil app.

To install only this skill:

```bash
vpx skills add open-pencil/open-pencil --global --skill open-pencil --agent universal --yes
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

#### Figma MCP

The tracked config includes the official remote Figma MCP server. After applying the config, sign in to Figma:

```bash
codex mcp login figma
```

For a first design on the free Starter plan, ask the agent to create self-contained HTML and import it with `html_to_figma`. This [supported path](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/) creates plain editable layers without links to library components. Native canvas editing through `use_figma` [requires a paid plan](https://developers.figma.com/docs/figma-mcp-server/write-to-canvas/).

#### OpenPencil MCP

The tracked config runs the official [OpenPencil MCP server](https://openpencil.dev/programmable/mcp-server) through `vpx`, which resolves the `@open-pencil/mcp` package:

```bash
codex mcp get open-pencil
```

Install and open the [OpenPencil desktop app](https://openpencil.dev), then load a document. After applying the config, restart Codex. The stdio server finds the running app automatically; no API key is needed.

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

## License

Unlicense (unless otherwise specified for individual components)

---

> [!NOTE]
> This is a personal collection of opinionated and sometimes quirky skills. Feel free to explore, use, and adapt them for your own projects.
