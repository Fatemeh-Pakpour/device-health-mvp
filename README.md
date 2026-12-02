# Device Health case: starter kit

Copy these three files into your project (for example `src/api/`):

| File | What it is |
|---|---|
| `devices.json` | 240 fictional devices with their health issues |
| `types.ts` | The API contract, as described by the backend team |
| `mockApi.ts` | A fake API client: `fetchDevices()` and `acknowledgeIssue()` |

`mockApi.ts` imports the JSON directly, so your setup needs JSON imports enabled
(`"resolveJsonModule": true` in `tsconfig.json`; Vite supports this out of the box).

Please do not call the JSON file directly from your components. Go through `mockApi.ts`
as if it were the real backend.

All data is fictional. No real customers, machines or devices.
