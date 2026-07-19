# Portofolio Dona Reinaisya Naap

## Menjalankan aplikasi

Cara paling mudah: klik dua kali `run.bat`. File ini membuat virtual environment sendiri, memasang Flask, lalu menjalankan aplikasi.

Atau lewat PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

Buka http://127.0.0.1:5000 di browser.

## Login admin

- Username: `admin`
- Password: `admin123`

Halaman admin dapat dibuka dari logo `dona.` di navbar atau `http://127.0.0.1:5000/Frontend/admin/login.html`.

## Data lokal

Database SQLite `portfolio.db` dibuat otomatis saat aplikasi pertama kali dijalankan. Semua perubahan profil, skill, pengalaman, proyek, dan pesan kontak disimpan di file tersebut.
