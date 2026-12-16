# Plan the review

1. Identify the exact target and entry points.
   - Honour an explicit target.
   - Otherwise, review all uncommitted changes together, including staged, unstaged, and untracked files. The staging split does not count as a finding.
   - If there are no uncommitted changes, fetch the remote default branch and review the whole current branch against its fresh remote-tracking ref.
2. Prepare the [review brief](#review-brief). Record `Available validation evidence` for the exact target and actual status of each known check. Use `Unavailable` when none exists.
3. Collect applicable global and repository instructions, including nested ones, relevant docs and tool configuration, domain skills, and patterns in nearby code and shared helpers. Record each source, scope, and exception. Resolve conflicts by instruction priority.
4. Assign each applicable role from the [role index](roles.md) to one owner.
   - Combine small related checks. Split independent responsibilities even when they share code.
   - In Architecture and design, cover each independent change and its affected callers. Give substantial design changes a dedicated reviewer.
   - For substantial UI or state changes with substantial tests, separate product behaviour from test protection. Cover frontend interaction where applicable.
5. Prepare three parts for the team.
   - Shared context with the source and target, review brief, changed behaviour or contracts, entry points, validation evidence, and applicable guidance.
   - Reviewer routing with each assignment's role names as supplied, applicable skills, [model settings](models.md) and reasons for any overrides.
   - One named packet per specialist with only the responsibility and relevant code or context.

## Review brief

- Write one short brief for the whole change set. State the target, each independent change's goal and expected behaviour, and how related changes connect. Include key contracts, constraints and gaps. Cite sources for requirements and accepted decisions. Separate stated requirements, observed behaviour and inferred intent.
