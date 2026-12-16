# Orchestrate the review

## Step 1: Plan the review

Make the [plan](planning.md) yourself using the [role index](roles.md) and [model settings](models.md). Reuse the context you already checked.

## Step 2: Run the review

- If a review channel is available, post the review brief once. Keep candidates and verdicts separate from the brief.
- Use the [launch rules](launch.md) to start one [specialist](specialist.md) per assignment. Run independent assignments in parallel within the user's limits. Pass the brief, relevant context, routing and assigned checklist paths from the [role index](roles.md).
- Collect the scope, open items and candidates from all specialists. If any candidates lack a validation decision, use the [launch rules](launch.md) for one fresh [validator](validation.md). Send only those candidates, including duplicates, with each ID, location, claim, evidence, proposed fixes and prior results.
- When authoritative information changes the brief, post the full update if a channel is available. Send the new ID or full brief to affected active agents and later agents.
- Use the [resolver](#resolver) when new evidence or expertise could settle an unresolved ID or change a decision, priority or fix assessment.

## Step 3: Report the review

Use only current reports and decisions. Check for one decision per candidate ID. Mark missing decisions as unresolved. For conflicting decisions, use the [resolver](#resolver) only for the affected IDs.

### Report format

- Give each confirmed ID one final comment or explicitly list it as a source of a comment on the same root cause. Priority controls order and labels. Account for every confirmed ID, including low-priority findings.
- Include only fixes supported by the current validation. For design changes, explain what the fix improves and what it costs.
- Report the number of confirmed findings, final comments, duplicate merges, and omitted findings. Count each extra confirmed ID folded into a shared comment as one merge. The omitted count must be zero.
- Report the target, checked scope, actual reviewers and validators, and any changes to the default model or effort with reasons. Summarize the findings and include each final comment.
- Follow [Review results](results.md) for scope, findings and open items. Verify and deduplicate `Human review` items, or use `None.` when there are none.

## Resolver

- Use a fresh internal agent with the [final finding validator instructions](validation.md). Give it only the affected candidates with their IDs, any proposed fixes, prior validation results and evidence, and the new evidence or conflicting reports. Use the [launch rules](launch.md) to pass the current brief and relevant guidance.
- Use the resolver's full results for the affected IDs. Keep all other results and completed reproduction evidence. Do not rerun the original assignment.
