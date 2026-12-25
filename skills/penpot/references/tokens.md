# Tokens and themes

- Identify the source with `penpot.library.tokensSource`. Even with an external library, read `penpot.library.local.tokens` for the file’s active sets and themes. The source can have different settings.
- Follow aliases. The last active set defining a name wins. Compare `resolvedValue` with the rendered value and `shape.tokens` with the intended role. Equal values can hide a wrong binding. Leave uncertain matches unchanged.
- Keep the file’s active sets and themes unchanged during checks and recovery unless the user asks to switch them. For audits, inspect definitions, report scope and broken aliases, and count alias references before calling a token unused.
- Check `penpot.library.local.tokens.isEditableTokens` before editing definitions. External definitions are read-only. You can still bind them locally.
- Follow existing names and scales. Give distinct roles their own aliases. Bind only the intended properties, such as `fill`, `strokeColor` or `borderRadiusTopLeft`.
- Skip properties already bound to the right token. Repeating `applyToken` with the same token or writing a raw value can remove the binding.
- A layer can keep its old colour after `resolvedValue` changes. In a later call, check bindings, values and exports for affected layers in each requested theme. Flag any theme you could not check visually.
