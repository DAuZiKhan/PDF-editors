# Tool: <name>

> One-line description of what it does.

## Slug
`<slug>` — used as the URL path (`/tools/<slug>`) and the BullMQ job name.

## Inputs
- **MIME types accepted:** ...
- **Multi-file?** yes / no
- **Free tier?** yes / no
- **Max size:** see global limits in `.env.example`.

## Output
- **MIME:** ...
- **Filename pattern:** `<original>-<suffix>.<ext>`

## Options (zod schema)

```ts
{
  // describe each option
}
```

## Pipeline

1. Browser presigns upload via `POST /api/upload-url`.
2. Browser PUTs the file directly to S3.
3. Browser POSTs the job descriptor to `POST /api/jobs`.
4. Worker pulls the job, downloads inputs, validates magic bytes, scans PDF
   structure where applicable.
5. Worker calls `<library function>` from `@pdforge/pdf-core`.
6. Worker uploads the output to S3 and returns a `JobResult`.
7. Browser polls `GET /api/jobs/:id` and exchanges the completed job for a
   signed download URL.

## Library used
- **<lib>**: <reason>

## Edge cases
- ...
- ...

## Failure modes
- ...

## Tests
- Unit test in `packages/pdf-core/src/__tests__/<slug>.test.ts`.
- E2E test in `apps/web/tests/<slug>.spec.ts` (Phase 1 deliverable).
