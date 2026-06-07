# Deadline Flow

Deadline tracker modern dengan autentikasi, filter tugas, dan UI dark mode.

## Fitur Utama
- Register & login dengan password di-hash `bcrypt`.
- Session terisolasi per user (data tidak tercampur).
- CRUD tugas lengkap: judul, matkul, deadline, progress, status.
- Filter status, pencarian judul/matkul, sorting deadline otomatis.
- Countdown real-time, highlight <24 jam dan flag overdue.
- Statistik ringkas (total, selesai, belum selesai).
- Notifikasi flash untuk semua aksi.
- Layout card responsive, dark theme, progress bar animasi.

## Struktur
```
app.py           # factory + registrasi blueprint
models.py        # definisi User & Task
routes.py        # semua route + logika bisnis / validasi
templates/       # base, auth, dashboard, form
static/          # styles.css & scripts.js
```

## Menjalankan
```bash
cd deadline-tracker
python -m venv .venv && .venv\Scripts\activate  # opsional
pip install -r requirements.txt
python -m flask --app app run
```

Database SQLite `deadline_tracker.db` otomatis dibuat. Ganti `SECRET_KEY` pada `app.py` sebelum deploy produksi.
