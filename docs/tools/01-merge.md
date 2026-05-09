# Tool: Merge PDF

Combine 2+ PDFs into a single file, preserving page sizes per source.

## Slug
`merge-pdf`

## Inputs
- **MIME accepted:** `application/pdf`
- **Multi-file?** yes (2+)
- **Free tier?** yes

## Output
- **MIME:** `application/pdf`
- **Filename:** `merged.pdf`

## Options
```ts
z.object({ order: z.array(z.string().uuid()).min(2) })
```
Order is implicit in the input array today; explicit ordering ships with
the drag-and-drop tile UI in Phase 5A.

## Library
`pdf-lib` — pure JS, no native deps. We use `copyPages` so cross-document
references (fonts, images) are properly imported.

## Edge cases
- **Encrypted source PDFs:** rejected upstream by the magic-byte +
  scan-PDF gate, since `pdf-lib` would throw on `load()` anyway. The user
  is told to unlock first.
- **Mixed page sizes:** preserved per page; consumers expect that.
- **Forms / fields:** annotations are copied. Form-field flattening is a
  separate tool.

## Pipeline
Standard worker pipeline (see `_template.md`); `mergeHandler` lives at
`apps/worker/src/handlers/merge.ts`.
