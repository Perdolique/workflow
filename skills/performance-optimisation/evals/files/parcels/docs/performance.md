# Bulk printing

Release 17 on Linux, Rust 1.89, optimised builds. Nine alternating runs on the same 100,000 orders and customers. The original scan took 2.8 seconds at the median and peaked at 48 MiB. The process limit was 64 MiB. We checked every label in input order.

- A full customer index took 0.19 seconds and produced identical labels. We rejected it because the process peaked at 92 MiB. Revisit if the limit rises or the index uses less memory.
- Grouping the output by customer changed the order of interleaved labels. This broke the contract.
- We considered a small bounded cache for repeat customers. We have no measurements of hit rates or speed.
