# Versioning Strategy

- **Scheme:** Semantic Versioning (`MAJOR.MINOR.PATCH`).
- **Channels:**
  - `dev`: every push to `main` (`X.Y.0-dev.<run_number>` and `:dev`).
  - `rc`: annotated tag `vX.Y.Z-rc.N` (`X.Y.Z-rc.N` and `:rc`).
  - `release`: annotated tag `vX.Y.Z` (`X.Y.Z`, `:X.Y`, `:X`, `:latest`).
- **Build Once, Promote Many:** Images are built and tested once per commit (`:<sha>`) and promoted to `dev`/`rc`/`release` via `docker buildx imagetools create` without rebuilding.
