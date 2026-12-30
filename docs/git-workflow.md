# Git Workflow

1. Create or pick a GitHub Issue with its Definition of Done (DoD).
2. Create a linked branch from `main` using `gh issue develop <issue> --name <issue>-<desc> --base main --checkout`.
3. Make atomic commits following Conventional Commits (`feat(...)`, `fix(...)`, `test(...)`, `docs(...)`, `chore(...)`).
4. Push the branch and open a Pull Request referencing `Closes #<issue>`.
5. Ensure CI checks pass, merge to `main`, and delete the feature branch.
6. Tag releases on `main` using annotated SemVer tags (`git tag -a vX.Y.Z -m "Release X.Y.Z"`).
