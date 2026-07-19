const profileFallback = {
  nama_lengkap: 'Dona Reinaisya Naap',
  nama_panggilan: 'Dona',
  tempat_lahir: 'Biak',
  tanggal_lahir: '14 Desember 2006',
  email: 'donaacha06@gmail.com',
  telepon: '081227817572',
  universitas: 'Universitas Kristen Satya Wacana',
  fakultas: 'Teknologi Informasi',
  prodi: 'Sistem Informasi',
  semester: '',
  alamat: 'Biak',
  foto_url: '',
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[char]));
}

async function loadCollection(url, render) {
  try {
    const response = await fetch(url);
    const json = await response.json();
    render(json.data || []);
  } catch {
    render([]);
  }
}

function renderProfile(profile) {
  document.querySelector('#hero-content').innerHTML = `
    <h4>Portofolio Pribadi</h4>
    <h1>Halo, saya <span>${escapeHtml(profile.nama_panggilan)}</span></h1>
    <p>${escapeHtml(profile.prodi)} · ${escapeHtml(profile.fakultas)}<br>${escapeHtml(profile.universitas)}</p>
    <a href="#projects" class="btn">Jelajahi karya saya</a>
  `;

  document.querySelector('#about-text').innerHTML = `
    <h3>${escapeHtml(profile.nama_lengkap)}</h3>
    <p>Saya adalah mahasiswa ${escapeHtml(profile.prodi)} di ${escapeHtml(profile.universitas)}, Fakultas ${escapeHtml(profile.fakultas)}.</p>
    <p>Lahir di ${escapeHtml(profile.tempat_lahir)}, ${escapeHtml(profile.tanggal_lahir)}. Saya tertarik membangun pengalaman digital yang rapi, fungsional, dan bermakna.</p>
    <a href="#contact" class="btn">Mari terhubung</a>
  `;

  document.querySelector('#contact-email-display').innerHTML = `
    Tertarik untuk berkolaborasi? Hubungi Dona di <strong>${escapeHtml(profile.email)}</strong> atau ${escapeHtml(profile.telepon)}.
  `;

  const profilePhoto = document.querySelector('#profile-photo');
  const placeholder = document.querySelector('#photo-placeholder');

  if (profile.foto_url) {
    profilePhoto.src = profile.foto_url;
    profilePhoto.style.display = 'block';
    placeholder.style.display = 'none';
  } else {
    profilePhoto.style.display = 'none';
    placeholder.style.display = 'flex';
  }
}

function renderSkills(skills) {
  document.querySelector('#skills-container').innerHTML = skills.length
    ? skills.map((skill) => `
        <article class="skill-card">
          <i class="${escapeHtml(skill.icon_class || 'fas fa-sparkles')}"></i>
          <h4>${escapeHtml(skill.nama_skill)}</h4>
        </article>
      `).join('')
    : '<p class="empty-state">Keahlian akan segera ditampilkan.</p>';
}

function renderExperiences(experiences) {
  document.querySelector('#experience-container').innerHTML = experiences.length
    ? experiences.map((experience) => `
        <article class="timeline-item">
          <i class="timeline-dot"></i>
          <div class="timeline-content">
            <span class="timeline-date">${escapeHtml(experience.durasi)}</span>
            <h3>${escapeHtml(experience.posisi)}</h3>
            <h4>${escapeHtml(experience.perusahaan)}</h4>
            <p>${escapeHtml(experience.deskripsi || '')}</p>
          </div>
        </article>
      `).join('')
    : '<p class="empty-state">Pengalaman akan segera ditampilkan.</p>';
}

function renderProjects(projects) {
  document.querySelector('#projects-container').innerHTML = projects.length
    ? projects.map((project) => `
        <article class="project-card">
          <div class="project-img-wrapper">
            ${project.gambar_url
              ? `<img class="project-img" src="${escapeHtml(project.gambar_url)}" alt="${escapeHtml(project.judul)}">`
              : '<div class="project-img"></div>'}
            <div class="project-overlay">
              <h3 class="project-title-overlay">${escapeHtml(project.judul)}</h3>
            </div>
          </div>
          <div class="project-info">
            <p>${escapeHtml(project.deskripsi)}</p>
            ${project.link_project
              ? `<div class="project-links"><a target="_blank" href="${escapeHtml(project.link_project)}">Lihat proyek <i class="fas fa-arrow-right"></i></a></div>`
              : ''}
          </div>
        </article>
      `).join('')
    : '<p class="empty-state">Proyek akan segera ditampilkan.</p>';
}

function setupContactForm() {
  const contactForm = document.getElementById('contactForm');
  const sendButton = document.getElementById('sendBtn');
  const contactName = document.getElementById('contactName');
  const contactEmail = document.getElementById('contactEmail');
  const contactMessage = document.getElementById('contactMessage');

  if (!contactForm || !sendButton || !contactName || !contactEmail || !contactMessage) {
    return;
  }

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    sendButton.disabled = true;
    sendButton.textContent = 'Mengirim...';

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.value,
          email: contactEmail.value,
          message: contactMessage.value,
        }),
      });

      if (!response.ok) {
        throw new Error('Gagal mengirim pesan');
      }

      alert('Pesan berhasil dikirim.');
      contactForm.reset();
    } catch {
      alert('Pesan belum dapat dikirim. Silakan hubungi email Dona secara langsung.');
    } finally {
      sendButton.disabled = false;
      sendButton.textContent = 'Kirim Pesan';
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  document.querySelector('#current-year').textContent = new Date().getFullYear();

  const hamburger = document.querySelector('#hamburger');
  const navMenu = document.querySelector('#navMenu');
  const navbar = document.querySelector('#navbar');

  if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => navMenu.classList.toggle('active'));
  }

  if (navbar) {
    window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 10));
  }

  try {
    const response = await fetch('/api/main-profile');
    const result = await response.json();
    const profile = { ...profileFallback, ...(result.data || {}) };

    renderProfile(profile);
    renderSkills(profile.skills || []);
    renderExperiences(profile.experiences || []);
    renderProjects(profile.projects || []);
  } catch {
    renderProfile(profileFallback);
    await Promise.all([
      loadCollection('/api/skills', renderSkills),
      loadCollection('/api/experiences', renderExperiences),
      loadCollection('/api/projects', renderProjects),
    ]);
  }

  setupContactForm();
});
