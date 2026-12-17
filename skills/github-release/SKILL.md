---
name: github-release
description: Create or draft GitHub releases from existing tags and repository history. Use this whenever the user asks to publish a GitHub release, create release notes for a new version, mirror previous GitHub releases, release a tag/version, or says they have already released a new package version and need the matching GitHub release.
---

# GitHub releases

Return notes in chat for a notes-only request. For a GitHub draft, create an unpublished release. For a release request, prepare the notes and publish without asking again. Ask only about facts or decisions still unclear after checking.

## Check the target

1. Check the working tree, GitHub repository and tag naming. Leave local files and commits alone. Fetch tags from the right remote. Verify the exact remote tag. Compare the commits behind the local and remote tags, including annotated tags. Check any version file at the target tag, even when HEAD is newer. If the remote tag is missing or the commits differ, resolve this with the user before creation.
2. Check for an existing release with `gh release view TAG`, including drafts. Run `gh release list --limit 20 --json tagName,name,isDraft,isPrerelease,isLatest,publishedAt` once. Reuse it to check the latest stable release, drafts and prerelease names. Read more history if needed. If a release exists or creation reports a duplicate, inspect its state and body and report whether it matches. Only update on request. Still provide requested notes in chat.
3. Use the user's comparison base if given. Otherwise use the project's explicit base or find the predecessor in the target's history and release line. If comparing tags, verify both on the same remote. Separately, use version order, the active line and project policy to decide whether to mark the target as latest. When backfilling v1.5 after v2.0, use its own predecessor and keep v2.0 latest unless instructed otherwise.

## Write the notes

- Read the two most recent stable release bodies, or all if fewer. Match their style. Keep notes short and specific. Use nested bullets when helpful. Use English for the title and notes.
- Review commits in `base..target` and the actual file changes with `git diff base target`. Check GitHub's comparison as needed. For a first release without a base, inspect the target tree and history including the first commit.
- Check any supplied draft against these changes. Describe changes that reached the target. Drop reverted work, noise and bullets that only repeat the release version. Include reasons, breaking changes and migration steps only with evidence.
- When a base exists, compare manifests and lockfiles. Under `## Dependency updates`, list each clear change as `` `package-name`: `old-version` -> `new-version` ``, including `` `packageManager`: `pnpm@old` -> `pnpm@new` ``. Keep declared ranges distinct from resolved versions.
- Keep only useful sections. With a base, link to the full changelog for the compared tags.

## Create and verify

- Only create a release for a verified remote tag with no existing release. Save the checked notes to a temporary file. Run `gh release create TAG --verify-tag --title TAG --notes-file FILE` with the flags below. Remove the file afterwards. In zsh, avoid read-only variables such as `status`.
  - Draft: add `--draft` and omit latest flags.
  - Prerelease tag or explicit prerelease request: add `--prerelease`, including for drafts. Omit latest flags.
  - Published stable: add `--latest` to make it latest or `--latest=false` to preserve the current latest.
- Check the tag and both flags against the request with `gh release view TAG --json url,name,tagName,isDraft,isPrerelease,publishedAt`. After publication, compare `gh release view --json tagName` with the expected latest stable tag. A missing latest tag is expected only before the first stable release. Report the URL, tag, actual state and any mismatch.
