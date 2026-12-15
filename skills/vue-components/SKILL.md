---
name: vue-components
description: Build, refactor, or review Vue 3.5+ SFCs and composables with idiomatic TypeScript. Use for Vue component mechanics in components, framework pages, and layouts, including public contracts, template logic, lifecycle handling, and CSS Module bindings. Use other skills for framework-specific APIs and framework-independent interface work.
license: Unlicense
---

# Vue component conventions

Follow project instructions and enforced lint rules first. Inspect the target, relevant callers and children, and a similar file if available. Follow local patterns for open choices. Check the APIs you reuse. Preserve public props, defaults, events, models, slots and styling hooks unless the task changes them.

## Components and composables

- Decide whether the change belongs in an SFC, composable, route, store or test. Apply Vue rules to SFCs, including Nuxt pages and layouts. Follow local rules or relevant skills for Nuxt APIs, routing, Pinia, TypeScript and web interfaces.
- Use project test conventions or a suitable unit or browser testing skill. When asked how to verify a change, say which applies.
- Order blocks as template, `<script setup lang="ts">`, then style. Put shared exported types in a separate `<script lang="ts">` above setup. Match local attributes, indentation, aliases and import order. Import Vue APIs from `vue` unless the project uses auto-imports.
- In setup, put imports, local types, `Props` and `Emits` before macros. Follow props and emits with models, state, composables, computed values, hooks and functions.
- Reuse matching local composables and component APIs. Write small fixed sets directly in the template. Keep one-off logic in the component script. Render repeated or dynamic structures from data.
- Extract a camelCase `use*` composable only for reusable behaviour, stateful logic or a component that is hard to follow. Keep markup, slots and styles in the component. Clean up effects where you create them, using lifecycle hooks or the helper's cleanup API.
- Return a plain object of refs, computed refs and functions with specific names. Prefer named options for more than two inputs. Accept only the input forms callers need. Use `toValue()` for mixed values, refs and getters.

## Props and events

- Use a named `Props` type for non-trivial props. Omit `readonly`. Prefer `defineProps<Props>()`. Preserve runtime declarations needed for validation or an existing API.
- Read declared props by name in templates. Leave template-only props without defaults unbound. Destructure only script inputs and defaults directly from `defineProps`. Alias conflicting names there. Keep the whole reactive object for APIs that need it or its dynamic keys.
- Use direct array and object defaults in destructuring. Rely on Vue's implicit `false` for absent Boolean props unless an explicit default affects behaviour, including for `undefined`.
- When a watcher or composable must track a destructured prop, pass a getter or another reactive source its API accepts.
- Use a named `Emits` type with `defineEmits<Emits>()` for every new or changed declaration, even for one event. Leave unrelated declarations alone. Use one call signature with a union of event names for a shared simple shape. Use an interface with named tuples for different payloads.
- Use props for one-way data, `defineEmits` for regular events and `defineModel` for two-way bindings, including named models. Keep model defaults in sync with the parent.

## Rendering

- Bind ready values. No `&&`, `||`, `!`, `??`, comparisons or ternaries in any template expression, including directives, bindings and interpolation.
- Use named `computed` values with reactive inputs for conditions, collection checks, formatting and derived classes. For nullable data, return the guarded value or `null` when needed for type safety.
- For lists available in script, including props, reuse ready fields. Prepare all derived row fields, including active state and `aria-current`, in a computed list before `v-for`.
- For calculations that script cannot prepare, pass render-only inputs such as slot props to small named pure helpers in the template. Keep the slot API and component structure when a helper is enough. Check slot presence during rendering, directly for a single slot or with a helper for combined conditions. Properties of `useSlots()` and `useAttrs()` are not reactive dependencies.
- Keep direct bindings, simple flags, `v-for`, slot syntax, class objects with ready values, `v-model`, handler calls and event forwarding inline. Put assignments and multi-step actions in named handlers.
- Keep template-only translations with literal keys and direct arguments inline. Prepare derived arguments and copy choices in script. Use full, clear names. Keep existing design-token names.

## Template refs and browser APIs

- Use low-level DOM APIs only when Vue bindings and refs cannot do the job. Use `useTemplateRef` for static refs. Let Vue infer the type unless type checking shows a gap.
- Use `useId` for internal element relationships. Bind the same ID to the target and each reference.
- In SSR or test-sensitive code, defer browser and element access until mount. Prefer lifecycle-safe composables for DOM work. Import VueUse helpers from `@vueuse/core` only if installed. Use them when the project already uses VueUse.
- For newly standardised HTML elements, check native handling during SSR and hydration. If Vue resolves the tag as a component, configure `compilerOptions.isCustomElement`. Check the browser console for hydration and unresolved component warnings.

## Styling and checks

- For styled components, use `<style module>` and `.component` on the root. Bind one structural `$style` class directly per styled element. For component-owned visual state, use literal global classes without extra styling attributes. Match them on the same element with `&:global(...)` under its structural class.
- Keep semantic attributes, test hooks and library state. Check consumers before changing attributes or selectors. Use `useCssModule()` for compiled classes needed in script. When designing a new API for callers to style rendered markup, offer a slot.
- List all new or changed SFCs and composables. Check each full template, script and style binding against these rules.
- Run project checks. After mounting, verify affected reactive inputs, including prop replacement, and conditional slots appearing and disappearing. Fix in-scope issues and report remaining gaps.
