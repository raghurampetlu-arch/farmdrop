# Project memory

## Product intent & audience

- **FarmDrop** — mobile-first web app connecting farmers in Andhra Pradesh & Telangana directly with local households. Keep the header minimal: logo and brand name only, with no subtitle.
- Roles at signup/login: Farmer (రైతు) / Consumer (వినియోగదారు); fields: name, phone (login key), state (AP/Telangana), district, village/panchayat/city.
- Core differentiator: **staggered daily supply relay** — 7-day rolling calendar spreads harvests across days to avoid same-day market flooding.
- Farmer side: relay calendar (claim open days, post kg/price/pickup/phone); cultivation log with District Sowing Radar (acres by crop chart) + tips on open future windows.
- Consumer side: "Daily Fresh Schedule" (7-day arrivals, total kg, ₹ savings vs retail) + "Browse All Crops" (filter by district/crop/search).
- Farmer phone numbers are shown with Call, WhatsApp, and Maps links only when the farmer opts in to share their number. Contact access is free.

## Brand personality & voice

- Trustworthy, direct, farmer-friendly; bilingual (English/తెలుగు) copy treated as first-class — toggle in top bar translates all labels, headings, badges, buttons (including back buttons: "← వెనక్కి"), and app name.
- Green savings badges; relay status badges (🟢 Open Slot / 🟡 Filling Up / 🔴 Full) make market saturation readable at a glance.

## Visual design & UX direction

- Clean earthy green-and-white palette, large icons/buttons, simple mobile navigation.
- Crop selection uses **real photographic thumbnails** (not line icons) in rounded square frames (`object-cover`, `rounded-lg`) with crop name + Telugu label below, green border on selection — in both the relay claim form and Log Cultivation. Supported crops: tomato, red onion, chili, mango, banana, okra (bhindi), brinjal. Okra/brinjal photos are closest-match stock; could be swapped for better shots.
- Top bar: built-in fd field-and-crop SVG logo, FarmDrop name, Share, and Profile / Settings.
- Relay calendar uses day-status color coding; consumer schedule groups arrivals by relative day (Today / Tomorrow / Day N).
- **Every inner/sub-screen has a prominent "← Back" button at top-left** returning to its parent view without losing session state.
- Empty states are designed prompts, not blank screens — consumer: "No harvests scheduled yet — check back soon"; farmer: "No crops logged yet — add your first crop above."
- Bar chart for sowing radar; lucide-react icons per `.bolt/prompt` (no chili icon exists — use alternative or photo).
- Tech: Vite + React JSX, Tailwind, `@/` alias per `.bolt/prompt`.

## Decisions, constraints & rationale

- The active FarmDrop flow stores listings, crop rates, and consumer preferences locally; contact sharing follows each farmer's privacy choice.
- **All demo/pre-seeded data removed** — both dashboards start empty; only user-created entries display.
- Location data: full official district lists — all 33 Telangana and 26 AP districts — in dropdowns (Telugu names on Telugu toggle).
- **India Post API lookup** (postalpincode.in) below district: accepts 6-digit pincode or village/panchayat name; returns selectable list filtered to AP/Telangana; pincode auto-fills State/District; manual village field as fallback.
- No credits, wallet, top-up, or contact-unlock flow is used by the app.
- Navigation changes preserve session state. Keep credentials out of memory/code.

## Open questions & assumptions

- India Post API is occasionally slow/down; manual village field covers this, but UX resilience could improve.
- Contact numbers remain hidden whenever a farmer has not opted in to share them.
- No farmer identity verification or listing accuracy checks; prices/stock trust-based.
- Retail comparison prices are seeded reference data, not live market feeds.
- Relay slot thresholds (Open/Filling/Full kg cutoffs) are heuristic; may need tuning per crop/district.
- Sowing radar and relay calendar compare farmers within the same district — cross-district behavior unverified.
- Contact history lists farmers who currently share their contact details; saved farms are kept separately.
- Crop photo assets are stock images; okra/brinjal shots may warrant replacement.