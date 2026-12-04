# Architecture

## Ringkasan

Aplikasi adalah SPA Vue 3 yang dapat berjalan penuh tanpa backend. Backend .NET
adalah track paralel untuk feedback/config dan fondasi auth fase 2.

```text
Browser
  ├─ Vue 3 SPA (Vite) ── localStorage (progress + settings)
  │    ├─ landing / lesson / changelog / feedback / mobile fallback
  │    ├─ domain murni: layout, normalize, typing, stats, lesson
  │    └─ virtual keyboard + Arabic prompt
  ├─ POST /api/v1/feedback ── ASP.NET Core (Docker, port 8080)
  │                              └─ EF Core 10 ── Neon Postgres 17
  └─ audio CDN (R2) — belum diaktifkan di scaffold
```

Prinsip: **frontend offline-first**. API down tidak boleh menghalangi lesson atau
menghilangkan progres lokal.

## Frontend

| Area    | Implementasi                                                                                              |
| ------- | --------------------------------------------------------------------------------------------------------- |
| Routing | Vue Router history mode; `/` & `/en`, `/lesson` & `/en/lesson`, dst. Locale diturunkan dari prefix `/en`. |
| State   | Pinia `progress` dan `settings`; persist eksplisit lewat `domain/storage.ts`.                             |
| i18n    | vue-i18n 11, pesan ID/EN, tidak ada copy hardcoded di template.                                           |
| Styling | Tailwind 4 + CSS variables; 4 tema (`naskh`, `andalus`, `desert`, `night`).                               |
| A11y    | Skip link, `aria-live`, fokus terlihat, `prefers-reduced-motion`, kontrol native.                         |

### Domain murni (`src/domain/`)

- **layout** — 37 key logis. Sumber mapping `code + Shift`; `event.key` Arab
  diprioritaskan agar layout OS Arab juga bekerja. `ar:لا` (tombol B) adalah macro
  yang menghasilkan dua key logis.
- **normalize** — target ketikan membuang harakat, tatweel, dan tanda baca
  opsional; varian alef, `ة`, `ى` dipertahankan. Ligature presentasi `ﻻ` → `ل`+`ا`.
- **typing** — state machine: benar maju, salah mengunci sampai Backspace, macro
  dihitung satu grup, timing per key dengan cap 10 detik.
- **stats** — akurasi, rata-rata waktu, mastery (`0.7*accuracy + 0.3*speedFactor`),
  weak/mastered, agregasi, CPM. Tidak ada pembagian dengan nol.
- **lesson** — pool hanya known + introduced + new + weak; maksimal 2 key baru;
  key yang sudah diperkenalkan tetapi belum mastered tetap mendapat drill;
  tanpa frasa duplikat; minimal 8 exercise; key baru ≥2 kemunculan; weak key ≥3;
  RNG dapat diinjeksi untuk test deterministik.
- **storage** — key `type-arabi.progress.v1`, `type-arabi.settings.v1`,
  `type-arabi.locale`; data corrupt/invalid jatuh ke state awal tanpa crash.

### Input pipeline

```text
keydown
  → abaikan Ctrl/Alt/Meta/Shift/CapsLock/Tab
  → Backspace: hapus grup terakhir / clear error
  → resolvePress(event.key, event.code, event.shiftKey)
       event.key Arab tunggal menang
       selain itu code + Shift → layout Arabic 101
  → TypingSession.press(logicalIds)
  → benar: catat stats + maju; salah: stats error + tetap
  → selesai: pindah exercise / ringkasan lesson
```

### Rendering Arab — status

Target PRD adalah **build-time HarfBuzz + SVG paths** agar pewarnaan per cluster
tidak merusak shaping dan ligature. Fondasi itu belum diimplementasikan
(lihat `docs/decisions/0001-rendering-and-scaffold-scope.md`). Saat ini prompt
dirender sebagai **satu text run native** (browser shaping) dengan progress bar
dan highlight keyboard. Per-character `<span>` sengaja tidak dipakai karena dapat
memutus shaping/ligature. Pipeline berikutnya:

```text
phrases.json + NotoNaskhArabic-Regular.ttf
  → normalize → key sequence
  → harfbuzzjs shape (RTL, Arab, ar)
  → glyph infos/positions + cluster map
  → fontkit SVG paths
  → public/arabic/{level}.json (hash, glyphs, phrases, clusters)
  → <svg><path fill=color(cluster) /></svg> + caret dari cluster x
```

## Backend

ASP.NET Core .NET 10 Minimal API, EF Core 10 + Npgsql.

| Method | Path                       | Catatan                                   |
| ------ | -------------------------- | ----------------------------------------- |
| GET    | `/health/live`             | liveness, tanpa DB                        |
| GET    | `/health/ready`            | `CanConnectAsync` ke Postgres → 200/503   |
| GET    | `/api/v1/config`           | feature flags + versi konten              |
| GET    | `/api/v1/content/manifest` | versi/hash konten (sederhana)             |
| POST   | `/api/v1/feedback`         | validasi, honeypot, rate limit 5/menit/IP |

- `IFeedbackStore` → `EfFeedbackStore`; test HTTP memakai boundary recording,
  integrasi EF diuji terhadap Postgres nyata bila `TEST_DATABASE_URL` tersedia.
- ProblemDetails untuk error; CORS dari config; OpenAPI hanya Development.
- Migrasi dijalankan di CI/deploy, **bukan** saat container start.
- `IUserContext` mengembalikan null; pengganti JWT/OIDC ada di fase 2.

### Data

`feedback` dan `app_config` sesuai PRD §15.8. Check constraint panjang pesan 3–2000
dan rating 1–5. `app_config.value` bertipe `jsonb`. Migrasi awal:
`api/TypeArabi.Api/Migrations/*_InitialCreate.cs`.

## Security & privacy

- MVP tanpa auth, tanpa PII di localStorage, analytics tanpa PII (default off).
- Feedback: validasi server, honeypot `website`, rate limit, tidak echo pesan.
- CORS allowlist; jangan `AllowAnyOrigin` di production.
- Secret hanya via environment/user-secrets; connection string Neon tidak pernah
  masuk repo.
- Konten/audio/font harus punya lisensi; jangan menyalin aset referensi.

## Performance targets

LCP landing < 2.5 s, TTI lesson < 3 s, JS initial < 250 KB gzip (saat ini ~74 KB
gzip untuk chunk utama), input latency < 50 ms, animasi CSS transform/opacity.
Asset SVG Arab nanti < 300 KB gzip per level dan immutable cache.
