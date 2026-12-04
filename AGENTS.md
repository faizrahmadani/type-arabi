# AGENTS.md — kontrak kerja agen

Dokumen ini mengisi placeholder playbook `AI_Agent_Playbook_Portable_Instructions`
untuk repositori ini. Aturan Part I playbook bersifat mengikat; nilai konkretnya
ada di bawah.

## 1. Delivery boundary

- `main` adalah default branch yang dilindungi **secara konvensi**.
- Semua perubahan lewat branch pendek dari `main`, lalu Pull Request.
- **Berhenti di PR.** Jangan merge, deploy, redeploy, close, atau lanjut ke
  cleanup lain tanpa permintaan eksplisit pengguna.
- Repositori ini belum memiliki remote. Jika remote belum ada, buat branch +
  commit, laporkan compare URL yang diperlukan, dan berhenti. Jangan mengarang
  URL PR.
- Jangan memakai worktree. Satu working tree, branch pendek.

```bash
git checkout -b feat/<short-slug> main
# ... TDD, red-team, scoped tests, commit ...
git push -u origin feat/<short-slug>
# buat PR, verifikasi nomor/URL + head SHA, lalu STOP
```

Jika branch tertinggal: fetch, rebase, selesaikan konflik secara sadar, jalankan
ulang scoped test, `git diff --check`, push dengan `--force-with-lease`.

## 2. Urutan kerja wajib untuk kode baru

1. Tulis test yang gagal lebih dulu (belum dijalankan).
2. Tulis production code.
3. Jalankan **red-team subagent general-purpose** (bukan explore/read-only).
4. Gabungkan temuan/fix/test red-team. Perbaiki bug nyata; jangan melemahkan assertion.
5. Jalankan scoped test **sekali** setelah red-team selesai.
6. Commit atomik + update dokumen jika user journey berubah.
7. Push, buat PR, verifikasi, stop.

Pengecualian scaffold awal: commit fondasi pertama dibuat setelah test domain/API
hijau dan red-team dijalankan; ini satu-satunya bootstrap commit.

## 3. Perintah build & test

| Kebutuhan                      | Perintah                                                                  |
| ------------------------------ | ------------------------------------------------------------------------- |
| Install                        | `corepack pnpm install --frozen-lockfile`                                 |
| Web typecheck                  | `corepack pnpm typecheck`                                                 |
| Web lint/format                | `corepack pnpm lint` · `corepack pnpm format:check`                       |
| Web test (scoped)              | `corepack pnpm vitest run src/domain/__tests__/<file>.test.ts`            |
| Web test (full, reference)     | `corepack pnpm test`                                                      |
| Content validation             | `corepack pnpm validate:content`                                          |
| Web build                      | `corepack pnpm build`                                                     |
| API scoped test                | `dotnet test api/TypeArabi.slnx --filter FullyQualifiedName~<Class>`      |
| API full test                  | `dotnet test api/TypeArabi.slnx -c Release`                               |
| API integration test           | set `TEST_DATABASE_URL`, lalu `dotnet test --filter Category=Integration` |
| Docker (CI / mesin ber-Docker) | `docker build -t typearabi-api:local ./api`                               |

Full suite bukan default per PR. Test E2E Playwright belum ada; tambahkan spec
scoped saat halaman lesson punya alur visual stabil.

## 4. Architecture map

- `src/domain/` — logika murni tanpa Vue. Ini sumber kebenaran matching, stats,
  lesson planning, layout, dan persistence schema. Perubahan di sini wajib test.
- `src/domain/layout.ts` — mapping Arabic 101; `ar:لا` adalah macro fisik B yang
  menghasilkan dua key logis (`ل` + `ا`). Jangan mengubah mapping tanpa validasi
  manual terhadap Windows Arabic 101.
- `src/domain/normalize.ts` — buang harakat/tatweel/punctuation opsional, pertahankan
  varian alef/ة/ى. Jangan menormalkan `ة→ه` atau `ى→ي`.
- `src/domain/lesson.ts` — plan adaptif; tidak boleh memakai huruf di luar pool,
  maksimal 2 key baru, tanpa frasa duplikat dalam satu lesson.
- `src/domain/typing.ts` — state machine murni; error mengunci sampai Backspace.
- `src/stores/` — Pinia; persist lewat `src/domain/storage.ts` (schema versioned).
- `src/content/` — layout + seed frasa; `keys` selalu **diturunkan** dari
  `arabicPlain`, jangan diedit tangan.
- `api/TypeArabi.Api/Endpoints/` — health, config, feedback. Feedback divalidasi,
  kena rate limit 5/menit/IP, honeypot, simpan ke Postgres.
- `api/TypeArabi.Api/Data/` + `Migrations/` — EF Core; migrasi dijalankan di CI,
  bukan saat startup container.

## 5. Konvensi

- TypeScript strict; tidak ada `any` (`@typescript-eslint/no-explicit-any`).
- Pure function dulu; jangan menaruh aturan bisnis di komponen.
- Semua copy UI lewat `vue-i18n` (`id` default, `en` lengkap). Tidak ada string
  hardcoded di template.
- Jangan mengirim HarfBuzz/font Arab ke client untuk MVP; target arsitektur adalah
  asset SVG hasil build-time. Sampai pipeline itu ada, prompt memakai teks native
  satu warna + progress bar (lihat ADR 0001).
- Kontras WCAG AA; hormati `prefers-reduced-motion`; kontrol bisa diakses keyboard.
- Nama file test mengikuti `*.test.ts` di `__tests__/`.
- Commit atomik: `feat(scope): ...`, `fix(scope): ...`, `test(scope): ...`,
  `docs(scope): ...`, `chore(scope): ...`.
- Stage path eksplisit. **Dilarang** `git add -A`, `git stash`, atau revert file
  yang bukan milikmu.

## 6. Documentation rule

Perubahan yang mengubah apa yang dilihat/diklik/dialami pengguna wajib update:

- `docs/specs/YYYY-MM-DD-<topic>.md` — status, flow, layar, acceptance.
- `docs/architecture.md` / `docs/operations.md` bila arsitektur/operasi berubah.
- `README.md` bila quickstart/perintah berubah.

Docs masuk commit yang sama dengan kode. PR tanpa docs untuk user-journey change
dianggap belum selesai.

## 7. Definition of Done

- [ ] Test baru ditulis lebih dulu dan lulus; rasio test:production minimal 1:1
      untuk file yang disentuh.
- [ ] Red-team selesai; temuan nyata diperbaiki atau dicatat eksplisit.
- [ ] Scoped test dijalankan sekali setelah red-team; hasil dicatat di PR.
- [ ] `pnpm lint`, `pnpm typecheck`, `dotnet build` bersih.
- [ ] `pnpm validate:content` tanpa error.
- [ ] Docs/spec diperbarui bila user journey berubah.
- [ ] Tidak ada secret/PII; `.env.example` hanya placeholder.
- [ ] PR berisi: (1) perubahan 1–2 kalimat, (2) AS IS → TO BE, (3) gate report.

## 8. Batas eksplisit

- Jangan menyalin nama, logo, copy, screenshot, daftar frasa, audio, atau desain
  type.sam.today.
- Jangan menambah auth, sync progres, atau mobile tap-to-type di MVP tanpa
  keputusan produk.
- Jangan menyimpan PII di localStorage atau analytics.
- Jangan menjalankan migrasi destruktif tanpa backup dan persetujuan.
- Jangan mengubah lockfile tanpa perlu; CI memakai `--frozen-lockfile`.

## 9. Known gaps / flaky tests

| Gap                                      | Dampak                                               | Status                                      |
| ---------------------------------------- | ---------------------------------------------------- | ------------------------------------------- |
| Build-time HarfBuzz SVG shaping          | Pewarnaan per huruf/cluster belum presisi            | ADR 0001; prompt native dulu                |
| Audio 60 frasa                           | Tombol audio gagal → disabled + pesan ramah          | Aset belum dibuat                           |
| 150 frasa                                | Seed 60; stage 1–4 belum mencapai target 20 playable | Content milestone                           |
| Docker tidak terpasang di mesin scaffold | Image belum diverifikasi lokal                       | CI job `api-docker`                         |
| `TEST_DATABASE_URL` tidak diset lokal    | Integration test Postgres return awal                | Dijalankan di CI dengan service Postgres    |
| Analytics sink                           | Event hanya no-op/log                                | Set `VITE_ANALYTICS=1` + sink sebelum rilis |
| Rate limit di belakang reverse proxy     | `RemoteIpAddress` bisa berisi IP proxy               | Konfigurasi `ForwardedHeaders` di host      |
| E2E/visual regression                    | Belum ada Playwright spec                            | Tambah setelah SVG pipeline                 |

Test yang lambat: integration Postgres (butuh container), bukan flaky. Jangan
menghapus test; dokumentasikan alasan skip.

## 10. Red-team brief

Saat meminta subagent red-team, sertakan diff/branch dan path produksi. Perintah
hunt berurutan:

1. Concurrency/race: double keydown, macro B, late timeout, double-click submit.
2. State machine: error → Backspace → retry, lesson selesai, reset mid-session,
   ganti locale/tema saat latihan.
3. Security: path traversal (audio), input validation feedback, rate limit,
   honeypot, CORS, XSS di pesan.
4. Error paths: API down, localStorage corrupt/quota, audio 404, empty content.
5. Durability: reload mid-lesson, schema version, migration.

Output wajib: apa yang diserang, apa yang bertahan, dan untuk kelemahan nyata —
test reproduksi atau fix + test. Red-team tidak perlu menjalankan test.
