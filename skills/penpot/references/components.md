# Components and variants

- Match library, path and ID. Check `shape.component()`, `isComponentMainInstance()` and `isComponentCopyInstance()`. For nested layers, check the component head too.
- Use `component.instance()` for another copy. Keep links and overrides. Edit the copy for local changes. Check affected copies after shared changes.
- Before renaming, recheck name and ID. Skip uncertain changes to shared names. Preserve names outside the request.
- Create a component with `penpot.library.local.createComponent(shapes)`. Check the main instance. Use `penpotUtils.createVariantContainer` with the main shapes and their property values for a new group.
- Check `component.isVariant()` and `component.variants`. Inspect each group member’s `variantProps` and `variantError` via `variantComponents()`. Check for missing and duplicate combinations across all required sizes and states.
- `switchVariant(pos, value)` picks the nearest match on a copy. Verify every property afterwards.
