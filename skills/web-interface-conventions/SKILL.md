---
name: web-interface-conventions
description: Build or review framework-independent web interfaces, including comparisons with approved designs. Use for HTML and accessibility, CSS and responsive behaviour, visual content and forms, or synchronous and asynchronous interaction states.
license: Unlicense
---

# Web interface conventions

This skill owns framework-independent interface behavior and presentation. Framework skills own framework APIs and component mechanics.

## Build or review the interface

- Inspect the task, approved sources and existing UI first. Reuse matching layouts and components. Preserve approved designs, copy and assets. Use the project's content and localisation system.
- Resolve conflicts with requirements, accessibility, browser support or project conventions before implementing the affected choice.
- Ask about open product choices unless the user has left them to you. Continue work that does not depend on the answer.
- Give each page a descriptive title and a `main` region. Make the main action clear.
- Choose HTML elements for their meaning. Prefer native elements to ARIA roles. Use buttons for actions and links for navigation.
- Give controls accessible names and visible focus. Keep them stable across states.
- Give informative images useful alt text. Hide decoration from assistive technology. Check that images and icons render.
- Follow project browser targets, base styles and themes. Default to plain CSS. Reuse existing tokens. When related selectors must share a non-trivial value, define one semantic custom property at their nearest shared scope.
- Declare supported schemes with `color-scheme`. If none are specified, support light and dark with shared tokens. Prefer `light-dark()` where supported.
- Cover only the affected user journeys, states and transitions. Check content extremes, screen sizes, keyboard, mouse, touch and reduced motion where relevant.
- Check the unrounded contrast ratio in each changed state and theme. Use more than colour to show meaning.

## When to read more

For routine styling and simple pages with native controls, this checklist is enough unless a decision below applies. Read only the matching references before making that decision.

- [Design sources](references/design-sources.md) for missing or conflicting content, artwork, shared layouts, components or translations.
- [Visual hierarchy](references/visual-hierarchy-and-content.md) for redesigns or open choices about grouping, priority, copy density, disclosure, colour accents, icons or graphics.
- [Semantics](references/semantics-and-accessibility.md) for landmarks, reading order, dialog markup or client navigation.
- [Styling](references/styling-foundations.md) for CSS reviews, token audits, selector ownership, resets, compatibility or theme changes.
- [Layout](references/responsive-layout.md) for overflow, size constraints or responsive breakpoints.
- [Forms](references/forms.md) for fields, validation or file selection.
- [Interaction](references/interaction-states.md) for custom controls, focus changes, dialogs, icons, counters or announcements.
- [Async feedback](references/async-feedback.md) for pages that load or refresh data, pending work, retries, cancellation or third-party UI.

## Finish the interface

- Check the result against approved sources, required content, states, transitions and layouts.
- For visual comparisons, match content, theme, viewport and zoom after assets load. Check each required state of each variant. Verify token roles even when colours match. Keep approved exceptions. Report what images alone cannot prove.
- Use the project's browser or E2E testing skill for browser checks and regression tests when available.
- Report unresolved product choices and visible issues.
