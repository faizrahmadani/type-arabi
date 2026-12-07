# 2026-12-04 — MVP foundation user journey

Status: **scaffold / Sprint 0–1**. Dokumen ini menjadi sumber kebenaran untuk apa
yang benar-benar berjalan setelah setup, dan apa yang masih gap terhadap PRD.

## Journey yang berjalan

### 1. Landing (`/`, `/en`)

- Hero dengan prompt `مَرْحَبًا`, keyboard virtual mini, CTA, 3 kartu fitur, FAQ.
- Bahasa ID default; tombol EN mengganti locale + route `/en`.
- Tema dapat diganti dari panel settings di header; tersimpan di localStorage.
- Mobile < 1024px: navigasi tetap, lesson menampilkan fallback informatif.

### 2. Lesson (`/lesson`, `/en/lesson`)

- Lesson dibuat dari progres lokal. Pemula mendapat 2 key baru (ا ل), drill key +
  form, lalu frasa yang dapat dibentuk.
- Prompt besar RTL (`dir="rtl"`, `lang="ar"`), transliterasi, terjemahan.
- Keyboard virtual Arabic 101: label Arab, label Latin, highlight tombol berikutnya,
  highlight Shift untuk `أ إ آ`, tombol belum dipelajari diredupkan.
- Input fisik US dan layout Arab OS bekerja; `B` menghasilkan `لا` (dua key logis);
  Backspace membersihkan error; Space maju kata.
- Statistik per key diperbarui langsung; sidebar menampilkan huruf/frasa/lesson/
  akurasi; ringkasan lesson menampilkan akurasi + CPM + key baru.
- Selesai lesson menaikkan `lessonCount`; progres bertahan setelah reload.

### 3. Settings

- 4 tema (Naskh, Andalus, Desert, Night), toggle keyboard, huruf Latin, harakat,
  audio, bahasa, reset progres dengan konfirmasi.
- Tema memakai CSS variables; kontras teks utama dijaga.

### 4. Feedback (`/feedback`, `/en/feedback`)

- Form pesan/email/rating + honeypot. Bila `VITE_API_BASE_URL` diisi, POST ke
  `/api/v1/feedback`; bila tidak, tampil jalur email.
- API memvalidasi, rate limit, dan menyimpan ke Postgres; error ditampilkan ramah.

### 5. Changelog (`/changelog`, `/en/changelog`)

- Halaman statis entri fondasi.

## Status per FR

| FR                       | Status     | Catatan                                                             |
| ------------------------ | ---------- | ------------------------------------------------------------------- |
| FR-01 Landing            | Sebagian   | Hero/FAQ/CTA ada; OG image, hreflang, prerender belum               |
| FR-02 i18n               | Sebagian   | ID/EN + route; string UI via vue-i18n; SEO per locale belum         |
| FR-03 Keyboard virtual   | Sebagian   | 34 tombol + space, Shift, home marker; klik-to-type belum           |
| FR-04 Input capture      | Ya         | `event.key` Arab menang; code+Shift fallback; Space/Backspace       |
| FR-05 Lesson engine      | Ya (inti)  | Pool, new keys, weak drill, no duplicate, min 8; cooldown default 0 |
| FR-06 Exercise types     | Ya         | key/form/word/phrase/revision                                       |
| FR-07 Validasi           | Ya         | Normalisasi, lam-alef, timing cap, Backspace; unit-tested           |
| FR-08 Rendering Arab     | **Gap**    | Native text run dulu; SVG shaping belum (ADR 0001)                  |
| FR-09 Audio              | Kerangka   | Pemutar + fallback ada; file audio belum                            |
| FR-10 Statistik          | Ya         | Per key, akurasi, CPM, reset, tanpa NaN                             |
| FR-11 Settings/tema      | Ya         | 4 tema, persist, reset                                              |
| FR-12 Persistence        | Ya         | Schema v1, corrupt fallback, tanpa PII                              |
| FR-13 Akun/sync          | Belum (P1) | Sesuai scope                                                        |
| FR-14 Feedback/changelog | Sebagian   | Form + API + changelog; anti-spam dasar                             |
| FR-15 Analytics          | Kerangka   | Boundary typed, default off, belum ada sink                         |
| FR-16 Mobile fallback    | Ya         | < 1024px / pointer coarse                                           |
| FR-17 Content pipeline   | Sebagian   | Validator struktural; 60/150 frasa; audio belum                     |
| FR-18 Accessibility      | Sebagian   | Fokus, aria-live, reduced motion; audit axe/NVDA belum              |
| FR-19 Backend/Docker     | Sebagian   | Endpoint + migration + Dockerfile; image belum diverifikasi lokal   |

## Acceptance scaffold

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (82 test), `pnpm validate:content` hijau.
- `dotnet build` dan `dotnet test` (25 test) hijau.
- `pnpm build` menghasilkan bundle utama ~74 KB gzip (< 250 KB).
- Tidak ada exercise yang memakai huruf di luar known/new/weak pool (test).
- Reload mempertahankan progres; data corrupt tidak crash.
- API down tidak menghalangi lesson.

## Deviasi yang disengaja

1. **Rendering**: native text run + progress bar, bukan pewarnaan per cluster.
2. **Konten**: 60 frasa seed, bukan 150; stage 1–4 < 20 playable.
3. **Audio**: belum ada aset; tombol menampilkan status.
4. **`lessonCount`**: dinaikkan sekali per lesson, bukan per frasa (PRD §11.4
   tampak salah tulis; FR-10 memakai jumlah lesson).
5. **Analytics**: boundary saja; sink belum dipilih.
6. **Prerender/SSG**: belum memakai vite-ssg; landing masih SPA.
7. **`keys[]`**: diturunkan, tidak disimpan di JSON.
8. **Weak drill**: diusahakan 3 kemunculan per key lemah, tetapi dibatasi maksimal
   14 exercise; jika key lemah sangat banyak, prioritas diberikan sesuai urutan
   `KEY_ORDER`. **Update 2026-12-07:** key lemah tidak lagi mengunci huruf baru
   dan drill regular dibatasi tiga key yang bergilir — lihat
   `docs/specs/2026-12-07-progression-unlock.md`.
9. **Cooldown frasa**: default 0 di scaffold agar konten seed yang kecil tetap
   cukup; produksi sebaiknya memakai cooldown (mis. 12 jam).
10. **Storage migration**: schema v1 menolak versi lain dan fallback ke state awal;
    migrasi bertahap belum ada karena belum ada versi lama.

## Red-team findings (2026-12-04)

- Deadlock progres: key yang sudah diperkenalkan tetapi belum mastered (mis. `ب`
  dengan `seen=2`) kini masuk `practiceKeys` dan mendapat drill sampai `seen>=3`;
  gate mastery mengabaikan macro `لا` yang hanya tercatat lewat tombol B.
- Storage diblokir/quota: `loadLocale`/`saveLocale` tidak lagi melempar; locale/tema
  diterapkan sebelum persist.
- Feedback: NUL character ditolak 400 sebelum mencapai Postgres.
- Form prompt: tatweel dipertahankan saat harakat disembunyikan.
- Double submit feedback dan key auto-repeat dicegah.
- Integration test menjalankan `MigrateAsync`, bukan `EnsureCreated`, sehingga
  migrasi benar-benar dieksekusi di CI.
- Regression tests ditambahkan untuk deadlock progres, storage blocked, NUL, dan
  tatweel.

## Slice berikutnya (urutan yang disarankan)

1. Sprint 0 gate: build-time HarfBuzz SVG untuk 10 frasa uji + komponen
   `ArabicPrompt` berbasis SVG + visual regression.
2. Audio 60 frasa + preload/fallback, lalu perluas konten ke 150.
3. Prerender landing/SEO (vite-ssg/@unhead) + hreflang/OG.
4. Playwright E2E + aksesibilitas (axe) + visual regression 4 tema.
5. Analytics sink + opt-out; Sentry.
6. Fase 2: auth/OIDC, `GET/PUT /progress`, merge stats.
