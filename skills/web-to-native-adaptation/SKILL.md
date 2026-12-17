---
name: web-to-native-adaptation
description: Use when bringing web features or changes to a native mobile app, including Flutter, Swift and Kotlin. Skip native-only fixes.
---

# Web to native

1. Trace the web flow in code, including how it maps data to and from the API. Inspect the flow in a browser with matching data. If code and the live app disagree, confirm which to follow before changing the affected behaviour.
2. Map each entry point, state and variant to its actions, visible result and return path. Use this map during implementation and for final checks.
3. Match web behaviour and visuals. Keep native differences allowed by the project or user. Ask before adding others.
4. Check each part as you go. At the end, compare the whole flow with the agreed reference on the same data. For saved changes, verify the new value on the server, then check it again after restarting the app. Fix mismatches and repeat the final checks until all criteria pass.
