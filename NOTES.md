# README notes (working file, folded into README.md in Task 8)

## Libraries
- Vite (react-ts template): dev server and build. The template also brings `oxlint` (lint) and `@types/node`.
- TanStack Query: server state (loading, error, retry, refetch).
- MUI + Emotion (MUI's required peer dependencies): accessible core components.
- Vitest, jsdom, React Testing Library (+ its required peer `@testing-library/dom`), user-event: tests.

## Setup
- Starter files moved unchanged to `src/api/`. Integrity check compares them with starter commit df294ed.
- `erasableSyntaxOnly` removed from `tsconfig.app.json`: `ApiError` in `mockApi.ts` uses a constructor parameter property, and that file must stay unchanged.

## Task 2: loading, errors, normalization
- Bad backend data is handled once in `normalizeDevices()`: a null or unknown severity becomes `unknown`, unknown issue types are kept as strings, a repeated issue ID within a device keeps only the first copy, and a null name or `lastSeenAt` stays `null` ("Unnamed asset" in the UI). Each case logs one `console.warn`.
- Surprise: in TanStack Query v5, refetching a query that has no data resets it to `pending` (the error is cleared). So "Retrying…" after a failed first load is detected as `isPending && errorUpdateCount > 0`, still from query state, not local state.
- `retry: 1` lives in `createQueryClient()`: one failure is retried silently, and the error shows only after two failed calls.
