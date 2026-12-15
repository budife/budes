# BUDES

Toolkit desainer berbasis browser: palet, kontras, gradien, color studio, design QA, image studio, presentation board, reference board, social size, dan typography. Tools berjalan di browser; file gambar tidak diunggah.

**Live:** https://budife.github.io/budes/

## Tools

- **Palet** — pilih warna, bangun palet, generate shade/tint, salin CSS.
- **Kontras** — cek rasio teks/lantar terhadap WCAG.
- **Gradien** — buat gradien CSS dari dua warna.
- **Color Studio** — picker, palette, shade/tint, ekstraksi warna dari gambar.
- **Design QA** — cek konsistensi desain (spacing, typography, color token).
- **Image Studio** — crop/resize/filter dan ekspor gambar.
- **Presentation Board** — susun slide/board desain.
- **Reference Board** — kumpulkan referensi visual.
- **Social Size** — ukuran dan preset untuk media sosial.
- **Typography** — pasang font, ukuran, line-height, dan spacing.

Tujuh tool punya halaman terpisah di `toolkit/`; Palet, Kontras, dan Gradien adalah panel di shell.

## URL

- Root: https://budife.github.io/budes/
- Deep link per tool: `/budes/palette`, `/budes/contrast`, `/budes/gradient`, `/budes/color-studio`, `/budes/design-qa`, `/budes/image-studio`, `/budes/presentation-board`, `/budes/reference-board`, `/budes/social-size-guide`, `/budes/typography-helper`.

## Run

Buka `index.html` langsung, atau serve folder ini:

```bash
python -m http.server 8765
```

Lalu buka `http://127.0.0.1:8765/`. Di lokal, pakai root dan tab; deep link per tool tersedia di live (GitHub Pages memakai `404.html` sebagai fallback).

## Structure

- `index.html`, `styles.css`, `app.js`, `404.html`, `favicon.svg` — shell dan pendukung.
- `toolkit/<tool>/index.html` + `<tool>.css`/`.js` — satu folder per tool.
- `budes-tool.css`, `toolkit/focus.css` — shared styles untuk halaman tool.
- `toolkit/libs/` — pdf-lib/html-to-image.

## Notes

- Static, no build step.
- Tools berjalan di browser; file gambar tidak diunggah ke server.
- URL tool lama `/toolkit/<tool>.html` tidak dipakai lagi; gunakan `/toolkit/<tool>/` atau `/budes/<tool>`.
