# Default DESIGN.md format

Follow the [DESIGN.md specification](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md).

- Put the name and supported tokens in YAML front matter. Quote hex colours and references. Use distinct paths for theme values.
- Use only relevant level-two headings in this order.
  1. `Overview`
  2. `Colors`
  3. `Typography`
  4. `Layout`
  5. `Elevation`
  6. `Shapes`
  7. `Motion`
  8. `Voice & Content Strategy`
  9. `Components`
  10. `Do's and Don'ts`
- Check YAML syntax, repeated keys across blocks, duplicate headings, cycles, token types and names that collide on export. Run the `@google/design.md` linter when available.

## Example

```markdown
---
version: alpha
name: Job desk
colors:
  primary: "#164893"
  on-primary: "#FFFFFF"
typography:
  label:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
components:
  assign:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
---

# Job desk

## Overview

In `jobs.html`, dispatchers assign open jobs.

## Colors

The action colours come from `theme.css`. Only the light theme is defined.

## Typography

`theme.css` sets action labels in 16px Inter at weight 600 with a line height of 1.5.

## Components

Use Assign on the selected job, as in `jobs.html`. The source does not show a disabled state.
```
