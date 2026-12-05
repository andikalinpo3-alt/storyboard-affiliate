# Storyboard & Prompt Video Affiliate

File: index.html, package.json, api/scrape.js, api/ai.js (dua file ini WAJIB di dalam folder api/)

## Deploy di Vercel
1. Taruh semua file di bagian paling atas repository GitHub (bukan di dalam folder).
2. Vercel > Add New > Project > Import repository. Framework Preset: Other. Build Command dan Output Directory dikosongkan.
3. Settings > Environment Variables, tambahkan:
   - ANTHROPIC_API_KEY (wajib untuk fitur AI): kunci dari console.anthropic.com
   - APP_PASSWORD (disarankan): kata sandi supaya orang lain tidak memakai kuota kamu
   - ANTHROPIC_MODEL (opsional): default claude-sonnet-5-5
4. Deployments > Redeploy (variabel baru hanya terbaca setelah deploy ulang).

## Fitur
- Ambil deskripsi Tokopedia (api/scrape.js), tombol dan otomatis saat link ditempel
- Ide hook, CTA, caption, hashtag dan draf deskripsi (api/ai.js)
- Proyek tersimpan otomatis di browser, Ekspor .txt, Reset proyek

## Masalah umum
- 404: index.html harus ada di root repository dan Output Directory kosong. Untuk /api/ai dan /api/scrape, file harus ada di folder api/.
- Tombol AI tidak muncul: ANTHROPIC_API_KEY belum diatur atau belum redeploy.
- Deskripsi tidak terambil: Tokopedia memblokir server, tempel manual.
