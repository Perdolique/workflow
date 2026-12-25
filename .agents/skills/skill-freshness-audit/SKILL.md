---
name: skill-freshness-audit
description: Audit this repository’s skills for outdated advice or rules a model may no longer need. Use on request across the harness or for one skill. Skip routine skill use, installs and release summaries.
---

# Skill freshness audit

Keep audits read-only unless the user requests changes. Live writes need permission. Use only anonymised inputs for model trials.

1. Focus on the requested skills or change. Otherwise cover `skills/*/SKILL.md`, `.agents/skills/*/SKILL.md` and `non-standard/codex/AGENTS.md`. Trace relevant rules through references, scripts, setup and tests. Group checks by shared dependency.
2. Check the version in use or the one the user names. Compare actual use with official release notes, docs and source. Look for leads in relevant upstream skill kits. Preserve user requirements and intentional version pins.
3. Check what live tools expose. Test the smallest safe example and verify the result even if the API looks unchanged.
4. To check whether the model still needs a rule, reuse evidence or run a small comparison within the user's limits. Define the starting state and exact expected result first. Compare the same task with and without just that rule. Match model, effort and tools. Verify skill reads and check each result against the expected one. If either check is missing, keep the rule and describe the test.

Lead with confirmed problems. For each, cite the affected file and rule, dated or versioned evidence, practical effect, smallest fix and how to verify it. Group unchanged areas. State coverage, gaps and what would settle them.
