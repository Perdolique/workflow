---
name: penpot
description: Inspect, export or edit Penpot designs via MCP, recreate a UI in Penpot or implement a Penpot design. Skip images that only mention Penpot as their source.
license: Unlicense
---

# Penpot

For advice from supplied material, use that evidence. For live work, read `high_level_overview` once before other Penpot tools. Look up unfamiliar members with `penpot_api_info`.

## Find the target

1. Pass the chosen `sessionId` to tools that accept it. If several sessions are listed and none was chosen, ask which to use. With no session, ask the user to open the file and connect via **MCP → Connect** (remote) or the MCP plugin (local).
2. Check the file and page with `execute_code`. For selection tasks, save the shapes and IDs in `storage` in that call.
3. On a connected dashboard, `penpot.currentFile` is `null`. If `penpotMgmt` is available, open the requested file with `await penpotMgmt.openFile(fileId)`. Recheck the file, page and any target shapes.
4. For shape tasks, resolve an empty or unclear target first. Find the original shapes by ID and inspect them with `penpotUtils.shapeStructure`. For a visual check, call `export_shape` with each `shapeId` and inspect the result at the intended size. `selection` exports only the first currently selected shape.

Leave designs unchanged for inspection, export and implementation in code.

Read only the relevant guides for [layout and text](references/layouts.md), [components and variants](references/components.md), [tokens and themes](references/tokens.md) or [recreating a UI from code](references/code-to-design.md).

## Edit and verify

- Reuse existing components, styles and assets. Confirm the original file, page and shape IDs before each small batch of edits, even if the selection changes. Before a large restructure, check that `await penpot.currentFile.saveVersion(label)` succeeds when available.
- Run `await penpot.waitForLayoutUpdate()` before measuring in the same call. In a later call, check structure, content, bindings and editability. Inspect the export after visual changes.
- After a timeout or rollback, inspect what survived and repeat only missing work. For a permanent save failure, ask the user to reopen the file. Verify the saved result before reporting success. Use `penpot.location.href` for a link to the current view.
