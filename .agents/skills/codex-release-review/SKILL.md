---
name: codex-release-review
description: Review Codex CLI releases in depth and audit this repository's Codex configuration. Use for Codex changelog analysis, version comparisons, source diffs, redundant flags, changed defaults, and new experimental features. General dependency updates and unrelated OpenAI questions use their own workflows.
---

# Codex release review

Give the full report in the final reply. Advise on settings and features only. Do not advise whether or when to upgrade. Install or edit only on request.

## Set the range

1. Read the project instructions, README setup and `non-standard/codex/config.toml`. Check related rules, hooks and permissions where relevant. Record the date, installed version if known, tracked template, active configuration and project overrides.
2. Follow the requested target and channel. Otherwise find the latest stable release in the official list. Verify its date, tag and prerelease status.
3. Use the requested baseline. For an upgrade, start from the installed version if known and older. For one release, start from its predecessor in the same channel. Otherwise use the previous stable release and say so. Ask if the range is still unclear.
4. Verify both tags or commit IDs. List every release in the channel after the baseline through the target. Keep the installed version separate.

## Check the evidence

- Open the official OpenAI changelog, each release entry and relevant linked pull requests. In [openai/codex](https://github.com/openai/codex), check all commits and changed files between the refs. Follow pagination and recover truncated results.
- Look for unannounced changes. Compare the feature registry and configuration schema at both refs for changed keys, defaults, maturity, profiles and precedence. Read relevant diffs, target files and tests. Trace each affected key through parsing, defaults, loading and use. A missing schema entry alone does not prove lack of support.
- Use current official docs for context. Resolve conflicts using the pinned sources for that version. Use `codex features list` for installed settings and maturity only. Check local help as needed. Verify defaults in pinned source or a controlled environment.

## Report findings

Lead with the range, installed version, files reviewed and practical conclusions. Link each substantive claim to a release, pull request or pinned source. Explain each change once, even if it has little local impact or no action follows.

- Cover every release entry, fix and additional user-facing change. Group build, dependency, test, documentation and internal changes by purpose and practical effect.
- For every new or changed capability, explain the difference and purpose, maturity, platform, client, model, provider and access requirements where relevant. State whether it is active, available, unavailable, internal or unverified here and why. Give the supported command or key, benefits, limits, risks, costs, privacy and permission effects as relevant. Explain how to use it and why to use, try or skip it here.
- Check activation and dependencies before suggesting a trial. A local flag cannot prove account access or server rollout. For server controls, explain what would prove access. For each available experiment, give a small test, observable result and rollback. Prefer a supported one-run override when possible.
- Audit every explicit option, including nested settings, profiles and agents. Show its purpose, value, target status and default, changes since the baseline and relevant conditions. Distinguish aliases, deprecated keys, ignored settings, removed keys and unknowns. Group only unchanged options with clear advice.
- Recommend **keep**, **remove**, **migrate** or **unresolved** with reasons. For each option, check which value wins across layers, profiles, command overrides and managed rules. Consider removing values that match the target default. Verify what takes effect without them. Preserve intentional pins and opt-outs. For each verified change, show a minimal TOML snippet or diff, its effect, compatibility and reliance on future defaults.
- List coverage, commands actually run and results. Name missing releases, pages or files and any missing target runtime checks. Continue with supported findings. Leave affected decisions open.
- For requested edits, follow project validation rules and report the final diff and checks.
