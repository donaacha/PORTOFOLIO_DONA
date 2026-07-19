"""Aplikasi portofolio Dona - jalankan dengan: python app.py"""
import json
import os
import sqlite3
import sys
import urllib.error
import urllib.request
from html import escape as html_escape
from pathlib import Path

import cloudinary
import cloudinary.uploader
from dotenv import dotenv_values
from flask import Flask, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

from config import Config

ROOT = Path(__file__).resolve().parent
ENV_VALUES = dotenv_values(ROOT / '.env')

# Force the runtime to use the values defined in the project .env file.
if ENV_VALUES.get('RESEND_API_KEY'):
    os.environ['RESEND_API_KEY'] = ENV_VALUES['RESEND_API_KEY']
    Config.RESEND_API_KEY = ENV_VALUES['RESEND_API_KEY']
if ENV_VALUES.get('EMAIL_FROM'):
    os.environ['EMAIL_FROM'] = ENV_VALUES['EMAIL_FROM']
    Config.EMAIL_FROM = ENV_VALUES['EMAIL_FROM']
if ENV_VALUES.get('EMAIL_TO'):
    os.environ['EMAIL_TO'] = ENV_VALUES['EMAIL_TO']
    Config.EMAIL_TO = ENV_VALUES['EMAIL_TO']

# print("RESEND_API_KEY=", Config.RESEND_API_KEY)
# print("EMAIL_FROM=", Config.EMAIL_FROM)
DB_PATH = ROOT / "portfolio.db"

app = Flask(__name__, static_folder="Frontend", static_url_path="/Frontend")
app.secret_key = Config.SECRET_KEY

cloudinary.config(
    cloud_name=Config.CLOUDINARY_CLOUD_NAME,
    api_key=Config.CLOUDINARY_API_KEY,
    api_secret=Config.CLOUDINARY_API_SECRET,
)


def db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def rows(query, values=()):
    with db() as conn:
        return [dict(row) for row in conn.execute(query, values).fetchall()]


def one(query, values=()):
    result = rows(query, values)
    return result[0] if result else None


def init_db():
    with db() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'admin');
        CREATE TABLE IF NOT EXISTS profiles (user_id INTEGER PRIMARY KEY, nama_lengkap TEXT,
          nama_panggilan TEXT, tempat_lahir TEXT, tanggal_lahir TEXT, email TEXT, telepon TEXT,
          universitas TEXT, fakultas TEXT, prodi TEXT, semester TEXT, alamat TEXT, foto_url TEXT);
        CREATE TABLE IF NOT EXISTS skills (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER,
          nama_skill TEXT NOT NULL, icon_class TEXT);
        CREATE TABLE IF NOT EXISTS experiences (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER,
          posisi TEXT NOT NULL, perusahaan TEXT NOT NULL, durasi TEXT NOT NULL, deskripsi TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER,
          judul TEXT NOT NULL, deskripsi TEXT NOT NULL, gambar_url TEXT, link_project TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT,
          email TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
        """)
        if not conn.execute("SELECT id FROM users WHERE username = 'admin'").fetchone():
            conn.execute("INSERT INTO users (id, username, password_hash) VALUES (1, 'admin', ?)",
                         (generate_password_hash("admin123"),))
        if not conn.execute("SELECT user_id FROM profiles WHERE user_id = 1").fetchone():
            conn.execute("""INSERT INTO profiles VALUES (1,?,?,?,?,?,?,?,?,?,?,?,?)""", (
                "Dona Reinaisya Naap", "Dona", "Biak", "14 Desember 2006",
                "donaacha06@gmail.com", "081227817572", "Universitas Kristen Satya Wacana",
                "Teknologi Informasi", "Sistem Informasi", "", "Biak", ""))


def require_login():
    if not session.get("user_id"):
        return jsonify(error="Silakan masuk sebagai admin terlebih dahulu."), 401
    return None


def data():
    payload = request.get_json(silent=True)

    if isinstance(payload, dict):
        return payload

    if isinstance(payload, str):
        try:
            payload = json.loads(payload)
        except (TypeError, ValueError):
            payload = {}

    if isinstance(payload, dict):
        return payload

    if request.form:
        return request.form.to_dict()

    return {}


def normalize_sender(sender):
    sender = (sender or "").strip()
    if not sender:
        return sender
    if "<" in sender and ">" in sender:
        return sender
    return f"Portfolio Dona <{sender}>"


def send_resend_email(recipient, subject, html_body, sender=None):
    sender = normalize_sender(sender or Config.EMAIL_FROM)
    if not Config.RESEND_API_KEY or not sender or not recipient:
        print("[resend] configuration missing", flush=True)
        sys.stdout.flush()
        return False, "Konfigurasi Resend belum lengkap"

    print(f"[resend] sending to={recipient} from={sender} subject={subject}", flush=True)
    sys.stdout.flush()

    payload = json.dumps({
        "from": sender,
        "to": [recipient],
        "subject": subject,
        "html": html_body,
    }).encode("utf-8")

    request_obj = urllib.request.Request(
        "https://api.resend.com/emails",
        data=payload,
        headers={
            "Authorization": f"Bearer {Config.RESEND_API_KEY}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Portfolio-Dona/1.0",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request_obj, timeout=15) as response:
            print(f"[resend] success status={response.status}", flush=True)
            sys.stdout.flush()
            return response.status < 400, None
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="ignore")

        print("[resend] ERROR STATUS :", exc.code, flush=True)
        print("[resend] BODY   :", body, flush=True)
        print("[resend] API    :", Config.RESEND_API_KEY[:12] if Config.RESEND_API_KEY else None, flush=True)
        print("[resend] FROM   :", sender, flush=True)
        print("[resend] TO     :", recipient, flush=True)
        sys.stdout.flush()

        return False, body or f"Resend menolak permintaan (HTTP {exc.code})"
    except (urllib.error.URLError, TimeoutError) as exc:
        print(f"[resend] request error: {exc}", flush=True)
        sys.stdout.flush()
        return False, str(exc)


def send_contact_email(contact_data):
    recipient = Config.EMAIL_TO or Config.EMAIL_FROM
    if not recipient:
        return False, "Penerima email tidak dikonfigurasi"

    subject = f"Pesan baru dari {contact_data.get('name', 'portofolio')}"
    html_body = f"""
    <h3>Pesan baru dari portofolio</h3>
    <p><strong>Nama:</strong> {html_escape(str(contact_data.get('name', '')))}</p>
    <p><strong>Email:</strong> {html_escape(str(contact_data.get('email', '')))}</p>
    <p><strong>Pesan:</strong></p>
    <p>{html_escape(str(contact_data.get('message', '')))}</p>
    """

    sent, error = send_resend_email(recipient, subject, html_body)
    return sent, error


@app.get("/")
def index():
    return send_from_directory(ROOT, "index.html")


@app.get("/admin/<path:filename>")
def admin_page(filename):
    return send_from_directory(ROOT / "Frontend" / "admin", filename)


@app.post("/api/upload/image")
def upload_image():
    if error := require_login():
        return error

    if "file" not in request.files:
        return jsonify(error="Tidak ada file yang diterima"), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify(error="Nama file tidak boleh kosong"), 400

    if file.mimetype and not file.mimetype.startswith("image/"):
        return jsonify(error="File harus berupa gambar"), 400

    try:
        upload_result = cloudinary.uploader.upload(
            file,
            folder="portfolio/dona",
            resource_type="image",
        )

        return jsonify(
            success=True,
            url=upload_result.get("secure_url"),
            public_id=upload_result.get("public_id"),
        ), 200
    except Exception as exc:
        return jsonify(error=f"Upload gagal: {str(exc)}"), 500


@app.post("/api/login")
def login():
    body = data()
    user = one("SELECT * FROM users WHERE username = ?", (body.get("username", ""),))
    if not user or not check_password_hash(user["password_hash"], body.get("password", "")):
        return jsonify(error="Username atau password salah."), 401
    session["user_id"] = user["id"]
    session["username"] = user["username"]
    return jsonify(message="Login berhasil", token="session-lokal", user={"id": user["id"], "username": user["username"], "role": user["role"]})


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(message="Logout berhasil")


@app.get("/api/main-profile")
def main_profile():
    profile = one("SELECT * FROM profiles WHERE user_id = 1") or {}
    profile["skills"] = rows("SELECT * FROM skills WHERE user_id = 1 ORDER BY id DESC")
    profile["experiences"] = rows("SELECT * FROM experiences WHERE user_id = 1 ORDER BY id DESC")
    profile["projects"] = rows("SELECT * FROM projects WHERE user_id = 1 ORDER BY id DESC")
    return jsonify(success=True, data=profile)


@app.route("/api/profiles", methods=["GET", "PUT", "POST"])
def profiles():
    if error := require_login(): return error
    if request.method == "GET": return jsonify(success=True, data=one("SELECT * FROM profiles WHERE user_id = 1") or {})
    body = data(); fields = ["nama_lengkap", "nama_panggilan", "tempat_lahir", "tanggal_lahir", "email", "telepon", "universitas", "fakultas", "prodi", "semester", "alamat", "foto_url"]
    with db() as conn:
        conn.execute("UPDATE profiles SET " + ", ".join(f"{field} = ?" for field in fields) + " WHERE user_id = 1", tuple(body.get(field, "") for field in fields))
    return jsonify(success=True, message="Profil berhasil disimpan")


def collection(table, fields):
    if request.method == "GET": return jsonify(success=True, data=rows(f"SELECT * FROM {table} WHERE user_id = 1 ORDER BY id DESC"))
    if error := require_login(): return error
    body = data()
    with db() as conn:
        cursor = conn.execute(f"INSERT INTO {table} (user_id, {', '.join(fields)}) VALUES (1, {', '.join('?' for _ in fields)})", tuple(body.get(field, "") for field in fields))
    return jsonify(success=True, id=cursor.lastrowid, message="Data berhasil ditambahkan"), 201


def collection_item(table, fields, item_id):
    if error := require_login(): return error
    if request.method == "DELETE":
        with db() as conn: conn.execute(f"DELETE FROM {table} WHERE id = ? AND user_id = 1", (item_id,))
        return jsonify(success=True, message="Data berhasil dihapus")
    body = data()
    with db() as conn: conn.execute(f"UPDATE {table} SET " + ", ".join(f"{field} = ?" for field in fields) + " WHERE id = ? AND user_id = 1", tuple(body.get(field, "") for field in fields) + (item_id,))
    return jsonify(success=True, message="Data berhasil diperbarui")


@app.route("/api/skills", methods=["GET", "POST"])
def skills(): return collection("skills", ["nama_skill", "icon_class"])
@app.route("/api/skills/<int:item_id>", methods=["PUT", "DELETE"])
def skill(item_id): return collection_item("skills", ["nama_skill", "icon_class"], item_id)
@app.route("/api/experiences", methods=["GET", "POST"])
def experiences(): return collection("experiences", ["posisi", "perusahaan", "durasi", "deskripsi"])
@app.route("/api/experiences/<int:item_id>", methods=["PUT", "DELETE"])
def experience(item_id): return collection_item("experiences", ["posisi", "perusahaan", "durasi", "deskripsi"], item_id)
@app.route("/api/projects", methods=["GET", "POST"])
def projects(): return collection("projects", ["judul", "deskripsi", "gambar_url", "link_project"])
@app.route("/api/projects/<int:item_id>", methods=["PUT", "DELETE"])
def project(item_id): return collection_item("projects", ["judul", "deskripsi", "gambar_url", "link_project"], item_id)


@app.get("/api/dashboard/stats")
def stats():
    if error := require_login(): return error
    return jsonify(success=True, data={"admin_name": session.get("username", "admin"), "skills_count": one("SELECT COUNT(*) AS count FROM skills")["count"], "experiences_count": one("SELECT COUNT(*) AS count FROM experiences")["count"], "projects_count": one("SELECT COUNT(*) AS count FROM projects")["count"]})


@app.get("/api/dashboard/recent")
def recent():
    if error := require_login(): return error
    items = rows("SELECT judul, NULL AS posisi, NULL AS perusahaan, created_at, 'project' AS type FROM projects UNION ALL SELECT NULL, posisi, perusahaan, created_at, 'experience' FROM experiences ORDER BY created_at DESC LIMIT 5")
    return jsonify(success=True, data=items)


@app.post("/api/contact")
def contact():
    print("\n[contact] ========== ROUTE CALLED ==========", flush=True)
    sys.stdout.flush()
    body = data()
    print(f"[contact] name={body.get('name')} email={body.get('email')}", flush=True)
    sys.stdout.flush()
    with db() as conn:
        conn.execute("INSERT INTO contacts (name, email, message) VALUES (?,?,?)", (body.get("name"), body.get("email"), body.get("message")))

    email_sent, email_error = send_contact_email(body)
    print(f"[contact] email_sent={email_sent} email_error={email_error}", flush=True)
    sys.stdout.flush()
    print("[contact] ========== ROUTE END ==========", flush=True)

    if not email_sent:
        return jsonify(success=False, message="Pesan gagal dikirimkan via email", error=email_error or "Server gagal mengirim email"), 500

    return jsonify(success=True, message="Pesan berhasil dikirim", email_sent=email_sent)


if __name__ == "__main__":
    init_db()
    app.run(debug=Config.DEBUG, host="127.0.0.1", port=5000)
