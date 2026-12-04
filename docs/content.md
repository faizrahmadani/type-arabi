# Content

## Sumber & status

- Seed saat ini: **60 entri A1** di `src/content/phrases/ar-a1.json` (target MVP 150).
- Setiap entri punya teks berharakat, teks tanpa harakat, transliterasi, terjemahan
  ID/EN, path audio, level, kategori.
- `keys[]` **tidak disimpan** di JSON; nilainya diturunkan dari `arabicPlain` oleh
  `keysForText()` agar tidak pernah drift. Ini penyimpangan kecil dari contoh PRD
  yang menampilkan `keys` sebagai field, dan disengaja.
- Audio belum dibuat. Validator melaporkan 60/60 file hilang sebagai warning;
  struktur konten tetap divalidasi.

## Menambah frasa

1. Tambahkan objek ke `src/content/phrases/ar-a1.json`:

```json
{
  "id": "ar-0061",
  "arabic": "مَدِينَة",
  "arabicPlain": "مدينة",
  "transliteration": "madīna",
  "translation": { "id": "kota", "en": "city" },
  "audio": "audio/ar/0061-madina.mp3",
  "level": "A1",
  "category": "directions"
}
```

2. Pastikan `arabicPlain` = hasil buang harakat/tatweel dari `arabic`.
3. Jalankan `corepack pnpm validate:content`.
4. Review harakat/ejaan oleh native reviewer; cek `ة` vs `ه`, `ى` vs `ي`.
5. Tambahkan file audio di `public/audio/ar/` (atau CDN) dengan lisensi jelas.
6. Commit konten + update spec bila journey berubah.

## Aturan validator

Error (CI gagal):

- ID unik `ar-NNNN`, field wajib terisi, level valid, kategori dikenal.
- `arabicPlain` sama dengan `stripHarakat(arabic)` dan sudah ternormalisasi.
- Semua karakter ada di layout Arabic 101; tidak ada Latin.
- Tidak ada frasa duplikat; maksimal 6 kata; audio path sesuai pola.
- Sequence ketikan tidak kosong.

Warning (tidak memblokir scaffold):

- Stage pengenalan < 20 entri playable (target PRD).
- Total < 150 entri.
- Key belum tercakup konten (`ar:لا` macro dikecualikan karena teks selalu
  menghasilkan `ل` + `ا`).
- File audio belum ada.

## Urutan pengenalan

`KEY_ORDER` di `src/domain/layout.ts` mengikuti PRD §10.3, dengan `لا` disisipkan
setelah tahap 1. Engine tidak bergantung pada urutan selain array ini. Stage 1–4
belum mencapai 20 entri playable; menambah kata dengan huruf awal adalah cara
termurah memperbaikinya.

## Audio

- Satu voice MSA (PRD rekomendasi), pre-generate, host di Cloudflare R2.
- Format path `audio/ar/<id>-<slug>.mp3`; simpan bukti lisensi TTS.
- Preload 2 audio berikutnya; autoplay hanya setelah interaksi; fallback tombol
  disabled + tooltip bila gagal.
- Jangan memakai audio type.sam.today.

## Checklist kualitas

- [ ] Harakat benar (tanwin, shadda, mad).
- [ ] Tidak ada `ة`/`ه` atau `ى`/`ي` tertukar.
- [ ] Transliterasi konsisten.
- [ ] Terjemahan ID natural; EN wajar.
- [ ] Audio cocok dengan teks.
- [ ] Tidak ambigu/offensive.
- [ ] Semua key ada di layout.
- [ ] ≤ 6 kata untuk MVP.
