# ADR 0001 — Native rendering first, SVG shaping next

Tanggal: 2026-12-04
Status: Diterima untuk scaffold

## Konteks

PRD §10.6 menetapkan **build-time HarfBuzz + SVG paths** sebagai solusi utama agar
teks Arab tetap tersambung sambil pewarnaan progres per cluster tidak merusak
shaping/ligature. Itu juga gate Sprint 0. Scaffold ini harus bisa dijalankan,
diuji, dan direview sekarang; pipeline HarfBuzz membutuhkan font OFL, `harfbuzzjs`,
`fontkit`, perhitungan cluster, line wrapping, dan visual regression yang belum ada.

Alternatif yang dipertimbangkan:

1. Render per karakter dalam `<span>` berwarna. **Ditolak**: memutus text run dan
   berisiko merusak contextual shaping/ligature (khususnya lam-alef).
2. Clip-layer dua salinan teks. **Ditunda**: shaping benar, tetapi boundary kasar
   dan belum perlu untuk scaffold.
3. Satu text run native + progress bar + highlight keyboard. **Dipilih**.
4. Langsung implement pipeline SVG penuh. **Ditunda** sampai gate Sprint 0 dan
   font/asset tersedia.

## Keputusan

Untuk fondasi ini, prompt Arab dirender sebagai **satu text run native** dengan
`dir="rtl"` dan `lang="ar"`. Progres ditunjukkan lewat progress bar dan sorotan
keyboard; belum ada pewarnaan per huruf. Komponen `ArabicPrompt.vue` menjadi
boundary yang nanti diganti implementasi SVG tanpa mengubah domain/lesson engine.

## Konsekuensi

Positif:

- Shaping benar di semua browser tanpa memuat WASM/font.
- Domain, lesson engine, input, dan statistik bisa diuji dan dipakai sekarang.
- Tidak ada risiko regresi visual dari pewarnaan per karakter.

Negatif / utang:

- FR-08 belum terpenuhi; acceptance screenshot per cluster belum bisa dijalankan.
- UX belum menunjukkan huruf mana yang sudah diketik secara visual.
- Perlu ADR lanjutan + gate Sprint 0 sebelum beta.

## Rencana keluar

1. Unduh Noto Naskh Arabic (OFL), catat lisensi.
2. Prototipe `scripts/build-arabic-assets.ts` untuk 10 frasa uji (`مَرْحَبًا`,
   `لَا`, `بَاب`, `مَدْرَسَة`, `قُرْآن`, `إِنْسَان`) termasuk harakat.
3. Hasilkan `public/arabic/a1.json` dengan glyph path, posisi, cluster map, hash.
4. Ganti isi `ArabicPrompt.vue` dengan `<svg>` + caret; pertahankan props.
5. Tambah visual regression Playwright untuk 4 tema, zoom 100/150/200%.
6. Hapus catatan gap dari spec dan AGENTS.md.
