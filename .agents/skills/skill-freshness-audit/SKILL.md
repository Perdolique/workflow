---
name: skill-freshness-audit
description: Audit this repository’s skills for outdated advice or rules a model may no longer need. Use on request across the harness or for one skill. Skip routine skill use, installs and release summaries.
---

# Skill freshness audit

Keep audits read-only unless the user requests changes. Live writes and paid runs need permission. Use only anonymised inputs for model trials.

1. Focus on the requested skills or change. Otherwise cover `skills/*/SKILL.md`, `.agents/skills/*/SKILL.md` and `non-standard/codex/AGENTS.md`. Trace relevant rules through references, scripts, setup and tests. Group checks by shared dependency.
2. Check the version in use or the one the user names. Compare actual use with official release notes, docs and source. Look for leads in relevant upstream skill kits. Preserve user requirements and intentional version pins.
3. Check what live tools expose. Test the smallest safe example and verify the result even if the API looks unchanged.
4. For a rule the model may no longer need, use existing evidence or approved trials. Define the starting state and exact result needed to pass. Compare the same task with and without just that rule. Match model, effort and tools. If you cannot verify skill reads and outcomes, keep the rule and describe the test.

Lead with confirmed problems. For each, cite the affected file and rule, dated or versioned evidence, practical effect, smallest fix and how to verify it. Group unchanged areas. State coverage, gaps and what would settle them.
