# Layout and text

- Inspect the parent layout and `layoutChild` before moving a layer. Use `addFlexLayout()` or `addGridLayout()` for new layouts. For existing children, `penpotUtils.addFlexLayout(board, dir)` keeps visual order.
- In a layout, use order, gaps, padding, alignment and sizing. Check the parent size. Use `fill` for free space, `auto` for content and `fix` for a fixed size. Keep overlays outside normal layout.
- For free placement, `x` and `y` are page coordinates. `appendChild` and `insertChild` keep the page position. Use `penpotUtils.setParentXY` for parent coordinates.
- Clear unwanted wrapper backgrounds with `fills = []`. Replace complete fill or stroke arrays, keeping required entries.
- `resize(width, height)` sets text `growType` to `fixed`. Restore `auto-height` for wrapping or `auto-width` for growing labels. Check available fonts, weights and mixed text ranges.
- Check clipping, overlap and alignment at the required sizes. Inspect nearby content too.
