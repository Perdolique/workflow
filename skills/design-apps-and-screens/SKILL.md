---
name: design-apps-and-screens
description: Design new apps and screens, including pages in an existing product. Use for layout, style, sketches, mockups, briefs and reviews of why a UI looks generic. Skip routine fixes and copy changes.
license: Unlicense
---

# Design apps and screens

Check the task, audience, platform and project first. Follow approved choices, project guidance, platform conventions and relevant skills. Keep the product’s language. If the task is missing, ask what people should be able to do. Ask only for missing facts that would change the design. Wait for them before the affected work. Make the remaining design choices yourself.

## Choose the result

For a new app or screen with no agreed design or matching example from the user or project, make a working comparison first, even if the user simply asks for an app. A shared style alone leaves the layout open.

Use one result for an agreed design, an example of the same task from the user or project, a small change, one clear solution or a request for one version. Follow the requested format and number. For advice, a review, a sketch, a mockup or a brief, give that output.

## When layout, interaction or style is open

1. Pick a real moment. What should the person see or do first? What must stay visible together? After the first action, what should change? If they do it again, what would they want to keep?
2. Look for two real interfaces that solve a similar task in different ways. Start with any the user supplied. To fill gaps, use project resources or public search when allowed. Search by product name and action. If you only find adverts or component demos, try another product. Keep private details out of searches.
3. Before building, check the source pages where possible. Open the screenshots in an image viewer or inspect the live product. Count only real screens where you can see the action or its result. If you have fewer than two, try another source where possible. Respect access limits. Say what you could not see. If the user or project requires a visual check you cannot do, ask for access or an image and wait before the affected choice. Otherwise continue with the evidence you have.
4. If you saw real screens, pick a detail to adapt and one to leave out. Check which details still make this task easier today. Weigh [the owner’s past choices](references/choices.md) against this task. Make your own design. Give the main subject or action the best space. For tools, let the idea shape layout, type and controls. Add pure decoration to a tool only on request. In playful work, carry the idea into art and motion.
5. When a screen or mockup leaves colour or type open, [compare samples](#choose-colour-and-type) first.
6. Before building the full screen, set the art direction in one sentence per design. What stands out, how do the details show it and what changes after use? Keep this out of the interface. Unless the user wants only the result, share the direction, main trade-off and links to any sources you checked. Do this before building a single design. For a comparison, share them only for the options you keep.

## Choose colour and type

1. Render and inspect small samples of the main task at the intended size. Use the same controls, labels and figures in the product’s language. For a list or table, show several rows together. Vary only open choices. For a single result, keep these trials private.
2. Compare what stands out before and after an action. If people follow several items at once, try repeating each item’s colour in its summary and controls. Show selection and warnings with a mark or words too.
3. For lists and controls, try one clear font family in different weights. Compare letter shapes, spacing and emphasis. Does a more striking font make the right row or control easier to find?
4. When both colour and type are open, compare palettes with the same type, then type with the same palette. Combine the parts that work.
5. Keep only visibly different options. A colour swap between items or a barely visible change of font still gives one design.

## For a working comparison only

1. Unless the user sets a number, compare up to three working versions. Use the same task and data. Keep the product’s navigation, style and constraints. Keep each version only if it makes part of the task easier than the others.
2. When layout and interaction are open, write a short plan for each version before coding. Use a planning tool or a temporary note outside the product. Name the main area, what people can compare at once, how they choose and correct, and what can move or go. Keep every required action in reach.
3. When both layout and interaction are open, keep only plans that differ from each other in what people see together, how they choose or correct a choice, and how the main parts fit. Replace plans that only change one panel. Where a choice is fixed, vary only what is open.
4. Build each version as a separate view. Share data and logic. Test the same task in each version. Compare the whole screens against the same rules before showing them. Fix or drop broken versions and repeats. If only one helps, show it. If you cannot give the requested number, say why.
5. Keep the plans and comparison separate from the product. If asked to build an app or screen, include the recommended version in the product.
6. For a real choice, give a comparison page or direct links. If the page collects feedback, separate comments on the whole set from those on one version. Give your pick and its main drawback. End with one question about which specific parts to keep, combine or drop. Use the answer to make one design.

## Build and check

- Make the usual action easy to find without hover. If dragging or tapping a picture is hard to discover, offer a clear way to do the same thing. Keep a second way only if it helps someone do the task. Show enough to tell similar targets apart before a click.
- Use familiar controls and a calm tone for warnings and decisions that are hard to undo. Explain the consequences.
- Follow light and dark system themes on the web unless the user or project sets one.
- Show input and focus at once. Keep controls steady and disabled states still. Use short transitions for hover and selection both ways. Animate what changes, such as a tick or a colour. Open and close dialogs smoothly. Keep changes instant on request or with reduced motion.
- Check every working version with sample data. Try the first step, main action, a hard choice, correction and return where possible. Test empty, short and full lists where relevant. Test existing actions too. Keep them unless asked to change them.
- Compare the positions and sizes of the control, nearby controls and text before and after a tick appears, a count changes or selection moves. Keep the pointer still for each comparison. Switch between short and long labels where present.
- For each main transition, check that a visible property takes a value between its start and end values in both directions. Track the selected mark or colour even if hover starts again. If a dialog fades, check opacity when it opens and closes. Repeat with reduced motion on. For instant changes, check the result stays clear without animation.
- Inspect the intended sizes, including the narrowest, and each supported theme. Verify facts, states, readability, spacing, clipping, visible keyboard focus and room to tap. Fix issues in scope. Say which checks were limited to still images or unavailable.
- For sketches and mockups, choose a suitable tool unless specified. Agree before changing a required tool, format or editing feature. Check the requested parts can be edited. Share the file or preview.

## Advice and options

- Recommend an approach and explain its main trade-off. For current trends, check dated examples from similar products. Count each original once and explain what fits.
- In a critique, explain how visible details affect the task and suggest a specific fix. [Check for generic choices](references/anti-slop.md) when asked. Edit only on request.
- When the user asks for options in sketches, mockups or advice, offer two or three unless they set a number. For sketches and mockups, show the same screen. For advice without previews, describe the options. Use the same task and content. Compare benefits and drawbacks. Combine the parts the user chooses.
- For a layout comparison, keep the style. Change what people see together or how they act. Drop cosmetic repeats. For palettes, keep the layout and show the background, text, main action and a relevant state. Check contrast and keep colour meanings.

## Write a brief only when the user asks or agrees

1. Use the agreed location or `ui-brief.md` in the project. Read any existing brief first. Preserve unrelated work. If it covers another design, ask where to save this one.
2. Cover the goal, interface and states, visual direction, responsive behaviour, accessibility needs and observable checks. Link sources. Name the components and design rules to reuse. Separate decisions, assumptions and choices left open. Label sample content.
3. Check that the next person can use the brief and share its location. If you cannot save it, send the full Markdown in chat.
