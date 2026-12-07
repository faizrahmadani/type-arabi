# 2026-12-07 — Progresi lesson tidak terjebak di huruf awal

Status: **dikerjakan di branch `fix/lesson-progression`**, menunggu PR.

## AS IS

- `planLesson` hanya membuka dua huruf baru bila **tidak ada** key yang lemah
  dan semua key yang sudah dikenalkan sudah _mastered_.
- `isWeak` memakai rata-rata waktu kumulatif `> 2000 ms`. Pemula yang mengetik
  ~2,5 detik per tombol terus ditandai lemah walaupun 100% benar, sehingga
  hanya mendapat lesson revisi berisi huruf `ا ل م لا`.
- Satu kesalahan juga menahan progresi sampai akurasi kumulatif pulih ke 90%.
- Konten seed hanya menyediakan empat frasa yang bisa dibentuk dari pool empat
  huruf pertama (`لا`, `ما`, `لي`, `مال`), jadi layar terasa berulang.

## TO BE

- Huruf baru dibuka setelah key non-makro (`ar:لا` dikecualikan) yang sudah
  dikenalkan mencapai `seen >= 3` **dan** akurasi minimal 50% — bukan menunggu
  _mastered_ atau nol key lemah. Floor 50% mencegah tiga tekanan salah
  (yang juga menaikkan `seen`) membuka huruf berikutnya.
- Key lemah tetap masuk pool dan tetap mendapat minimal tiga kemunculan di
  lesson yang sama, jadi latihan tidak kehilangan remedial. Drill dibagikan
  round-robin: setiap key menyamai tiga kemunculan sebelum ada yang keempat.
- Lesson regular **dengan key baru** menyisihkan minimal dua slot frasa, lalu
  membatasi drill lemah oleh sisa budget dan mengurutkannya dari `lastSeenAt`
  terlama, akurasi terendah, lalu `KEY_ORDER`. Lesson `revision` dan lesson
  dengan gate tertutup tetap memakai semua key lemah dan urutan frasa-dulu.
- Jaminan lama tidak berubah: maksimal dua key baru, hanya di awal lesson,
  tanpa frasa duplikat, 8–14 exercise, serta tidak memakai huruf di luar pool.

## Alur dan layar

Urutan exercise: drill key baru/kurang terekspos → dua frasa yang disisihkan →
drill key lemah round-robin → sisa frasa sampai target → tambahan revisi bila
masih di bawah target → pelengkap minimal delapan exercise. Pada lesson
`revision` / gate tertutup, frasa tetap didahulukan sebelum drill lemah.

Tidak ada perubahan copy atau elemen visual. Sidebar tetap menampilkan akurasi
dan badge _mastered_; ringkasan lesson tetap menampilkan huruf baru.

## Acceptance

- Learner lambat (~2500 ms/key) dengan akurasi 100% tetap membuka huruf baru
  pada lesson berikutnya setelah `seen >= 3`.
- Learner yang melakukan satu kesalahan tetap maju, dengan key tersebut
  mendapat minimal tiga kemunculan di lesson yang bersangkutan.
- Tekanan salah saja (`seen` besar, `correct = 0`) tidak membuka huruf baru.
- Enam key lemah sekaligus tidak menggusur dua key baru maupun dua slot frasa;
  key yang tidak terpilih bergilir pada lesson berikutnya. Saat gate tertutup,
  keenam key lemah tetap muncul minimal sekali dalam lesson.
- `corepack pnpm vitest run src/domain/__tests__/lesson.test.ts`, `pnpm lint`,
  `pnpm typecheck`, dan `pnpm validate:content` bersih.
