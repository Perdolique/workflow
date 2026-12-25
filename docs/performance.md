# Performance decisions

## Global skill setup

**Accepted on 14 December 2026.** Run the five skill sources in parallel after discovery. In a terminal, print each group as it finishes so a slow source cannot hold up faster ones. Keep a fixed order for verbose and redirected output. The CLI protects writes to the shared lock file. Setup checks for duplicate names before starting any jobs.

The comparison used Linux x86-64, Node.js 26.13.1 and `skills` 1.10.1. The baseline was `1413fa1` with Hono and the same 150 ms terminal interval. Both versions printed results in source order before the live display was added. To repeat the comparison, use a separate empty home directory for each version, the same cached CLI and the same 36 skills. Use the 20 Workflow names from that revision for discovery. Time setup in terminal mode with the Playwright CLI and browser commands stubbed out. Check the installed files and lock entries after each run.

| Workload | Sequential | Parallel |
| --- | --- | --- |
| First install, one run each | 13.98 s | 7.87 s |
| No changes, median of three alternating runs | 15.78 s | 7.92 s |
| No changes, range | 15.71–16.52 s | 7.87–8.28 s |

These local timings exclude GitHub discovery and real browser installation. Peak concurrent `vpx` processes rose from one to five. Setup keeps command output in memory to group log entries by repository. Recheck concurrency if the source count grows or the CLI changes how it writes the lock file.

### Terminal output

**Accepted on 14 December 2026.** Give each repository its own 150 ms interval. With a single queue, one long list delayed every result behind it. The live display now redraws several lists together and limits visible rows to the available space. It writes each complete group to terminal history once.

On the same system, the skill stage took 5.3 s with the shared queue and 2.9 s with independent intervals in each of three alternating runs per version, rounded to 0.1 s. The starting version was the live display added locally after `1413fa1`. To isolate the display cost, run setup in a 68 × 22 tmux pane with local commands that immediately return successful results for the same 36 skills in groups of 20, 1, 10, 4 and 1. Check the time in the setup summary and count the 36 rows in terminal history. This measures the delay when results arrive together. Recheck redraw costs if the number of sources grows.

### Startup checks

**Accepted on 14 December 2026.** Read the global skill list and discover Workflow skills at the same time. Both must succeed before setup checks for duplicate names and starts installation. Setup buffers the two command logs separately so that failures keep their own diagnostics.

On the same system, the median preparation time fell from 3.62 s (3.47–3.67 s) to 2.82 s (2.76–2.86 s) over three alternating runs per version. The baseline was the local version with independent terminal groups and sequential startup checks. Time from the first child process launch to the first installation or update request in a terminal. Use the real global list (38 entries here) and Git discovery (20 skills), stopping before installation. Network and cache conditions affect the saving. Recheck if the CLI changes how it lists global skills.

## Codex skill catalogue

**Tested on 16 December 2026.** Keep the default layout for now. With 161 skills, `descriptions_and_names` saved about 30% of the catalogue tokens but left 24 names out of the initial list. With 64 skills, it saved about 9% and showed every name. Recheck after changes to the plugin mix or the catalogue limits. The effect on skill selection remains untested.

| Catalogue | Default tokens | Grouped tokens | Names shown after grouping |
| --- | ---: | ---: | ---: |
| Full chat with 28 plugins | 4,873 | 3,416 | 137 of 161 |
| Local CLI with 8 plugins | 1,653 | 1,506 | 64 of 64 |

The comparison used revision `be8f836`, macOS, Codex CLI 0.178.0 and GPT-6.3 Astra. Run `codex debug prompt-input hello` in an isolated Codex home with the same cached plugins and skills. Alternate the default layout and `skills.catalog_layout = "descriptions_and_names"` in TOML. Restore the original path prefixes and include the same host heading for both full chat samples. Check that the default block matches the original prompt before comparing names. Count the whole `<skills_instructions>` block with tiktoken 0.14.0 and `o200k_base`. All three runs per layout gave the same counts. These are local estimates for one catalogue, excluding tool definitions and skill file contents.

**Tested on 25 December 2026.** Adding `design-md` and `penpot` to the 21 Workflow skills at `7f4a856` added 33 tokens to the default catalogue. Only the two names and paths changed. Run the command above outside the repository in a directory with no project skills in it or its parents. Use Linux x86-64, Codex CLI 0.180.0, GPT-6.3 Astra at medium effort and the four bundled skills. Disable apps and plugins and replace the temporary home path with `~` before counting. Three runs per setup gave 578 and 611 tokens. Measure guide reads separately when changing a skill. Recheck if the CLI starts listing descriptions.
