---
name: repository-updater
description: Find, assess, apply or report updates to existing dependencies, tools, runtimes and infrastructure. Cover release impact, breaking changes and migrations.
---

# Repository updater

Adding and configuring a missing package is routine setup. In mixed tasks, use this workflow only for the update part.

- Default to analysis. Leave files unchanged when asked to check, list or discuss updates.
- Apply only updates the user explicitly requests. Analyse first and stay within the approved packages, versions, ecosystems and limits. Keep settled decisions. Ask a specific question about any remaining uncertainty and continue independent analysis while waiting.
- When asked only to report completed findings, use the supplied evidence. Apply the same rules for choosing highlights and keep any gaps in coverage. In both modes, give the full report in the final chat response.

## Find candidates

Identify the ecosystems in use. Follow the project workflow or the standard method for that ecosystem. For each candidate, check current and target versions, why the target fits the policy and request, and where and how the project uses it.

For external GitHub Actions and reusable workflows with a major reference such as `@v2`, report newer minor and patch releases. Keep the exact major reference in recommendations and edits within that major. This includes composite actions and their steps.

### Node.js apps and tools

1. Look for a read-only command in project scripts, then in installed updaters such as Taze. Check what each command writes before running it. If none is suitable, check `vpx taze --help` and use `vpx taze <mode> --json --include-locked`. Choose a supported mode for the requested range. Omit it to respect declared ranges.
2. Inspect Taze settings and the package manager's release age policy. Always run the same read-only Taze check twice with `--force`, even if the results should match. First omit `--maturity-period` for normal policy, then add `--maturity-period 0`. Keep the same mode, range, filters and other settings.
3. Compare packages and targets. Treat packages found only in the second result and newer targets for the same package as newly published. Keep both targets in their respective groups when they differ.
4. If `.node-version` exists, compare it with the [official Node.js index](https://nodejs.org/dist/index.json). Follow the requested range or project policy. Ask before choosing between LTS and Current if still unclear.

## Check each direct update

1. Identify every release after the current version, up to and including the target. Read the official release notes or changelog for each, following redirects and retrieving missing sections. Prefer upstream sources or local package changelogs. Read official migration guides and current upstream docs.
2. Summarise the range once per candidate. For each major release in the range, include the main public features and behaviour changes even if unused. For minor releases, include features and changes to behaviour or compatibility that affect the decision. For patches and individual fixes, keep only material security, data integrity, regression, stability or compatibility fixes. Drop routine fixes, internal refactors and documentation noise. Keep every direct candidate.
3. Search the whole repository for affected APIs, settings, commands, runtimes and platforms. Check actual use before claiming impact. Include relevant deprecations, breaking changes and required migrations at any version. Distinguish general highlights from local impact. Under `Nuances`, name any missing releases, guides or topics and explain how these gaps limit the impact and adaptation analysis.

For transitive changes, record only package names, change types and available old and new resolved versions from the lockfile. Skip release research and impact summaries.

## Assess adaptations

Compare current use with what each update adds, fixes, replaces, deprecates or removes, even when checks pass. Consider unused features, flags, APIs and approaches. Look for redundant compatibility code and upcoming migrations across the project.

- Require a direct link between the release and a real project need or maintenance cost. Check upstream evidence and local files. Explain affected code or settings, expected benefit, integration or refactoring work, risk and trade-offs.
- Keep required migrations in `Nuances`. Apply them with the update.
- In analysis, report optional adaptations. In apply mode, settle material decisions about them before editing. Ask about changes to public behaviour, a material change to the requested scope, meaningful trade-offs or uncertain benefit. In the question, explain what changed in which version and where it matters. Give the benefit, downsides and your recommendation. Ask only for the open decision.
- In apply mode, automatically make optional changes with clear benefit, low risk, unchanged public behaviour and no meaningful trade-off if they stay within scope.
- If the user declines an optional change, continue the update and record remaining outdated usage. If a selected adaptation hits an obstacle, check the actual requirements and resolve it within scope. If a material trade-off remains, explain the obstacle and ask what to do. Report unfinished work separately from declined changes.

## Apply approved updates

1. Complete the analysis and decisions above. Use ordinary targets unless the user requests newly published versions or approves bypassing the age policy. Then use the corresponding zero-maturity targets.
2. Use documented commands scoped to the approved targets. Follow the project workflow and package manager where available. Update the selected declarations and lockfile resolutions, including their required transitive changes. Keep manifests, pins and locks consistent. Apply required migrations and all automatic or approved adaptations across affected uses and checks.
3. For projects using pnpm 11.22.0 or later after the update, add `minimumReleaseAgeExcludePrune: true` to `pnpm-workspace.yaml` only if absent. Keep explicit `false`. If added, report that it [prunes `minimumReleaseAgeExclude` entries no longer resolved by the lockfile](https://github.com/pnpm/pnpm/releases/tag/v11.22.0).
4. Run relevant project checks. Inspect the final diff and every lockfile change. Verify selected versions and all adaptations. Check that unrelated files stay unchanged and every other direct dependency keeps its declaration and resolved version. Identify each transitive version change, addition and removal.

## Update report format

Use the matching report below. Keep its heading levels, English headings, labels, modes, statuses and fallback text as shown. Use the active chat language for explanations. Write `None` for empty groups.

### Update analysis

**Mode:** `analysis-only`

#### Updates within repository policy

Give a card for every candidate within repository policy.

#### Additional newly published updates

Give a card for each extra package or newer target from the zero-maturity check. Repeat packages with different targets.

### Applied updates

**Mode:** `applied`

#### Direct updates

Give a card for each direct version actually changed. Keep major highlights and any source gaps.

#### Notable transitive changes

Use lockfile changes without a matching direct declaration change. Give one `Major` row per replacement between stable SemVer versions with different major numbers. Give one row per added or removed resolution (`Added` or `Removed`). Omit other changes and counts. Use only these columns, without commentary or links. If empty, write `None` instead of the table.

| Change | Package | Old version | New version |
| --- | --- | --- | --- |
| Major | `package` | `old version` | `new version` |

End with verification commands and results, including checks for unrelated changes. Name any requested update left undone.

### Direct card for either report

```markdown
##### `package-or-tool`

**Version:** `current` → `target`

- Material change.

**Adaptations:**

- **Recommended:** Optional change and benefit.

**Sources:** [Release notes](...), [Migration guide](...)
```

- Use only the exact name in the level-five heading. Leave a blank line after the version. Use top-level bullets. Without material highlights, use the single bullet `No material changes worth highlighting.`
- Insert `**Nuances:**` before `Adaptations` only for applicable breaking changes, migrations, required actions or decisions, unfinished work, important limits or gaps in sources. Use bullets for the affected area, effect and response. Say what is done, what remains and why. Keep release highlights in the change bullets.
- Include `Adaptations` on every card. In each bullet, give the affected area and benefit, even for declined changes. For an open choice in either mode, use `Decision required` with the downside and recommendation. Otherwise use `Recommended` in analysis. In apply mode use `Applied` for completed changes and `Declined` only for changes the user refused. If no supported adaptation exists, use the single bullet `No applicable adaptations identified.`
- End each card with `Sources` and descriptive links to official sources covering the range you could verify and supporting the adaptations. Use the official URLs from local captures when available.
