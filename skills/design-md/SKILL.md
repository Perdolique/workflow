---
name: design-md
description: Create, update or check DESIGN.md for an existing visual system. Skip screen briefs and tasks that only use the guide.
license: Unlicense
---

# Document a design system

- Follow the project's format and source priorities. Preserve unrelated text, comments and custom fields. Default to the project root for a new guide. Use the [DESIGN.md format](references/format.md) when no local format exists.
- Read the sources without changing them. Trace tokens through aliases, themes and overrides to component states. Keep distinct roles even when values match.
- In design files, compare library definitions and instances with exports. On a working site, compare computed styles with the rendered page. A screenshot alone cannot establish token names, exact fonts or breakpoints.
- Cite the source near each rule. Preserve units and conditions. Check another use before generalising. Resolve conflicts before changing a rule. Mark gaps.
- Check links, token references and a representative component against the source in each documented theme and state. Run the project's checks. For a review, report findings only.
