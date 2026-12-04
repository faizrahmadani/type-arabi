# Type.عربي (Type Arabi)

Typing tutor Bahasa Arab untuk pembelajar non-native. Pengguna memetakan keyboard
QWERTY fisik ke layout **Arabic (101)** lewat keyboard virtual, lalu berlatih kata
dan frasa MSA A1–A2. Progres disimpan lokal; backend tipis disiapkan sebagai track
paralel dan tidak memblokir latihan.

Repositori ini adalah **fondasi proyek** (Sprint 0–1): scaffold Vue 3 + Vite,
domain typing/lesson engine yang teruji, layout Arabic 101, seed konten, API
ASP.NET Core + Docker, dan dokumentasi kontrak kerja agen. Lihat
[`docs/specs/2026-12-04-mvp-foundation.md`](docs/specs/2026-12-04-mvp-foundation.md)
untuk status per fitur PRD.

## Stack

| Layer           | Versi                                                                      |
| --------------- | -------------------------------------------------------------------------- |
| Frontend        | Vue 3.5, Vite 8, TypeScript 5.9, Pinia 4, Vue Router 4, vue-i18n 11        |
| Styling         | Tailwind CSS 4 + CSS variables                                             |
| Test web        | Vitest 5 + Vue Test Utils + jsdom                                          |
| Package manager | pnpm 12.26 (via Corepack), Node 22                                         |
| Backend         | ASP.NET Core Minimal API, .NET 10, EF Core 10 + Npgsql                     |
| Database        | Neon Postgres 17 (lokal: `postgres:17` di Docker Compose)                  |
| Deploy target   | Frontend Vercel; API container (Azure Container Apps / Cloud Run / Render) |

## Quickstart

Prasyarat: Node 22+, .NET SDK 10 (`global.json` memakai 10.0.100 dengan
`rollForward: latestFeature`), Corepack. Docker opsional (tidak terpasang di mesin
scaffold ini).

```bash
corepack pnpm install
corepack pnpm dev                 # http://localhost:5173
```

API (terminal kedua):

```bash
dotnet run --project api/TypeArabi.Api
# http://localhost:8080/health/live
```

Frontend tetap berjalan tanpa API. Isi `.env.local` dari `.env.example` bila ingin
menghubungkan form feedback ke API.

## Perintah

| Perintah                                                                       | Fungsi                        |
| ------------------------------------------------------------------------------ | ----------------------------- |
| `corepack pnpm dev`                                                            | Vite dev server               |
| `corepack pnpm build`                                                          | Typecheck + build produksi    |
| `corepack pnpm typecheck`                                                      | `vue-tsc --noEmit`            |
| `corepack pnpm lint`                                                           | ESLint                        |
| `corepack pnpm format` / `format:check`                                        | Prettier                      |
| `corepack pnpm test`                                                           | Semua unit/component test web |
| `corepack pnpm vitest run src/domain/__tests__/lesson.test.ts`                 | Test scoped satu file         |
| `corepack pnpm validate:content`                                               | Validasi konten Arab          |
| `dotnet build api/TypeArabi.slnx -c Release`                                   | Build API + test project      |
| `dotnet test api/TypeArabi.slnx -c Release`                                    | Semua test API                |
| `dotnet test api/TypeArabi.slnx --filter FullyQualifiedName~FeedbackValidator` | Test scoped API               |

## Struktur

```text
src/
  domain/          # logika murni: layout, normalisasi, typing, stats, lesson, storage
  content/         # layout ar-101 + seed frasa + kategori
  components/      # keyboard virtual, prompt Arab, settings
  views/           # landing, lesson, changelog, feedback, mobile fallback
  stores/          # Pinia: progress + settings
  i18n/            # ID/EN
  test/            # setup Vitest
scripts/           # validator konten
api/
  TypeArabi.Api/   # Minimal API, EF Core, migrasi
  TypeArabi.Api.Tests/
docs/              # arsitektur, operasi, konten, spec, ADR
```

## Status penting

- **Sudah jalan:** landing ID/EN, lesson engine adaptif, input capture US/Arabic 101,
  keyboard virtual + highlight Shift, statistik per huruf, localStorage, 4 tema,
  mobile fallback, feedback API, health/config/feedback endpoints, migrasi DB.
- **Belum:** build-time HarfBuzz SVG shaping (visual per-huruf memakai teks native
  dulu), 150 frasa + audio (seed 60 frasa), auth/sync, analytics sink, Docker
  build verification di mesin ini.
- Rincian dan alasan ada di `docs/specs` dan `docs/decisions`.

## Konten & lisensi

Seed frasa ditulis untuk proyek ini; tidak menyalin aset type.sam.today. Font Arab
target: Noto Naskh Arabic (OFL). Audio belum disertakan; pipeline TTS dan lisensi
wajib diselesaikan sebelum rilis. Jangan commit connection string Neon.
