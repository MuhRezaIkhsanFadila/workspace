# Zapedia Marketplace + Auth Prototype

Landing page bergaya Tokopedia + fitur login/daftar sederhana memakai Node.js + MySQL.

## Struktur

```
zapedia/
├── index.html        # markup utama
├── styles.css        # styling modern ala marketplace
├── script.js         # countdown + handler form login/daftar
├── server.js         # backend Express + MySQL
├── package.json      # dependensi backend
├── .env.example      # contoh kredensial database
└── README.md
```

## Fitur
- Hero, kategori, flash sale, official store, testimoni.
- Section autentikasi dengan form daftar & login.
- API `/api/auth/register` & `/api/auth/login` menggunakan MySQL.
- Password di-hash memakai `bcryptjs`.
- Endpoint `/health` buat cek koneksi database.

## Setup

### 1. Siapkan Database MySQL
```sql
CREATE DATABASE IF NOT EXISTS zapedia CHARACTER SET utf8mb4;
USE zapedia;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. Konfigurasi Backend
```bash
cd zapedia
cp .env.example .env   # edit sesuai kredensial MySQL
npm install
npm run dev            # server jalan di http://localhost:4000
```
`server.js` otomatis menyajikan file statis pada port yang sama, jadi cukup buka `http://localhost:4000/index.html` di browser (tidak perlu server terpisah).

### 3. Ubah Frontend (opsional)
- Ganti teks/produk di `index.html`.
- Ubah tema via variabel CSS di `styles.css`.
- Jika backend dijalankan pada domain berbeda, set `window.ZAPEDIA_API_BASE = "https://domain-api";` sebelum `<script src="script.js">` dipanggil.

## API Ringkas

| Endpoint | Method | Body | Catatan |
| --- | --- | --- | --- |
| `/api/auth/register` | POST | `{ fullName, email, password }` | Validasi length + cek email unik |
| `/api/auth/login` | POST | `{ email, password }` | Balikkan `user` (id, fullName, email) |
| `/health` | GET | - | Gunakan untuk monitoring |

Semua response JSON mengandung `message` yang ditampilkan di form status.
