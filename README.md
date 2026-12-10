# BlancHealth Web

Frontend Next.js App Router dan skema Convex untuk **BlancHealth** (Landing Page `/`, Dashboard Pengguna `/app`, Kebijakan Privasi `/privacy`, dan Panel Admin `/admin`).

Bot Telegram (Rust + SQLite) berjalan terpisah di VPS (`blanchealth-bot`).

## Menjalankan di Local

```sh
npm install
npm run dev
```

Siapkan `.env.local`:
- `NEXT_PUBLIC_CONVEX_URL`
- `CONVEX_DEPLOYMENT` (otomatis terisi saat menjalankan `npx convex dev --once`)
- `NEXT_PUBLIC_VPS_PUBLIC_KEY_PEM`
- `NEXT_PUBLIC_VPS_KEY_FINGERPRINT`
- `NEXT_PUBLIC_VPS_KEY_VERSION`

## Deploy ke Vercel

1. Import repository ini ke Vercel (Root Directory biarkan `.` / root repo).
2. Isi Environment Variables yang sama dengan `.env.local`.
3. Deploy fungsi Convex ke deployment yang sama:
   ```sh
   npx convex deploy
   ```
