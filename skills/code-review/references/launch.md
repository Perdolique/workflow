# Launch review agents

- Only the main reviewer launches agents. Check that each `spawn_agent` call sets `fork_turns="none"`, `model` and `reasoning_effort` using the [model settings](models.md).
- Give each agent its assignment, evidence, applicable guidance with sources and scope, and the read-only and collaboration rules.
- For team assignments, pass the current brief by message ID. If channels are unavailable, include the full brief.
- Pass paths to the [shared rules](review.md) and assigned instructions. Tell the agent to read them and the full brief before opening source files or evidence with code. Use only these files and their relevant references for code-review, without loading a code-review `SKILL.md`.
- Keep the responsibility and relevant code in the assignment packet. Put roles, skills and model settings in separate routing. Add execution instructions only to the launch message.
