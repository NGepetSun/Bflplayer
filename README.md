# 🌐 FiveM Player Finder Bot

Discord bot untuk mencari pemain di server FiveM berdasarkan keyword, dengan data real-time dari cfx.re.

## 📋 Fitur
- `!player <kode_server> <keyword>` — cari pemain berdasarkan nama
- Tampilan embed dengan ping color (🟢🟡🔴)
- Pagination otomatis (reaksi ⬅️➡️) untuk hasil > 25 pemain
- Info server: nama, jumlah online/max players

## 🚀 Cara Deploy ke Railway

### 1. Buat Bot Discord
1. Buka https://discord.com/developers/applications
2. **New Application** → beri nama
3. Tab **Bot** → **Add Bot** → copy **Token**
4. Tab **OAuth2 → URL Generator**:
   - Scopes: `bot`
   - Bot Permissions: `Send Messages`, `Read Messages/View Channels`, `Add Reactions`, `Manage Messages`
5. Buka URL yang di-generate → invite bot ke server

### 2. Deploy ke Railway
1. Push folder ini ke GitHub (repo baru)
2. Buka https://railway.app → **New Project** → **Deploy from GitHub repo**
3. Pilih repo kamu
4. Tab **Variables** → tambahkan:
   ```
   DISCORD_TOKEN = token_bot_kamu_disini
   ```
5. Railway otomatis detect `railway.toml` dan deploy

### 3. Cara Pakai
```
!player ime bfl        → cari pemain dengan nama mengandung "bfl" di server "ime"
!player ime            → tampilkan semua pemain di server "ime"
!player xyz admin      → cari "admin" di server "xyz"
```

### Kode Server cfx.re
Kode server bisa dilihat dari URL di FiveM server list.
Contoh: `cfx.re/join/ime` → kode servernya `ime`

## 📁 Struktur File
```
fivem-player-finder/
├── index.js        ← logic utama bot
├── package.json    ← dependencies
├── railway.toml    ← config deployment
├── .gitignore
└── README.md
```
