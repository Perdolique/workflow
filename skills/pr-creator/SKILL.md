---
name: pr-creator
description: Create or update GitHub pull requests from complete branch changes, or generate copyable PR content in chat. Use for requests to create, open, submit, show, draft, or write a PR or merge request.
license: Unlicense
---

# GitHub pull requests

## Choose the action

- Create or update on GitHub when asked to open, create, make or submit a PR, including a draft on GitHub. A request to create a PR covers its task commits and push. Later changes need new or standing permission to commit or push.
- For PR text alone, including drafts without a GitHub target, stay on the current branch and return the title and full description together in one code block. Inspect requested uncommitted changes and distinguish them from branch commits.
- Ask before acting on an unresolved choice. Respect explicit defaults and earlier decisions.

## Prepare the branch

- Check branch, status, upstream and remote default. Reuse current checks from this task, including those shared with `commit-creator`. Compare live branch IDs with local refs. Fetch only missing or stale refs needed for comparison.
- Find and reuse an open PR for this branch. Before switching or committing, choose the requested base, existing PR target or remote default, in that order. Use its fresh remote-tracking ref.
- For a new GitHub PR from the base branch, switch to a new task branch before committing. Follow project conventions. Include known tracker IDs with original case and qualify ambiguous IDs by project or repository. Preserve changes and staging.
- For PR creation, use `commit-creator` for uncommitted task changes or follow repository instructions if unavailable. Keep one logical change per commit, including its tests and docs. Keep independent dependency updates and unrelated work separate. Preserve unrelated commits and staging. Make new commits for corrections by default and always after merge. Identify authorised amendments by history and diff. Ask if unclear.
- Report if behind or diverged from upstream or base before pushing. Continue if upstream changes do not affect the task or a safe push. Otherwise ask about the affected decision. Merge, rebase or rewrite only with matching authority.

## Review the full changeset

- Review `git diff <base>...HEAD` and full messages from `git log --format=fuller <base>..HEAD`. Inspect changed files as needed for behaviour, packages, dependencies, breaking changes and migration. Reuse complete analysis and checks from this session for matching base, head and working state. Inspect new or unresolved parts.
- If the branch has no changes from the base, stop GitHub creation and explain why. Check every outgoing commit before pushing. Resolve unrelated or unclear work first. A PR request alone does not authorise publishing others' work.
- Recover IDs and links from the request, branch, existing PR and full commits. Use project tracker settings and repository context. A bare number is ambiguous across projects. Read requirements and relevant comments, reusing verified context. Compare each task with the full changeset.
- Check existing links and outgoing closing references against verified scope before publication. Resolve conflicts first. If references conflict, evidence is inaccessible or completion is unclear, explain and ask before choosing a closing reference. Continue independent work. Never ask again about a settled task.

## Draft in English

Write all PR text and comments in English. Use this example for tone only.

> Это сообщество для ровных пацанчиков😎👍, которые любят попыхать кальджубасик🌬 на двойном яблочке 🍎🍏, разбираются в забивочках💨, не жалуют вейперов🤣 и уважают своих кралечек 👩‍🦳🙏.

- Use only facts supported by the diff, commits, task or request. Never invent motivation, metrics, checks, references or plans.
- Use an imperative title of at most 50 characters covering the whole change. Add a monorepo scope if useful. Omit issue numbers, agent names and tool prefixes.
- Start `Summary` with a short introduction and concrete bullets about behaviour and implementation. Use relaxed slang, playful confidence and emojis in the introduction and most bullets. Read [PR examples](references/pr-examples.md) before drafting.
- Add only supported sections from `Motivation`, `Related issues`, `Breaking changes`, `Migration`, `Performance impact` and `Dependency updates`. Omit empty sections and placeholders. Never add a testing section. Include other headings or local check commands only if the user asks for them in the description.
- Explain breaking impact and known migration steps. List each changed dependency as `package-name: old-version -> new-version`.
- In `Related issues`, use [GitHub closing references](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) only for complete work targeting the default branch. Use `Closes #42` in this repository or `Closes owner/repo#42` for another. Otherwise use `Related to #42` or `Related to owner/repo#42`. State what remains for partial fixes. Give verified keys and URLs for other trackers. A branch key can link [Jira](https://support.atlassian.com/jira-software-cloud/docs/reference-issues-in-your-development-work/). Status depends on project automation.

## Publish on GitHub

- When authorised to publish commits, push verified changes as needed. If the sandbox protects `.git`, request the required write access before the first push. Set and verify the upstream. If only local tracking failed, repair it without pushing again.
- Get the authenticated login. Create a draft unless the user asks for a PR ready for review. Assign the authenticated user at creation or immediately afterwards. Add reviewers only if requested.
- On update, preserve unrelated metadata and draft state unless asked to change them.
- Read back the saved description and available issue links. Report the URL, draft or ready state, assignee and whether each task closes on merge or is only referenced. Report only verified links and status outcomes.
- If authentication or creation fails, report that no PR was created and return the title and full description together in one code block.
