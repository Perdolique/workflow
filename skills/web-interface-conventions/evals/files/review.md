# Approved versus actual

The approved receipt UI uses the shared danger token for Delete in both themes. Button padding is 12px in each state. A label uses `#767776` against white. The project requires a minimum contrast ratio of 4.5 for this label. The design includes small and large buttons with default and disabled states. The extra 2px focus ring in code was approved for keyboard users.

The web screenshot was taken in dark mode on desktop. The supplied mockup was exported in light mode for mobile. Two buttons are visible in each image but the images are unavailable here. Inspecting the implementation shows the small disabled Delete button uses `var(--accent)` in both themes. The light theme uses the same hex value for `--accent` and `--danger`, while dark has different values. The test log marks contrast as a pass at 4.50 after rounding.
