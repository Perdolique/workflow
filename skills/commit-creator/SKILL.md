---
name: commit-creator
description: Create or amend English conventional commits and commit messages from the current changes. Use when the user wants to commit or amend code, asks for a commit message, or needs monorepo scopes and dependency updates represented accurately.
license: Unlicense
---

# Commit creation

## Scope and Git state

- For message requests, write text only. Implementation alone leaves edits local and staging intact. Commit or push only when authorised. A commit includes necessary staging. Creating a PR on GitHub covers its task commits and push. Rewriting history needs matching permission. Later fixes need new or standing approval to commit or push.
- Check the branch, status and both staged and unstaged diffs. Inspect relevant new files. Base the message on actual changes. Stop if there is nothing substantive to commit.
- Reuse current checks from this task. Check the upstream and remote default when available. Use `git ls-remote --symref` to check the default and relevant branch IDs together. Fetch only missing or stale refs needed for comparison. Report if behind or diverged before committing. Merge, rebase or rewrite only when authorised.
- On the default branch, ask where to commit unless the user already chose a branch or said to use the current one. Follow branch conventions and include known tracker IDs with their original case. Qualify ambiguous IDs by project or repository.

## Preserve other work

- If both staged and unstaged changes exist and the user has not confirmed what to include, ask before committing. Offer the staged changes alone or all changes. A branch name alone does not confirm the scope.
- Follow a confirmed scope without asking again. For separate task files use a path-limited commit, adding only untracked task files first. Ask if changes overlap and the scope is unclear. Never unstage or restage user-staged files without explicit permission.
- Without a narrower scope, commit staged changes if only staged, or stage all if only unstaged.
- Keep one logical change per commit, including its tests and docs. Keep independent dependency updates and unrelated work separate.
- Make new commits for corrections by default and always after merge. For authorised amendments, identify the commit by history and diff. Ask if unclear. Preserve independent commits and staging.

## Write in English

```text
<type>(<scope>): imperative summary

- {emoji} concrete change
```

- Keep the whole subject within 50 characters, including the type and scope. Omit the final full stop. Use the exact module or package as the scope, not its parent folder. Reserve `all` for cross-package changes.
- Include a body unless asked for the subject only. Give each change one bullet with no blank lines between bullets. List each updated dependency as `- 📦 package-name: old-version -> new-version`.
- Use `!` and a `BREAKING CHANGE:` footer only for breaking changes.
- Use the request, branch and repository to identify tasks. Reuse verified requirements and diff analysis from this session if they cover this commit. Read missing context from the tracker. Ask before choosing a closing reference if evidence or completion is unclear.
- When this commit completes a verified GitHub issue, include `Fixes #42` for this repository or `Fixes owner/repo#42` for another in the body without reconfirming. For partial work use `Refs #42` here or `Refs owner/repo#42` for another repository. Include other trackers' verified keys and URLs.

Use these types: `feat` ✨, `fix` 🐛, `docs` 📚, `style` 💄, `refactor` ♻️, `perf` ⚡, `test` ✅, `build` 🔧, `ci` 👷, `chore` 🔨, `revert` ⏪.

## Commit

- For a commit alone, run extra project checks only on request, when required for edits in this task or to diagnose a failed hook.
- Use one `-m` for the subject and one for the entire body, or `git commit -F-`. Wait for Git and hooks without a timeout.
- On failure report the exact error. Offer to fix it, leave it to the user or use `--no-verify`. Bypass hooks only with explicit approval.
- Read [examples](references/examples.md) when useful.
