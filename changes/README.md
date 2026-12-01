# Changelog fragments

One file per change, added in the same pull request as the change. Pull
requests never edit `CHANGELOG.md` directly: two open changes that both edit it
conflict, and each conflict means a rebase and a full re-check.

A fragment is `changes/<YYYY-MM-DD>-<slug>.md`:

```markdown
---
kind: added
---

- One or more bullets, in the words a reader of the changelog needs.
```

`kind` is `added`, `changed` or `fixed`. The date is the day the change is
expected on `main`; folding corrects nothing, so pick it honestly.

`pnpm run changelog:fold` moves every fragment into `CHANGELOG.md` under its
date and kind, and deletes the fragments. It runs in one batched pull request
(about once a day), which is the only kind that edits `CHANGELOG.md`. Loki
reads `CHANGELOG.md`, so a change appears on the public changelog once its
fragment is folded.

`src/lib/content/__tests__/changelog-fragments.test.ts` refuses a fragment
that does not parse, and a pull request that edits `CHANGELOG.md` without
folding.
