---
name: performance-optimisation
description: Guide performance decisions in code changes. Use for optimisation requests, regressions, benchmark reviews and questions about speed, throughput, memory or resource limits.
---

# Performance optimisation

For the expected workload and frequency, prefer simple code that avoids needless work, I/O and memory use. Stay within the task. Separate existing costs from those the change adds.

Use the first match. Reassess when evidence changes.

1. For a request to optimise in depth, or if the project makes performance a core requirement for the affected path, read [Measurement](references/measure.md) and [Deep work](references/deep.md).
2. For any other performance goal, regression, applicable resource limit or concrete risk, read only [Measurement](references/measure.md).
3. For routine work, stop here. No benchmark, performance report or record is needed.
