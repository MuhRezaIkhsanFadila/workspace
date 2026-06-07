# Solana Wallet Tracker Bot

Bot Telegram sederhana untuk menganalisis wallet Solana menggunakan Solscan API (tanpa library pihak ketiga Telegram).

## Fitur

- `/start` / `/help` – petunjuk singkat.
- `/track <wallet>` – ringkasan token yang dibuat wallet + overview inflow/outflow.
- `/funds <wallet>` – fokus sumber dana utama.
- `/token <wallet>` – daftar token yang pernah dibuat wallet tersebut.

## Konfigurasi

1. Copy `.env.example` menjadi `.env` lalu isi:
   ```
   SOLSCAN_API_KEY=...      # token Solscan
   TELEGRAM_BOT_TOKEN=...   # token dari BotFather
   ```
2. Install dependency:
   ```bash
   pip install -r requirements.txt
   ```
3. Jalankan bot:
   ```bash
   python bot.py
   ```

Bot melakukan polling manual ke Telegram API sehingga cocok untuk percobaan lokal. Pastikan API key Solscan aktif dan kuota memadai.
