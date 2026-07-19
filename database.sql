-- Struktur database SQLite untuk aplikasi portofolio.
CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'admin');
CREATE TABLE profiles (user_id INTEGER PRIMARY KEY, nama_lengkap TEXT, nama_panggilan TEXT, tempat_lahir TEXT, tanggal_lahir TEXT, email TEXT, telepon TEXT, universitas TEXT, fakultas TEXT, prodi TEXT, semester TEXT, alamat TEXT, foto_url TEXT);
CREATE TABLE skills (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, nama_skill TEXT NOT NULL, icon_class TEXT);
CREATE TABLE experiences (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, posisi TEXT NOT NULL, perusahaan TEXT NOT NULL, durasi TEXT NOT NULL, deskripsi TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE projects (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, judul TEXT NOT NULL, deskripsi TEXT NOT NULL, gambar_url TEXT, link_project TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
