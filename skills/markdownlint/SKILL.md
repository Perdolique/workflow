---
name: markdownlint
description: Set up or troubleshoot Markdown linting. Use for rules, ignore patterns, integrations and Markdown style problems, even if the user does not name a linter.
license: Unlicense
---

# Markdownlint

For routine checks, list the project command when planning and run it when verifying. Read a reference only if the check fails or the task is about Markdown linting or style.

- Follow the project's rules, config format, ignore patterns and scripts. Fix violations within scope. Change rules or exclusions only when requested or required by project conventions. Ask only about open decisions.
- Wrap text for `MD013` only if the project explicitly enables the rule or sets a line limit. The default of 80 characters alone is not a project rule.
- Before package operations, identify the package manager from `packageManager`, lockfiles and project instructions. Ask if still unclear. Adapt `pnpm` examples to the project. Prefer project scripts. Use `vpx` for direct package CLI commands.

## References

Read the main reference first, then any others needed to finish and verify the work.

- [Setup](references/setup.md) for installation, config files, initial scripts and verification instructions.
- [Rules](references/rules.md) for names, codes, options and how to enable or disable rules.
- [Ignoring](references/ignoring.md) for files, folders, patterns and checking exclusions.
- [Fixing](references/fixing.md) to diagnose violations and apply automatic or manual fixes.
- [Integration](references/integration.md) for scripts, hooks, CI and editors.
- [Troubleshooting](references/troubleshooting.md) for missing files, failed hooks, install errors or slow checks.

## New configuration default

When no project config or style requirement exists, create `.markdownlint.yaml` with the standard rules and disable `line-length`. Editors and viewers handle wrapping.

```yaml
$schema: ./node_modules/markdownlint/schema/markdownlint-config-schema.json

line-length: false
```
