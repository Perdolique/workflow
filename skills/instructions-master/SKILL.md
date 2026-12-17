---
name: instructions-master
description: Create, edit, review, or evaluate reusable skills and other agent instructions. Use when changing what an agent should do, when guidance should apply, or how instruction sets interact. Do not use merely to follow existing instructions or edit ordinary documentation.
---

# Instructions master

Follow higher-priority instructions and the user's choices. This skill governs instruction work when skills disagree. Use domain sources for facts.

## Check the task

- Read the full target and applicable guidance. Make a short checklist of the goal, audience, scope, triggers, required behaviour and exceptions.
- Trace how the agent finds and loads the rules, how they work together and what reaches the user. Resolve conflicts by priority. Follow configuration, references, related rules and handoffs while they can affect the result.
- Separate requirements from assumptions and proposals. Treat user choices and established conventions as settled. Check doubts against context, relevant history and automation. Ask if still unsure. Pause only affected decisions and continue independent work.

## Write and simplify

- Use short, clear B1 English. Explain technical terms as needed. List standalone rules, one idea per item. Number ordered steps.
- Say when to act, what to do and what result to expect. Keep only rules supported by a confirmed need, tool limit or observed problem. Report task history separately.
- Clarify the required action first. Add a ban beside it only for an explicit requirement, a tool limit or evidence that clearer guidance still fails.
- Preserve user and project preferences. Expand scope only for confirmed needs. Change triggers or descriptions only for scope changes or observed selection errors. Edit related files only when their requirements or behaviour change.
- Give each rule the narrowest scope that reaches its audience. Repeat it only for independent use or enforcement. Before dropping a rule because of automation, verify that both give the same protection.
- Bundle each skill's core steps and required references. Keep other skills optional.
- Shorten only sections with changed rules. Draft each in full, keep unchanged rules and merge repeats. Keep examples only to guide decisions or prevent confusion.
- Check the draft against the checklist, permissions, dependencies and unchanged guidance. Keep the shortest clear version that works.

## Evaluate

For wording alone, review the final text and diff and run required checks. For evaluation requests or material changes to behaviour, selection or interactions, use [the evaluation method](references/evaluation.md).

## Finish edits

1. After the final edit, ask one fresh independent subagent (`fork_turns="none"`) to check the full result with this skill without editing or delegating. If unavailable, check the result yourself and report that limit.
2. Give the checker the task, checklist, original, shorter draft, complete final instructions, diff and related guidance, including entry points and handoffs. Ask it to check meaning, B1 English, repetition, conflicts and dependencies and suggest shorter wording.
3. Read the full review. Check each new rule's source and purpose. Fix supported issues and briefly explain any findings you decline. Keep only needed files. Repeat the check after further edits.
4. Report checks and any behaviour you could not verify.
