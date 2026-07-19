const API_BASE = '/api';
const token = localStorage.getItem('portfolio_token');

const nav = `
  <aside class="sidebar">
    <div class="brand">dona<span>.</span></div>
    <nav>
      <a href="dashboard.html" data-nav="dashboard"><i class="fa-solid fa-grid-2"></i> Dashboard</a>
      <a href="profile.html" data-nav="profile"><i class="fa-regular fa-id-card"></i> Profil</a>
      <a href="manage.html#skills" data-nav="skills"><i class="fa-solid fa-wand-magic-sparkles"></i> Skills</a>
      <a href="manage.html#experiences" data-nav="experiences"><i class="fa-solid fa-briefcase"></i> Pengalaman</a>
      <a href="manage.html#projects" data-nav="projects"><i class="fa-regular fa-folder-open"></i> Proyek</a>
    </nav>
  </aside>
`;

const title = {
  dashboard: 'Ringkasan portofolio',
  profile: 'Profil pribadi',
  manage: 'Kelola konten',
};

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('portfolio_token') || ''}`,
  };
}

async function api(path, options = {}) {
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {}),
  };

  const requestOptions = {
    ...options,
    headers,
  };

  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
    requestOptions.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  const response = await fetch(API_BASE + path, requestOptions);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Permintaan gagal');
  }

  return data;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[char]));
}

function shell(content, page) {
  document.body.className = 'admin';
  document.body.innerHTML = `
    ${nav}
    <main class="admin-main">
      <header class="topbar">
        <div>
          <span class="eyebrow">Admin portfolio</span>
          <h1>${title[page]}</h1>
          <p id="subtitle">Kelola data portofolio Dona Reinaisya Naap.</p>
        </div>
        <a class="logout" href="#" id="logout">Keluar <i class="fa-solid fa-arrow-right-from-bracket"></i></a>
      </header>
      ${content}
    </main>
  `;

  document.querySelector(`[data-nav="${page}"]`)?.classList.add('active');

  document.getElementById('logout').onclick = async (event) => {
    event.preventDefault();
    try {
      await api('/logout', { method: 'POST' });
    } catch (error) {
      console.warn(error);
    }

    localStorage.removeItem('portfolio_token');
    location.href = 'login.html';
  };
}

function login() {
  const form = document.getElementById('loginForm');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const errorBox = document.getElementById('error');

  if (!form || !usernameInput || !passwordInput || !errorBox) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.textContent = '';

    try {
      const response = await fetch(API_BASE + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.value,
          password: passwordInput.value,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Gagal masuk');
      }

      localStorage.setItem('portfolio_token', data.token);
      location.href = 'dashboard.html';
    } catch (error) {
      errorBox.textContent = error.message || 'Gagal masuk';
    }
  });
}

async function dashboard() {
  shell(`
    <section class="stats">
      <article class="stat">
        <i class="fa-solid fa-wand-magic-sparkles"></i>
        <strong id="skillsCount">–</strong>
        <span>Skills</span>
      </article>
      <article class="stat">
        <i class="fa-solid fa-briefcase"></i>
        <strong id="experiencesCount">–</strong>
        <span>Pengalaman</span>
      </article>
      <article class="stat">
        <i class="fa-regular fa-folder-open"></i>
        <strong id="projectsCount">–</strong>
        <span>Proyek</span>
      </article>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>Aktivitas terbaru</h2>
      </div>
      <div id="recent" class="muted">Memuat data…</div>
    </section>
  `, 'dashboard');

  try {
    const stats = await api('/dashboard/stats');
    const summary = stats.data;

    document.getElementById('skillsCount').textContent = summary.skills_count;
    document.getElementById('experiencesCount').textContent = summary.experiences_count;
    document.getElementById('projectsCount').textContent = summary.projects_count;
    document.getElementById('subtitle').textContent = `Halo, ${summary.admin_name}. Berikut ringkasan data Anda.`;

    const recentData = await api('/dashboard/recent');
    const recentList = recentData.data || [];

    const recentMarkup = recentList.length
      ? `<table>
          <thead>
            <tr>
              <th>Jenis</th>
              <th>Detail</th>
              <th>Waktu</th>
            </tr>
          </thead>
          <tbody>
            ${recentList.map((item) => `
              <tr>
                <td>${item.type === 'project' ? 'Proyek' : 'Pengalaman'}</td>
                <td>${esc(item.judul || item.posisi)}${item.perusahaan ? ` · ${esc(item.perusahaan)}` : ''}</td>
                <td>${new Date(item.created_at).toLocaleDateString('id-ID')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>`
      : 'Belum ada aktivitas.';

    document.getElementById('recent').innerHTML = recentMarkup;
  } catch (error) {
    document.getElementById('recent').textContent = error.message;
  }
}

const defaultProfile = {
  nama_lengkap: 'Dona Reinaisya Naap',
  nama_panggilan: 'Dona',
  tempat_lahir: 'Biak',
  tanggal_lahir: '2006-12-14',
  email: 'donaacha06@gmail.com',
  telepon: '081227817572',
  universitas: 'Universitas Kristen Satya Wacana',
  fakultas: 'Teknologi Informasi',
  prodi: 'Sistem Informasi',
  semester: '',
  alamat: 'Biak',
  foto_url: '',
};

async function profile() {
  shell(`
    <div class="notice" id="notice"></div>
    <section class="panel">
      <div class="panel-head">
        <h2>Data diri</h2>
      </div>
      <form id="profileForm" class="grid-form">
        <label class="form-field">
          Nama lengkap
          <input name="nama_lengkap" type="text">
        </label>
        <label class="form-field">
          Nama panggilan
          <input name="nama_panggilan" type="text">
        </label>
        <label class="form-field">
          Tempat lahir
          <input name="tempat_lahir" type="text">
        </label>
        <label class="form-field">
          Tanggal lahir
          <input name="tanggal_lahir" type="date">
        </label>
        <label class="form-field">
          Email
          <input name="email" type="email">
        </label>
        <label class="form-field">
          Nomor telepon
          <input name="telepon" type="text">
        </label>
        <label class="form-field">
          Universitas
          <input name="universitas" type="text">
        </label>
        <label class="form-field">
          Fakultas
          <input name="fakultas" type="text">
        </label>
        <label class="form-field">
          Program studi
          <input name="prodi" type="text">
        </label>
        <label class="form-field">
          Semester
          <input name="semester" type="text">
        </label>
        <label class="form-field full">
          Alamat
          <input name="alamat" type="text">
        </label>
        <label class="form-field full">
          Foto profil
          <input name="foto_url_file" type="file" accept="image/*">
          <input name="foto_url" type="hidden" value="">
        </label>
        <div class="full">
          <button class="btn">Simpan perubahan</button>
        </div>
      </form>
    </section>
  `, 'profile');

  const form = document.getElementById('profileForm');
  let data = { ...defaultProfile };

  try {
    const response = await api('/profiles');
    data = { ...data, ...(response.data || {}) };
  } catch (error) {
    console.warn(error);
  }

  Object.entries(data).forEach(([key, value]) => {
    const element = form.elements[key];
    if (element) {
      element.value = value || '';
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const payload = Object.fromEntries(new FormData(form));
    const fileInput = form.elements['foto_url_file'];

    if (fileInput?.files?.[0]) {
      const uploadResult = await uploadImage(fileInput.files[0]);
      payload.foto_url = uploadResult.url;
    }

    delete payload.foto_url_file;

    try {
      await api('/profiles', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      document.getElementById('notice').textContent = 'Profil berhasil disimpan.';
      document.getElementById('notice').style.display = 'block';
    } catch (error) {
      document.getElementById('notice').textContent = error.message;
      document.getElementById('notice').style.display = 'block';
    }
  });
}

const configs = {
  skills: {
    label: 'Skill',
    endpoint: '/skills',
    fields: [
      ['nama_skill', 'Nama skill'],
      ['icon_class', 'Kelas ikon Font Awesome'],
    ],
  },
  experiences: {
    label: 'Pengalaman',
    endpoint: '/experiences',
    fields: [
      ['posisi', 'Posisi'],
      ['perusahaan', 'Instansi'],
      ['durasi', 'Durasi'],
      ['deskripsi', 'Deskripsi', 'textarea'],
    ],
  },
  projects: {
    label: 'Proyek',
    endpoint: '/projects',
    fields: [
      ['judul', 'Judul'],
      ['deskripsi', 'Deskripsi', 'textarea'],
      ['gambar_url', 'Gambar proyek', 'file'],
      ['link_project', 'Tautan proyek'],
    ],
  },
};

async function manage() {
  shell(`
    <section class="panel">
      <div class="panel-head">
        <h2 id="manageTitle">Konten</h2>
        <button class="btn" id="add">+ Tambah</button>
      </div>
      <div class="table-wrap" id="table">Memuat data…</div>
    </section>

    <div class="modal" id="modal">
      <div class="modal-card">
        <header>
          <h2 id="modalTitle">Data</h2>
          <button class="close" id="close">×</button>
        </header>
        <form id="editForm"></form>
      </div>
    </div>
  `, 'manage');

  let type = location.hash.slice(1) || 'skills';

  const show = async () => {
    type = location.hash.slice(1) || 'skills';
    const config = configs[type] || configs.skills;

    document.getElementById('manageTitle').textContent = `Daftar ${config.label}`;
    document.querySelector(`[data-nav="${type}"]`)?.classList.add('active');

    try {
      const response = await api(config.endpoint, { headers: {} });
      window.rows = response.data || [];
      document.getElementById('table').innerHTML = renderTable(window.rows, config);
    } catch (error) {
      document.getElementById('table').textContent = error.message;
    }
  };

  window.addEventListener('hashchange', show);

  document.getElementById('add').onclick = () => openForm(type);
  document.getElementById('close').onclick = () => document.getElementById('modal').classList.remove('open');
  document.getElementById('modal').onclick = (event) => {
    if (event.target === document.getElementById('modal')) {
      document.getElementById('modal').classList.remove('open');
    }
  };

  document.getElementById('table').addEventListener('click', (event) => {
    const actionButton = event.target.closest('button[data-id]');
    if (!actionButton) {
      return;
    }

    const row = window.rows.find((item) => item.id == actionButton.dataset.id);
    if (!row) {
      return;
    }

    if (actionButton.dataset.action === 'edit') {
      openForm(type, row);
    } else {
      removeRow(type, row);
    }
  });

  await show();
}

function renderTable(rows, config) {
  if (!rows.length) {
    return `<p class="muted">Belum ada ${config.label.toLowerCase()}.</p>`;
  }

  return `
    <table>
      <thead>
        <tr>
          ${config.fields.map((field) => `<th>${field[1]}</th>`).join('')}
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map((row) => `
          <tr>
            ${config.fields.map((field) => `<td>${esc(row[field[0]])}</td>`).join('')}
            <td>
              <button data-action="edit" data-id="${row.id}"><i class="fa-regular fa-pen-to-square"></i> Edit</button>
              <button data-action="delete" data-id="${row.id}"><i class="fa-regular fa-trash-can"></i> Hapus</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function renderFormField(field, row = {}) {
  const [name, label, type = 'text'] = field;
  const value = row[name] || '';

  if (type === 'textarea') {
    return `
      <label class="form-field full">
        <span>${label}</span>
        <textarea name="${name}" rows="5">${esc(value)}</textarea>
      </label>
    `;
  }

  if (type === 'file') {
    return `
      <label class="form-field full">
        <span>${label}</span>
        <input name="${name}_file" type="file" accept="image/*">
        <input name="${name}" type="hidden" value="${esc(value)}">
        ${value ? `<small class="muted">File saat ini: ${esc(value)}</small>` : ''}
      </label>
    `;
  }

  return `
    <label class="form-field">
      <span>${label}</span>
      <input name="${name}" type="${type}" value="${esc(value)}">
    </label>
  `;
}

function openForm(type, row = {}) {
  const config = configs[type];
  const modal = document.getElementById('modal');
  const modalTitle = document.getElementById('modalTitle');
  const editForm = document.getElementById('editForm');

  modalTitle.textContent = `${row.id ? 'Ubah' : 'Tambah'} ${config.label}`;

  editForm.innerHTML = `
    <div class="grid-form">
      ${config.fields.map((field) => renderFormField(field, row)).join('')}
    </div>
    <div class="modal-actions">
      <button type="button" class="btn" id="cancel">Batal</button>
      <button class="btn">Simpan</button>
    </div>
  `;

  modal.classList.add('open');

  document.getElementById('cancel').onclick = () => modal.classList.remove('open');

  editForm.onsubmit = async (event) => {
    event.preventDefault();

    const payload = Object.fromEntries(new FormData(editForm));
    const fileField = config.fields.find((field) => field[2] === 'file');

    if (fileField) {
      const fileInput = editForm.elements[`${fileField[0]}_file`];
      if (fileInput?.files?.[0]) {
        const uploadResult = await uploadImage(fileInput.files[0]);
        payload[fileField[0]] = uploadResult.url;
      }
    }

    delete payload[`${fileField?.[0] || ''}_file`];

    const method = row.id ? 'PUT' : 'POST';

    try {
      await api(config.endpoint + (row.id ? `/${row.id}` : ''), {
        method,
        body: JSON.stringify(payload),
      });

      modal.classList.remove('open');
      location.hash = type;
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } catch (error) {
      alert(error.message);
    }
  };
}

async function uploadImage(file) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(API_BASE + '/upload/image', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Upload gagal');
  }

  return data;
}

async function removeRow(type, row) {
  if (!confirm(`Hapus ${configs[type].label.toLowerCase()} ini?`)) {
    return;
  }

  try {
    await api(`${configs[type].endpoint}/${row.id}`, { method: 'DELETE' });
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } catch (error) {
    alert(error.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.body.classList.contains('login-page')) {
    login();
    return;
  }

  const tokenValue = localStorage.getItem('portfolio_token');
  if (!tokenValue) {
    location.href = 'login.html';
    return;
  }

  const page = document.body.dataset.page;
  if (page === 'dashboard') {
    dashboard();
  }
  if (page === 'profile') {
    profile();
  }
  if (page === 'manage') {
    manage();
  }
});
