---
name: check-web-states
description: Check the result of building or changing a visible web interaction. Use for a working screen, even with an agreed design. Skip text edits, notes and static designs.
license: Unlicense
---

# Check web states

Before handing over a working web interaction, check each version the user will see. Follow project test rules. Preserve the agreed design, actions and data.

1. Open the working screen with sample data in a browser. Use the actual controls. Use a normal width and the narrowest supported width. Keep size and zoom fixed during each test.
2. Wait for fonts to load. Save screenshots at the start, first useful result and correction. Include open panels and the return. If a list grows, save another screenshot when it starts to scroll or reaches its limit. Try the longest real label.
3. Measure the control, nearby controls and text before and after each change, including changes in focus or font weight. Measure headings if they seem to move. Compare positions and sizes with the pointer still. If people select an item then change its value, measure each step separately. Switch between short and long labels and back.
4. For new or changed text styles, use the browser’s rendered font details to check which fonts draw the actual letters and digits. Look for missing characters or unexpected fonts in the scripts and weights used.
5. For numbers that should line up, compare the width of the text itself before and after a change. Try different digits with the same digit count and units, even with a fixed box or `tabular-nums`.
6. Measure contrast against the actual background in each affected state and theme. Check that colour keeps its meaning. Can people still see selection, warnings and limits without relying on colour?
7. Open the screenshots in a viewer and compare them at each width. Check whether each change helps. Check text and marks inside controls, both edges, clipping and overlap. Look at hover and keyboard focus. Does the highlight fit the control? Move the pointer away. Check the selection stays clear. Check motion on the running screen and repeat with reduced motion on.
8. Try the main action and a correction with the keyboard where supported. After a selection change or at a limit, check where focus goes. Press the same key again and check both the action and the item it affects. Check that unrelated choices stay the same.
9. Fix faults in scope. Repeat the same actions, inspect fresh screenshots of each corrected state and check the rest of the task still works.

Keep test images out of the product. If a browser or viewer is unavailable, try another allowed tool. Report what you checked and what you could not verify.
