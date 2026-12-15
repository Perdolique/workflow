---
name: typescript-conventions
description: TypeScript coding conventions for writing, reviewing, and refactoring typed code. Use when working on `.ts`, `.tsx`, or files that embed TypeScript such as Vue, Astro, or Svelte components. Also use for TypeScript snippets, typed refactors, and review comments about code organization or function structure.
license: Unlicense
---

# TypeScript coding conventions

- Follow project instructions, lint and configuration first. Apply these rules to TypeScript, including embedded scripts. Use available framework, testing and library skills where relevant. Follow framework rules in templates.
- Use Valibot for runtime validation schemas. Follow the project's schema layout and reuse matching contracts.

## Expressions

- Use a bare `return` instead of `return undefined`.
- Give non-trivial intermediate results clear names with `const` or `let` before using them in calls, properties, arrays, conditions, loops, spreads, returns or larger expressions. This includes nested calls, awaited values, constructors, chained transforms, built strings, ternaries and compound expressions.
- Keep simple expressions inline, including access, optional chaining, `??`, unary checks, comparisons and one-step arithmetic. Keep a clear calculation in the initialiser that names its result.
- Keep nested and chained declarations such as schemas, queries and rules in the library's usual form. Name computed inputs such as `parseId(rawId)` first.
- Preserve behaviour, evaluation order, short-circuiting and complexity. Keep conditional work inside its branch. Avoid extra passes or collections just for formatting.

## Functions and types

- Drop pass-through wrappers unless they add behaviour or define a clear domain boundary.
- For wrappers, reuse source types and inference. Add local named types only for a narrower contract or a gap shown by type checking. Name and test any contract the wrapper takes on through changes to results, errors, lifecycle, validation, mapping or side effects.
- In interfaces and named object types, give nested object shapes their own named interfaces, including in arrays and unions. This applies only to type declarations.

## Copies and intent

- Share values when safe. Each object or array spread needs a reason, such as a merge, immutable update, fixture override or required copy. Spread copies only the top level. Copy nested values when they must stay independent.
- List fields explicitly when shaping objects such as view models and payloads. Apply the same rules in tests, fixtures and reviews.
- Use clear names for routine code. Add or keep a short comment only when the code does not explain a decision, constraint, workaround or spread. Explain a shared utility's contract when its role is easy to confuse.
