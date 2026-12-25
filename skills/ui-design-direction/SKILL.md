---
name: ui-design-direction
description: Use when designing a new web, mobile or desktop app, choosing an app’s layout or style, creating or reviewing UI sketches or mockups, checking why a UI looks generic, or writing a UI design brief.
license: Unlicense
---

# UI design direction

- For advice, give a recommendation and its main trade-off in chat.
- Write a brief only when the user asks for one or agrees to it.
- For a critique, explain how visible details affect the task. [Check for generic choices](references/anti-slop.md) when asked. Suggest a specific fix. Edit only on request.

## Design a new app screen

- Keep approved choices, platform conventions and existing app patterns.
- Choose the layout and spacing for the task, screen size and input method. Keep related facts together. Make the main action easy to reach and its effect clear.
- Match the tone to the audience and task.
- Choose the visual approach by what people want to do.
  - When the experience itself is the goal, as in games, interactive art or playful sites, skip the picker and catalogue. Develop an original idea that guides the layout, artwork, type, motion and interactions.
  - For practical tasks, express the style through type, colour and controls. Add decoration only when the user asks for it.
- For warnings and decisions that are hard to undo, use a calm tone and familiar platform controls. Make the consequences clear and skip the picker.
- Otherwise, use the picker only when the user wants one design for a new practical app and leaves the style to you.
  - Run `node scripts/pick.ts <task>` once from this skill’s directory for the main task. Use `scan` for lists, `compare` for choosing between options, `control` for live tools, `read` for long content or `edit` for entering data.
  - Use the suggested [visual direction](references/design-directions.md) for appearance only. If no task fits or the script is unavailable, choose a suitable style yourself.
- When you skip the catalogue for a web app, follow the system’s light and dark themes unless the user or project sets one.
- Adapt the style to the product and task. Keep it consistent across related screens. Check the main action, states and supplied facts at the requested sizes and in the supported themes.

## Clarify the design

1. Understand the task.
   - Identify the user, task, screen or flow, and platform.
   - Read the supplied examples, project guidance, and existing screens.
   - For current trends, check dated examples from comparable products. Count each original once and explain what fits this task.
   - Build on approved styles, components, and decisions.
   - Ask about missing facts that would change the design. Wait before giving advice or drawing sketches that depend on the answer.
   - Explore open preferences and make the choices the user leaves to you.
2. For sketches or mockups, choose a tool that can deliver the result.
   - Check the available tools and follow the relevant skills and instructions.
   - Follow the user’s tool and format choices. Pick a suitable tool yourself when they leave it open.
   - If you cannot meet a tool, format, or editing requirement, explain the limit and agree on an alternative first.
3. When the user wants options, make them easy to compare.
   - Use the product’s content and the user’s task to shape each option.
   - Show two or three sketches of the same screen with the same content.
   - Choose layouts for the task and platform. For practical tasks, use the [visual directions](references/design-directions.md) for style ideas.
   - If previews are unavailable and the user only wants advice, describe each option in chat.
   - For layouts, keep the chosen style. Vary emphasis, density, or how users find the main action.
   - For palettes, keep the layout fixed. Show the background, text, main action, and a relevant state.
   - Check palette contrast and preserve existing color meanings.
   - Explain each option’s trade-off and recommend one for the user’s task.
4. Inspect the finished sketches or mockup at the intended size before sharing.
   - Check what stands out first, readability, spacing, clipping and room to tap. Separate visible risks from behaviour that needs a working interface.
   - Check that each option shows the difference you describe.
   - For an editable mockup, verify that text and layers can be edited in the delivered design.
   - Give the user the preview, file, or link they need to see or edit it.
5. Refine the choice.
   - Ask only about choices that affect the design, in chat or with a clarification tool.
   - Turn feedback like “calmer” into changes to type, spacing, or color in the chosen sketch.
   - Combine the traits the user picks.
   - Wait for required answers before writing the brief.
   - Record decisions the user leaves to you as assumptions.

## Write the handoff

1. Choose where to put `ui-brief.md`.
   - Use the requested location or default to the project working directory.
   - Read any existing file before updating it. Keep unrelated content in the same brief.
   - If the file covers a different design, ask where to save the new brief.
   - If file writing is unavailable, give the complete Markdown in chat.
2. Use these sections as a guide. Match the detail to the task.
   - **Goal and scope.** Name the user, task, screen or flow, target platforms, and requested design output.
   - **Interface and states.** Set the information order, main action, and relevant states and responses.
     - Use approved content or clearly label sample content.
   - **Visual direction.** Describe the hierarchy, density, and chosen traits a designer can apply.
     - Link approved sources. Name the components and design rules to reuse. Explain constraints behind unusual choices.
   - **Responsive and platform behavior.** Cover changes for screen space, input method, and platform where relevant.
     - Include applicable accessibility needs.
   - **Acceptance checks.** Give observable checks for the user’s task and design decisions.
   - In each relevant section, distinguish requirements, assumptions, and choices left to the designer.
3. Check and deliver the brief.
   - Read it as the design agent’s first message. Check that its decisions and sources can guide the work.
   - Return the brief’s location and note assumptions that affect the result.
