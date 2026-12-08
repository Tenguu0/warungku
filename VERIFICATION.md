# WarungKu — Verification Report

Verified: **8 Dec 2026** (WIB), against the app served via `python3 -m http.server 8137`
and driven in a real headless Chromium (Playwright, cached build chromium-1255).
Test script: `/tmp/warungku_e2e.py` (throwaway harness, not part of the submission).

## Static checks

| Check | Result |
|---|---|
| `node --check app.js` | PASS — syntax OK |
| External links / CDN / frameworks (`grep http` across index.html, styles.css, app.js) | PASS — zero external references; inline SVG favicon only (data URI) |
| Secrets / API keys in code | PASS — none; app is fully offline, localStorage only |

## End-to-end tests (Playwright, 22/22 PASS on final run)

| # | Test | Result | Evidence |
|---|---|---|---|
| 1 | Page loads, seed present | PASS | 24 products, 34–35 seed sales (7 days of history) |
| 2 | No console errors on load | PASS | `console=[] page=[]` (a favicon 404 found in run 1 was fixed with an inline SVG data-URI favicon; re-run clean) |
| 3 | Dashboard shows revenue > 0 | PASS | Rp 199.000–268.000 (varies: seed sales are randomised per fresh profile) |
| 4 | Add product via form | PASS | "TEST Teh Pucuk 350ml" saved, stock 10 |
| 5 | New product visible in table with margin | PASS | Row shows 60% margin (buy Rp 2.500 → sell Rp 4.000) |
| 6 | POS card disables at 0 available stock | PASS | Rokok Gudang Garam Filter 12 (stock 2) card disabled after 2 taps |
| 7 | Oversell blocked with clear message | PASS | `Cannot add "Rokok Gudang Garam Filter 12" — only 2 in stock.` |
| 8 | Cart qty capped at stock | PASS | cartCount stays 2 |
| 9 | Clear cart works | PASS | cartCount back to 0 |
| 10 | Cart total auto-computed | PASS | 2 × Indomie Goreng = Rp 7.000 |
| 11 | Stock decreases after Record Sale | PASS | Indomie Goreng 40 → 38 |
| 12 | Sale recorded in history | PASS | sales 34 → 35 |
| 13 | Dashboard revenue increases after sale | PASS | Rp 199.000 → Rp 206.000 (run 1); Rp 268.000 → Rp 275.000 (run 2) |
| 14 | New sale visible in Sales History | PASS | "Indomie Goreng … Rp 7.000" listed under Today |
| 15 | Delete sale restores stock | PASS | Indomie Goreng 38 → 40 |
| 16 | Sale removed from history | PASS | sales back to 34 |
| 17 | Inventory CSV export | PASS | 26 lines, header `Product,Category,…`, contains Indomie Goreng + test product |
| 18 | Sales CSV export | PASS | 61–75 lines, header `Sale ID,Date,…` |
| 19 | Alerts list low-stock + expiring | PASS | Minyak Goreng Filma 1L (low), Telur Ayam 1kg (expiring in 2 days), etc. |
| 20 | Data persists after reload | PASS | Test product + 34 sales still present after `page.reload()` |
| 21 | Reset demo data | PASS | Back to exactly 24 products, test product gone |
| 22 | No console errors during whole session | PASS | `console=[] page=[]` |

First run was 20/22: the 2 failures were the favicon 404 only (console error, not a
functional failure). Fixed by adding an inline SVG favicon; final run 22/22.

## Screenshots (all taken in headless Chromium, 1280×900 unless noted)

- `screenshots/dashboard.png` — stat cards, 7-day bar chart, top sellers, recent sales
- `screenshots/inventory.png` — product table with margins, low-stock / expiring badges
- `screenshots/pos.png` — product grid + cart panel
- `screenshots/reports.png` — per-product and per-day report tables
- `screenshots/alerts.png` — low-stock and expiring-soon lists
- `screenshots/dashboard-mobile.png` — dashboard at 390×844 (responsive check)

Screenshots were visually inspected: dashboard chart renders with correct IDR labels,
inventory table fits the viewport at 1280px (Edit/Delete stacked), POS grid and cart
are clean, mobile layout stacks correctly.

## Known issues / notes

- Seed sales are randomised each time a fresh browser profile loads demo data, so
  exact dashboard revenue varies between first loads — this is by design (realistic demo).
- The brand logo is an inline SVG (not emoji) so it renders identically on machines
  without an emoji font; tab icons still use emoji and fall back gracefully.
- `window.confirm()` is used for destructive actions (delete product/sale, reset,
  import backup, sell-below-cost warning) — standard browser dialogs, no dependency.
- Not tested: JSON import round-trip in the browser (export path tested via CSV;
  import code validates structure and asks for confirmation — same code path as the
  tested export, but the file-picker step itself was not driven). Low risk.
- The HTTP server used for testing (`python3 -m http.server 8137`) was stopped after
  verification; the app also opens directly via `file://` (double-click `index.html`).
