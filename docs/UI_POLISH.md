# UI polish guidance

Documentation only. This file guides a later polish pass. It does not change the spec (`docs/superpowers/specs/2026-12-02-device-health-design.md`), which still wins on behaviour, or `AGENTS.md`.

## 1. Reference

| File | Role |
|---|---|
| [`docs/design/desktop-layout.png`](design/desktop-layout.png) | The main reference: a desktop view (2880 × 3056 px, about 1440 px CSS width at 2×) with the detail panel open. |
| [`docs/design/desktop-loading.png`](design/desktop-loading.png) | The first-load state at desktop width (2880 × 1756 px): a loading header and a skeleton table inside the table card. Used only for §3.8. |

The two images agree on surfaces, header and column layout. There is no mobile or panel-closed reference. Sections 5.2 and 5.3 derive those layouts from the desktop PNG.

Use the PNG for **styling only**: spacing, type scale, colour, borders, alignment and hierarchy. Its rows, names, serials, counts, issue texts and times are sample data. Wherever the PNG's content differs from the code, the code wins (§6).

## 2. Must stay unchanged

- **Table:** six columns in this order with these exact header labels: `Asset`, `Serial number`, `Model`, `Most severe open issue`, `Open issues` (right-aligned), `Last seen`. Cell values, `Unnamed asset`, `Last seen unavailable`, `Just now`, the future-timestamp date plus note `Timestamp is in the future`, and all `Intl` formatting stay as they are. Accessible table name: `Devices with open issues`.
- **Domain:** normalization, `isOpen()`, the representative issue (`representativeIssue`), `compareRows` / `compareIssuesByPriority` / `sortIssuesForDetail` in `src/domain/triage.ts`, the filter and search semantics, and the empty states with their copy.
- **Fetching:** `useDevices`, `retry: 1`, loading, load error and Retry, Refresh, "Updating…" / "Updated …", the failed-refresh banner, cached data kept after a failed refresh, and the shared `useNow` clock.
- **Selection and panel:** a row click or the name button opens the panel; focus moves to the panel `h2`; Close returns focus to the row's name button, or to `#device-search` if the row is no longer listed; "Clear filters" sends focus to search; background refetches never move focus. Panel copy is unchanged: heading, asset line, `Serial … · … · Firmware …`, `site, country`, `Last seen: …`, `Suggested action: …`, `formatDetectedAt` output, status labels on non-open issues only, and the three panel alerts.
- **Accessible names used by tests:** `Search asset or serial`, `Highest open severity` (native `<select>`), `Refresh`, `Retry`, `Clear filters`, `Close details`, and the panel landmark named by its `h2`.
- **No new dependencies**, no `src/api/*` changes, no DataGrid, sort controls, pagination, router or icon package. MUI core with `sx` only, and severity colours stay in the one `severityColors` map.

## 3. Authorized visual changes

### 3.1 Page and surfaces
- Page background `#f5f7fa`. The table, filter bar and panel sit on white cards with a `1px solid #e4e7ec` border and 8 px radius, with no shadow. White on `#f5f7fa` is only 1.1:1, so the border is what separates the cards.
- Desktop gutters about 24–32 px. Gaps between cards 16–24 px (`spacing={2}`–`3`).
- Typography: keep the MUI default font stack. The PNG appears to use Inter, but adding a font is a dependency, so don't. Body text 15–16 px; serials in a monospace stack (`ui-monospace, SFMono-Regular, Menlo, monospace`). Primary text `#101828` (17.7:1), secondary text `#475467` (7.7:1 on white, 7.0:1 on `#f2f4f7`).

### 3.2 Header
- `h1` "Device Health": bold, about 28–32 px.
- Under the `h1`, add the static subtitle from the PNG, *Machines with at least one open issue, most urgent first.*, in secondary text. It is accurate (`buildDeviceRows` filters to `openCount > 0`).
- On desktop, move `RefreshStatus` to the right of the header row, with "Updated …" text then the outlined Refresh button. Keep the button text exactly `Refresh`. A decorative inline SVG refresh glyph with `aria-hidden` is optional.
- Keep the failed-refresh `Alert` where it is (below the header, above the filters).

### 3.3 Filter card
- A white card holding: search, severity, and the order explanation (§4) on the right, which wraps under the controls on narrower screens.
- Labels sit above the fields, as in the PNG. Use `slotProps.inputLabel.shrink` or `FormLabel` so the label **text** stays `Search asset or serial`. Don't adopt the PNG's `Search` label or placeholder.
- A decorative inline SVG magnifier in the search field (`InputAdornment`, `aria-hidden`) is optional.
- The severity control stays a native `<select>`.

### 3.4 Table card
- Header row: `#f9fafb` background, 13–14 px semibold secondary text, `1px #e4e7ec` dividers between rows. Cells use top alignment (`verticalAlign: 'top'`) and about 16 px vertical padding.
- **Asset:** bold `#101828` text instead of link blue. It is still the same `Link component="button"`, with underline on hover and a visible 2 px focus outline (`:focus-visible`, `#1d4ed8`). `Unnamed asset` may be italic.
- **Serial:** monospace, secondary colour.
- **Most severe open issue:** stack the chip **above** the message (column, gap 4–6 px) instead of side by side. The message wraps and is never truncated.
- **Selected row:** a `#eef4ff` background plus a 3–4 px `#1d4ed8` left accent (`box-shadow: inset 4px 0 0 #1d4ed8`, so the columns don't shift). This must not look like a severity colour. Hover is a lighter neutral grey.
- **Future-timestamp note:** keep the text but change the colour. It currently uses MUI `warning.dark` (`#e65100`), which is **3.79:1 on white and fails AA** for caption text. Use `#b54708` (5.4:1) or `text.secondary`.

### 3.5 Severity chips (update `severityColors` in `src/app/theme.ts`, keep it one map)
The PNG uses tinted chips with coloured text. All values below were checked at ≥ 4.5:1:

| Severity | fg | bg | Ratio |
|---|---|---|---|
| Critical | `#b42318` | `#fef3f2` | 6.05 |
| Unknown | `#5b21b6` | `#f3effe` | 7.95 |
| Warning | `#93370d` | `#fffaeb` | 7.21 |
| Info | `#175cd3` | `#eff8ff` | 5.57 |

The text label stays the main cue. The PNG's leading shapes (● Critical, ◌ Unknown, ▲ Warning, ○ Info) are optional and decorative: inline SVG or CSS, `aria-hidden`, with no change to the chip's text, so `getByText('Critical')` still matches. Unknown stays visibly distinct from the three API severities (D11).

### 3.6 Detail panel
- Card as in §3.1, width about 380–420 px on desktop, aligned to the top of the table.
- Header block: an optional `DEVICE DETAILS` overline in secondary text. Note that this adds visible text but not to the `h2`, so the landmark name stays the asset name. Then the `h2` (semibold, about 20 px) and the close button (§3.7) at top right. A divider separates the header from the body.
- Body: keep the four existing lines and their text. They may use secondary colour with more spacing, but don't split them into the PNG's labelled two-column grid (see §6).
- Issues: each `li` becomes a bordered card (`1px #e4e7ec`, 8 px radius, 12–16 px padding, 12 px gap between cards). The first line holds the chip and the type label (semibold). For non-open issues, the status label sits at the right as an outlined text badge.
- Suggested action: may sit in a tinted box (`#f2f4f7` background, 6 px radius). The text inside stays `Suggested action: {text}` as one string. Bolding the "Suggested action:" prefix in a nested span is fine.
- Closed issues stay on `text.secondary` with no opacity (Task 7 ruling). Their cards may use a `#f9fafb` background.

### 3.7 Close button: X icon (authorized change)
- Replace the text button with `IconButton aria-label="Close details" onClick={onClose}` (unchanged handler).
- Icon: an inline `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">` with two 2 px strokes in `currentColor`. No icon package.
- Circle: a 36–40 px button (comfortable pointer target) with `border-radius: 50%` and a `1px solid #667085` border (4.97:1 on white; non-text contrast needs ≥ 3:1). The X is `#101828`.
- States: hover `#f2f4f7` background; active a slightly darker background; `:focus-visible` a 2 px `#1d4ed8` outline with a 2 px offset. Don't rely only on the MUI ripple.
- Focus restoration is unchanged, because `closePanel()` in `App.tsx` is untouched.

### 3.8 Loading state (`desktop-loading.png`)
The loading screen shows the whole page, as in the PNG. `App` renders it only while `isPending && !showLoadError` (the condition it already had, now named `showLoading`), so no logic changes.

- **Page placeholders:** a greyed-out Refresh button in the header (`LoadingRefreshButton`) and a greyed-out filter card (the real `FilterBar` with `disabled`). Both are disabled and `aria-hidden`, so they can't be used or reached and screen readers only hear "Loading devices". The real controls appear with the data, as before. There's no "Updated" text and no ordering caption while loading.
- **Loading card:** `LoadingState` (`src/components/FetchStates.tsx`) restyled into the table card from §3.4, below the filter card.

- **Loading header** (16–20 px padding): a decorative status dot on the left (an 8 px `#1d4ed8` dot inside a 20 px `#eef4ff` ring, `aria-hidden`), then **Loading devices…** in semibold primary text, with a secondary line *Checking your fleet for open issues.* below it.
- **Progress bar:** the existing indeterminate `LinearProgress` (keep `aria-label="Loading devices"`), restyled as a thin 3–4 px bar with rounded ends, `#1d4ed8` on a `#e4e7ec` track, below the text inside the header padding.
- **Skeleton table:** a header row with the **real** labels (`Asset`, `Serial number`, `Model`, `Most severe open issue`, `Open issues`, `Last seen`) in the §3.4 header style, then 7 rows the height of a loaded row. Each cell gets an MUI `Skeleton` (`variant="rounded"`, `#eaecf0`-like default) roughly sized to its content: short bars for serial, model and last seen, a tiny square right-aligned for open issues, and a chip-sized block above a longer line for the issue column. Use fixed, varied widths per row, not random ones, so the render is stable.
- **Accessibility:** the skeleton is decorative. Wrap the whole skeleton table in `aria-hidden="true"` so it is not announced and is never found as a `table` (the tests rely on no table existing until data arrives). The progress bar and the "Loading devices…" text carry the state.
- **Motion:** the skeleton's pulse stops under `prefers-reduced-motion: reduce`. The progress bar may keep animating, as it is the progress indicator itself.
- **Mobile:** the card is full width. The skeleton is clipped at the card edge (`overflow-x: hidden`) rather than scrollable, because browsers make a scroll area keyboard-focusable and a focus stop must never sit inside `aria-hidden` content.

## 4. Ordering copy (checked against `src/domain/triage.ts`)

The PNG's caption reads: "Order: highest open severity (Critical → Unknown → Warning → Info), then most open issues at that level, then the oldest." It drops the device-ID tie-break, and "the oldest" is vague: it could be read as Last seen. `compareRows` sorts by:

1. highest open severity (`SEVERITY_RANK`: critical 0, unknown 1, warning 2, info 3);
2. **count of open issues at that severity**, descending (`countAtWorst`, not `openCount`);
3. **oldest open issue at that severity** (`oldestAtWorst`, the representative's `detectedAt`), ascending;
4. device ID, ascending.

Use this copy in the filter card (§3.3), in secondary text, with "Order:" in bold:

> **Order:** highest open severity (Critical → Unknown → Warning → Info), then most open issues at that severity, then the oldest issue at that severity, then device ID.

It is plain text, not a control: no button, link or sort affordance. The comparator does not change.

## 5. Layouts

### 5.1 Desktop, panel open (≥ `md`, as in the PNG)
Header row (title and subtitle on the left, refresh on the right), then the filter card at full width, then a row with the table card (`flex: 1; min-width: 0`) and the panel card (fixed width) beside it. The panel scrolls with the page; don't make it sticky unless it stays fully reachable by keyboard and at 200 % zoom.

### 5.2 Desktop, panel closed
The same layout, with the table card taking the full width.

### 5.3 Mobile (< `md`, check at 375 px)
- Header stacks: title, subtitle, then the refresh status and button on one line (wrapping if needed). Gutters 16 px.
- Filter card: search, severity and order text stack at full width.
- Table card: keep the real `<table>`. `TableContainer` scrolls horizontally inside the card (`overflow-x: auto`) and the page itself never scrolls sideways. Don't turn the table into cards and don't hide columns.
- Panel open: the panel renders **below** the table at full width (the current `Stack` column order). Opening it still focuses its `h2`, which scrolls it into view. The close button stays at the top right of the panel and is at least 40 px.

## 6. Where the PNG conflicts with the code

| PNG shows | Resolution |
|---|---|
| Headers "Asset name", "Device model" | Keep `Asset`, `Model`. |
| "11 machines with open issues" / "Fleet: 240 machines" above the table | **Leave out.** These are new derived content not in the spec. The card has no header text. Adding a count is a separate feature decision. |
| `Search` label and the placeholder "Search asset name or serial number" | Keep the label `Search asset or serial`, with no placeholder. |
| Panel fields as a labelled grid (Serial number / Device model / Site / Firmware), site as "Hamburg · HafenCity Nord", Last seen with an absolute date | Keep the existing four lines and their formatting. Only spacing and colour change. |
| "3 open · 1 acknowledged · 1 resolved" summary and an "Issues" subheading | Leave out (new content). |
| `Open` badge on open issues | Leave out. A status label appears only for non-open issues, as now. |
| "Detected 2 Dec, 07:41 · 31 min ago" | Keep `formatDetectedAt` output unchanged. |
| "Suggested action" as a separate heading | Same box styling, but the text stays the single string `Suggested action: …`. |
| "× Close details" text link | Replace with the circular X `IconButton` (§3.7). |
| Order caption without the device-ID tie-break | Use the corrected copy in §4. |
| Loading PNG: disabled search, severity and Refresh controls (with no "Updated" text) shown while loading | **Shown as decorative placeholders** (§3.8): disabled, `aria-hidden`, with no handlers. The real controls still appear only once data exists, so behaviour is unchanged. |
| Loading PNG: headers "Asset name", "Device model" in the skeleton | Use the real labels, as in the loaded table. |
| Loading PNG: no ordering caption | Nothing to do. The filter card, and its caption, only appear once data has loaded. |
| Loading PNG: "Checking your fleet for open issues." | Add it as a secondary line. It is new static copy that changes no existing message. |
| Muted (lighter) resolved card | Use a background tint and `text.secondary` only, never opacity. |

## 7. Acceptance checklist

- [ ] **Visual:** a side-by-side check against `docs/design/desktop-layout.png` at about 1440 px matches its card surfaces, borders, radius, spacing, header hierarchy, top-aligned cells, stacked chip and message, selected-row accent, and panel issue cards. Checked at 375 px with the panel open and closed: no page-level horizontal scroll, and the panel is below the table.
- [ ] **Loading:** throttle or delay the request and compare with `docs/design/desktop-loading.png`: the loading header, thin progress bar and 7 skeleton rows sit in the table card with the real column labels. The skeleton is `aria-hidden`, its pulse stops with reduced motion, and the progress bar is still named "Loading devices".
- [ ] **Contrast:** all text ≥ 4.5:1 (chips as in §3.5, future-timestamp note no longer `#e65100`), the close-button border and focus outlines ≥ 3:1, no opacity used to mute content.
- [ ] **Data unchanged:** column order and labels, cell text, fallbacks, empty-state, error and banner copy, and date/time output match before and after. `git diff` shows no changes under `src/api/` or `src/domain/`, and `severityColors` is still a single map.
- [ ] **Behaviour unchanged:** ranking, representative issue, search, severity filter, Refresh/Retry, the failed-refresh banner, selection and panel states behave as before. All existing tests pass **without changing their assertions**.
- [ ] **Keyboard:** Tab reaches search, severity, Refresh, every name button and the close button, with a visible focus ring on each. Enter or Space opens the panel and focuses the `h2`. The X button (name "Close details") closes it and returns focus to the row, or to search when the row is filtered out.
- [ ] **Checks:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and the API hash check all pass. Git state is left to the developer.
