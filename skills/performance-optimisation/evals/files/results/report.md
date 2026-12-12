# Parcel trials

The production memory limit is 64 MiB per process. Label order matters. Each row uses the same release build settings and orders. Times are milliseconds for the whole job. Runs alternated with the baseline.

| Version | Times | Peak MiB | Output |
| --- | --- | --- | --- |
| Baseline | 60, 65, 62, 64, 61 | 40 | Matches |
| Parallel | 35, 38, 42, 37, 39 | 90 | Matches |
| Sorted | 24, 21, 22, 23, 24 | 41 | Different order |
| Pooled | 64, 60, 61, 65, 62 | 42 | Matches |
