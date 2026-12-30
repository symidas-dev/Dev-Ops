# Branching Strategy

- **Chosen Strategy:** Trunk-Based Development / GitHub Flow.
- **Permanent Branch:** `main` (always deployable, protected via Pull Requests).
- **Short-Lived Branches:** `<issue-number>-<short-description>` (e.g. `4-patients-module`), merged via PR after CI passes.
- **Conflict Policy:** The author of the later PR rebases or merges `main` into their branch and resolves conflicts locally before merging.
