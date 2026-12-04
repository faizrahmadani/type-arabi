<!--
PR body wajib punya tiga bagian. Isi sejelas mungkin; pembaca harus paham
perubahan tanpa membuka diff.
-->

## 1. Apa yang berubah

<!-- 1–2 kalimat. Fix: gejala + root cause. Feature: apa + untuk siapa. -->

## 2. AS IS → TO BE

<!--
Jelaskan alur yang terpengaruh sebelum/sesudah. Prosa dengan panah untuk
perubahan sederhana; diagram kecil bila ada cabang state.
-->

```text
AS IS:
TO BE:
```

## 3. Gate report

- Scoped tests:
  - `...` → hasil
- Red-team:
  - Diserang: ...
  - Bertahan: ...
  - Ditemukan/diperbaiki: ...
  - Test reproduksi: ...
- Docs diperbarui:
- Known holes yang tidak terlihat test:
- Catatan full-suite / flaky / platform:
- Docker build (jika ada): `docker build -t typearabi-api:local ./api` → hasil

## Checklist

- [ ] Branch dari `main`, bukan direct push
- [ ] Test ditulis lebih dulu
- [ ] Red-team selesai sebelum scoped test
- [ ] Scoped test dijalankan sekali, hasil di atas
- [ ] Docs/spec untuk user-journey change
- [ ] Tidak ada secret/PII
- [ ] Tidak merge/deploy (manusia yang merge)
