# Naskah Video Demo WarungKu — 2–3 menit (target ±2:30)

Rekam layar app yang sudah jalan di `http://localhost:8000` (atau buka `index.html`
langsung). Resolusi 1280×720, kursor terlihat, narasi Bahasa Inggris (juri
internasional) — teks narasi di bawah bisa dibaca sambil merekam. Data demo:
klik "Load Demo Data" dulu bila layar masih kosong.

## Struktur per-detik

### 0:00–0:15 — Hook + masalah (Dashboard)
- Tampilkan Dashboard. Narasi: "Millions of small warungs — Indonesia's
  neighborhood shops — still track stock on paper. They lose money to
  expired goods and empty shelves they never noticed."
- Arahkan kursor ke kartu Low Stock (4) dan Expiring Soon (5).
- Narasi: "WarungKu fixes that. An offline-first inventory and cashier app
  that runs entirely in the browser — no account, no internet, no cost."

### 0:15–0:45 — Dashboard + grafik (Technical + Completeness)
- Tunjuk kartu Today's Revenue / Profit / Items Sold, lalu grafik 7 hari
  dan Top Sellers.
- Narasi: "The dashboard shows today's revenue, profit and margin, a
  seven-day sales chart, and best sellers — all computed live from real
  sales, not mock data."

### 0:45–1:15 — Inventory (tambah produk)
- Pindah ke tab Inventory. Klik "Add Product", isi: nama "Kopi Kapal Api
  Sachet", kategori Minuman, harga beli Rp 1.000, harga jual Rp 1.500,
  stok 24, min stock 6.
- Narasi: "Adding a product takes seconds. Buy price, sell price, stock,
  expiry date, and a low-stock threshold — the margin is shown instantly."
- Tunjuk badge Low stock / Expiring soon di daftar; gunakan kolom Search
  ("mie") untuk menunjukkan filter bekerja.

### 1:15–1:50 — Kasir / POS (alur utama, paling penting)
- Pindah ke tab Cashier (POS). Klik 2× Indomie Goreng, 1× Teh Botol,
  1× Gula Pasir. Tunjuk total + estimasi laba di keranjang.
- Narasi: "Selling is one click per item. The total and expected profit
  update live — and the app blocks overselling: you can't sell more than
  what's in stock."
- Klik "Record Sale". Pindah ke Dashboard: tunjuk angka Today's Revenue
  dan Items Sold sudah naik, dan stok Indomie berkurang.
- Narasi: "One click records the sale, updates the stock, and the
  dashboard — instantly."

### 1:50–2:15 — Laporan + ekspor
- Pindah ke tab Reports. Tunjuk ringkasan per produk dan per hari.
- Klik "Export Inventory CSV" (file terunduh — tunjuk di folder download
  sekilas bila sempat).
- Narasi: "Reports break down revenue and profit per product and per day,
  and everything exports to CSV — or a full JSON backup the owner can
  restore on any device."

### 2:15–2:30 — Penutup + what's next
- Kembali ke Dashboard. Narasi: "WarungKu is free, offline-first, and
  ready for the millions of warungs that keep Indonesia's neighborhoods
  fed. Next: a phone-friendly PWA install, barcode scanning, and a
  supplier order suggestion based on sales history."
- Tampilkan layar akhir: logo WarungKu + teks "WarungKu — Inventory &
  Cashier for small warungs. Built with HTML, CSS and vanilla JavaScript."

## Instruksi rekam
1. `cd ~/workspace/hackathons/arbiter-hacks-v1 && python3 -m http.server 8000`
2. Buka `http://localhost:8000` di Chrome 1280×720, zoom 100%.
3. Sebelum merekam: klik "Load Demo Data" di tab Data & Backup (bila kosong).
4. Rekam dengan OBS / perekam layar apa pun; bila salah ucap, ulangi segmen
   itu saja lalu potong — tidak perlu sekali jalan.
5. Upload hasil ke YouTube (Unlisted) atau Vimeo; link-nya yang dipakai
   saat submit di Devpost.
6. Durasi final: 2:00–3:00 menit (maksimal 3:00 — lebih dari itu tidak
   dinilai / tidak eligible).
