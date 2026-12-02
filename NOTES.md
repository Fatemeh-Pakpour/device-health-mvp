# README notes (working file, folded into README.md in Task 8)

## Libraries
- Vite (react-ts template): dev server and build. The template also brings `oxlint` (lint) and `@types/node`.
- TanStack Query: server state (loading, error, retry, refetch).
- MUI + Emotion (MUI's required peer dependencies): accessible core components.
- Vitest, jsdom, React Testing Library (+ its required peer `@testing-library/dom`), user-event: tests.

## Setup
- Starter files moved unchanged to `src/api/`. Integrity check compares them with starter commit df294ed.
- `erasableSyntaxOnly` removed from `tsconfig.app.json`: `ApiError` in `mockApi.ts` uses a constructor parameter property, and that file must stay unchanged.
