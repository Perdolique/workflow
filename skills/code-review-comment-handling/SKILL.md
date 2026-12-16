---
name: code-review-comment-handling
description: Help the author of a code change decide what to fix. Use when they ask you to check or answer review comments, or look for updates to a review.
license: Unlicense
---

# Code review comment handling

## Handle discussions

1. Read the discussions and check the agreed scope and earlier decisions. On repeat checks, report new and resolved threads and new replies since the last check.
2. Check related comments together. For a substantial independent check, start a fresh subagent (`fork_turns="none"`) with the relevant comments, decisions, references and checks below. Ask for findings and evidence.
3. Check follow-ups yourself against the earlier discussion and current code. If the author already ruled a change out of this PR, keep it out unless the user changes scope. A different implementation does not change that decision. Report new evidence that challenges it.
4. Let the user choose which fixes to make and which replies to post. Carry out their choices.

## Decide what to change

- Check the claim, its relevance to this change and the proposed fix separately. Look for evidence against each and against your own ideas.
- Trace a supported or observed case to its effect. Check the task and design for UI, the public contract for clients and mocks, and project rules for conventions. A rare failure or a proven rule breach needs no prior report.
- For released code, check evidence of actual use. For new code, trace existing inputs. Compare similar cases under the same conditions. A lack of reports matters only if past use was similar and people would have noticed the problem.
- Check what this change introduces or exposes. If a key fact is missing, say what would settle it. Do not fill gaps in a contract with guesses. Compare doing nothing with the simplest fix at the source. Weigh the likely harm against added complexity and risk.
- Follow the existing architecture and preserve required behaviour. Look for one cause across comments. Trace the proposed fix through its callers to the user-visible result. Check that existing fallbacks still work when data is missing. If the problem belongs in shared code outside this task, explain it separately. Avoid local exceptions just to satisfy a comment.

## Report each comment

- In the user's language, briefly say what you checked and found. Explain intentional behaviour. For a problem, say when it occurs, who it affects, how often and how seriously. If the claim or frequency is unclear, say which sources you checked, what they showed and what you could not access.
- Say whether to act in this change and why. If so, suggest the simplest fix. Compare the reviewer's proposal with the closest existing example and explain its benefits and risks.
- Give a separate draft reply in direct B1–B2 British English. Keep proposed actions conditional until agreed. Skip greetings, thanks and the overall summary.
