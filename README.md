# WarungKu — Inventory & Cashier for Small Indonesian Shops

**WarungKu** is an offline-first inventory and cashier (POS) web app for owners of small
Indonesian shops (*warung*). It runs entirely in the browser: all data is stored in
`localStorage`, there is no backend, no account, no API key, and no internet connection
needed after the first load.

Built for **Arbiter Hacks V1** (Devpost, General Track) with plain HTML, CSS and JavaScript —
no frameworks, no build step, no external dependencies or CDN links, so it works offline
and can never break because a CDN went down.

![Dashboard](screenshots/dashboard.png)

## Features

- **📊 Dashboard** — today's revenue, profit, items sold, low-stock count and expiring-soon
  count; a 7-day sales bar chart drawn on a plain `<canvas>` (no chart library); top sellers;
  recent sales.
- **📦 Inventory** — add / edit / delete products (name, category, buy price, sell price,
  stock, unit, optional expiry date, minimum stock level). Search + filter by category.
  "Low stock" and "Expiring soon (≤ 7 days)" badges. Margin % shown per product.
- **🧾 Cashier (POS)** — tap a product to add it to the cart, change quantities, automatic
  totals and estimated profit. **Record Sale** deducts stock and records revenue + profit.
  Selling more than the available stock is blocked with a clear message. **Clear Cart**
  empties the cart.
- **🧾 Sales History** — every sale with date/time, items, total and profit. Filter by
  today / last 7 days / last 30 days / all. Deleting a sale **restores the sold items to
  stock** (documented behaviour — a deleted sale is treated as if it never happened).
- **📈 Reports** — per-product summary (units sold, revenue, profit, current stock) and a
  per-day summary for the last 14 days.
- **⬇ Export CSV** — one click each for the inventory and for sales (sales export is one
  row per sold item, so it opens cleanly in a spreadsheet).
- **💾 Backup (JSON)** — export all products + sales as a single JSON file, and import a
  backup file to restore. The import is validated and asks for confirmation first.
- **🔔 Alerts** — a live panel of low-stock products and products expiring within 7 days
  (or already expired), with a badge counter in the top bar.
- **🌱 Demo data** — "Load Demo Data" / "Reset Demo Data" / "Clear All Data". The demo
  catalog is 24 realistic warung products (kopi sachet, mie instan, gula, minyak goreng,
  rokok, …) with realistic IDR buy/sell prices, plus a week of sample sales. Expiry dates
  in the seed are generated relative to the day the demo is loaded, so the
  "expiring soon" state always works.

## How to run

No installation, no build step.

**Option A — just open the file:**

```
open index.html        # or double-click it in your file manager
```

**Option B — local web server (recommended):**

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Works on desktop and mobile browsers. All data stays in your browser's `localStorage`
under the key `warungku_v1`.

## Screenshots

| Dashboard | Inventory | Cashier |
|---|---|---|
| ![Dashboard](screenshots/dashboard.png) | ![Inventory](screenshots/inventory.png) | ![Cashier](screenshots/pos.png) |

## Tech

- `index.html` — structure (7 views: Dashboard, Inventory, Cashier, Sales History, Reports, Alerts, Data & Backup)
- `styles.css` — all styling, responsive (desktop + mobile), no frameworks
- `app.js` — all logic: state, localStorage persistence, POS, reports, CSV/JSON export-import, canvas chart

## Notes & decisions

- **Deleting a sale restores stock.** The sale is treated as void, so its items go back
  into inventory. Deleting a *product* does not touch past sales — they keep the product
  name in their records.
- **Sell price below buy price** is allowed but asks for confirmation first (negative margin).
- **Currency** is Indonesian Rupiah, formatted as `Rp 12.500` (Indonesian thousands separator).
- **Seed sales are history only** — they populate the dashboard chart and reports but do
  not change current stock levels.

## License

MIT — free to use and modify.
