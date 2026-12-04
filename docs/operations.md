# Operations

## Prasyarat

- Node 22 LTS + Corepack (`corepack pnpm --version` → 12.26.x)
- .NET SDK 10
- Docker (opsional; **tidak terpasang di mesin scaffold**)
- Akun Neon + host container untuk production

## Local development

```bash
corepack pnpm install
corepack pnpm dev
```

API:

```bash
cp .env.example .env.local      # isi VITE_API_BASE_URL bila perlu
dotnet run --project api/TypeArabi.Api
```

API default `http://localhost:8080`. Bila tidak ada Postgres, `/health/live` tetap
hijau dan `/health/ready` merah; endpoint feedback akan gagal saat menyimpan.
Frontend tetap bisa dipakai.

## Environment variables

Frontend (`.env.local`):

| Variable                               | Fungsi                                     |
| -------------------------------------- | ------------------------------------------ |
| `VITE_API_BASE_URL`                    | Base URL API, mis. `http://localhost:8080` |
| `VITE_ANALYTICS`                       | `1` untuk mengaktifkan boundary analytics  |
| `VITE_POSTHOG_KEY` / `VITE_SENTRY_DSN` | placeholder integrasi                      |

Backend (environment/user-secrets, **jangan commit**):

| Variable                    | Contoh                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `ConnectionStrings__Neon`   | `Host=...-pooler...neon.tech;Database=neondb;Username=...;Password=...;SSL Mode=Require;Maximum Pool Size=20;Timeout=15;Command Timeout=30` |
| `Cors__AllowedOrigins__0`   | `https://typearabi.com`                                                                                                                     |
| `Features__FeedbackEnabled` | `true`                                                                                                                                      |
| `Content__Version`          | `2026.12.0`                                                                                                                                 |
| `ASPNETCORE_ENVIRONMENT`    | `Production`                                                                                                                                |

Gunakan **pooled** connection untuk runtime API dan **direct** connection untuk
migrasi.

## Database

```bash
# Buat migrasi setelah mengubah model
dotnet ef migrations add <Name> \
  --project api/TypeArabi.Api --startup-project api/TypeArabi.Api \
  --output-dir Migrations

# Terapkan migrasi (CI/deploy job, bukan startup container)
dotnet ef database update \
  --project api/TypeArabi.Api --startup-project api/TypeArabi.Api
```

Lokal dengan Docker Compose:

```bash
docker compose up -d db
# lalu jalankan API dengan ConnectionStrings__Neon=Host=localhost;...
# atau langsung: docker compose up --build
```

`docker-compose.yml` memakai `postgres:17` dan healthcheck `pg_isready`. Untuk Neon,
hapus service `db` dan isi `NEON_CONNECTION_STRING`.

Backup/PITR mengikuti paket Neon. Jangan menjalankan migrasi destruktif tanpa
backup dan persetujuan.

## Docker (API)

```bash
docker build -t typearabi-api:local ./api
docker run --rm -p 8080:8080 \
  -e ConnectionStrings__Neon="Host=...;Database=...;Username=...;Password=...;SSL Mode=Require" \
  -e Cors__AllowedOrigins__0="http://localhost:5173" \
  typearabi-api:local
```

Dockerfile multi-stage, runtime non-root (`USER $APP_UID`), port 8080, health probe
`/health/live`. Target image < 300 MB.

**Status:** Docker tidak tersedia di mesin scaffold, sehingga build image belum
diverifikasi lokal. CI job `api-docker` membangun image di GitHub Actions. Catat
hasilnya di PR sebelum merge.

## Deploy

- Frontend: Vercel Git integration. Preview per PR, production dari `main`.
  `vercel.json` berisi SPA rewrite; pastikan asset tidak tertimpa.
- API: container di Azure Container Apps / Cloud Run / Render. Vercel **tidak**
  menjalankan container .NET.
- Audio: Cloudflare R2 (belum aktif).
- Analytics: PostHog EU/Umami (belum aktif).
- CORS production hanya origin resmi + preview terdaftar.

## Health & observability

- `/health/live` — container hidup.
- `/health/ready` — DB reachable; 503 jika tidak.
- Serilog JSON console; request logging aktif.
- Rate limit feedback memakai `RemoteIpAddress`. Di belakang reverse proxy/container
  host, aktifkan `ForwardedHeaders` dan set known proxies/networks agar semua
  pengguna tidak berbagi satu limit IP proxy.
- Belum ada Sentry/OpenTelemetry; tambahkan sebelum beta.

## Branch protection (konvensi)

Aktifkan di GitHub setelah remote dibuat:

1. Protect `main`: require PR, require status checks (`web`, `api`), no direct push.
2. Require branch up to date; allow squash/rebase merge.
3. Auto-delete head branches setelah merge.
4. Agen **tidak** merge/deploy; berhenti di PR.

## Runbook singkat

| Gejala                    | Cek                                                                 |
| ------------------------- | ------------------------------------------------------------------- |
| Lesson tidak bisa diketik | Fokus window, layout keyboard, `event.code`; test `layout`/`typing` |
| Progres hilang            | localStorage diblokir/quota; `loadProgress` harus fallback          |
| Audio tidak bunyi         | File `public/audio/...` belum ada; tombol disabled + pesan          |
| Feedback 429              | Rate limit 5/menit/IP; sesuai desain                                |
| Feedback 503              | `/health/ready`; connection string/CORS                             |
| Container restart         | Log Serilog; migrasi tidak boleh jalan saat start                   |
| Konten invalid            | `corepack pnpm validate:content`; perbaiki JSON, bukan validator    |
