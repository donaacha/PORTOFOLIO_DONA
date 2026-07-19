-- Jalankan pada database portofolio yang sama dengan aplikasi.
-- Data profil akan dikaitkan dengan akun ber-role admin pertama.
INSERT INTO profiles
  (user_id, nama_lengkap, nama_panggilan, tempat_lahir, tanggal_lahir,
   email, telepon, universitas, fakultas, prodi, semester, alamat, foto_url)
SELECT id, 'Dona Reinaisya Naap', 'Dona', 'Biak', '2006-12-14',
       'donaacha06@gmail.com', '081227817572',
       'Universitas Kristen Satya Wacana', 'Teknologi Informasi',
       'Sistem Informasi', NULL, 'Biak', NULL
FROM users
WHERE role = 'admin'
ORDER BY id
LIMIT 1
ON DUPLICATE KEY UPDATE
  nama_lengkap = VALUES(nama_lengkap),
  nama_panggilan = VALUES(nama_panggilan),
  tempat_lahir = VALUES(tempat_lahir),
  tanggal_lahir = VALUES(tanggal_lahir),
  email = VALUES(email),
  telepon = VALUES(telepon),
  universitas = VALUES(universitas),
  fakultas = VALUES(fakultas),
  prodi = VALUES(prodi),
  alamat = VALUES(alamat);
