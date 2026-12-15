const SESSION_KEY = 'simrs_igd_session';
const QUEUE_KEY = 'simrs_igd_antrian';
const ACTIVE_QUEUE_KEY = 'simrs_igd_aktif';
const pagePath = window.location.pathname.replace(/\\/g, '/');
const appRoot = pagePath.includes('/frontend/') ? '../' : '';

function readStorage(storage, key, fallback) {
  try {
    const value = storage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error(`Gagal membaca data ${key}.`, error);
    return fallback;
  }
}

function writeStorage(storage, key, value) {
  storage.setItem(key, JSON.stringify(value));
}

const SIMRSIGD = {
  getSession() {
    return readStorage(sessionStorage, SESSION_KEY, null) || readStorage(localStorage, SESSION_KEY, null);
  },
  setSession(username, remember) {
    const session = { username, loginAt: new Date().toISOString() };
    const storage = remember ? localStorage : sessionStorage;
    writeStorage(storage, SESSION_KEY, session);
    (remember ? sessionStorage : localStorage).removeItem(SESSION_KEY);
  },
  logout() {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    window.location.replace(`${appRoot}login.html`);
  },
  getQueue() {
    const queue = readStorage(localStorage, QUEUE_KEY, []);
    return Array.isArray(queue) ? queue : [];
  },
  saveQueue(queue) {
    writeStorage(localStorage, QUEUE_KEY, queue);
  },
  getActiveQueue() {
    return readStorage(localStorage, ACTIVE_QUEUE_KEY, null);
  },
  setActiveQueue(record) {
    writeStorage(localStorage, ACTIVE_QUEUE_KEY, record);
  },
};

window.SIMRSIGD = SIMRSIGD;

const pageName = window.location.pathname.split('/').pop() || 'index.html';
const isLoginPage = pageName.toLowerCase() === 'login.html';
const isIndexPage = pageName.toLowerCase() === 'index.html' && !pagePath.includes('/frontend/');
const session = SIMRSIGD.getSession();

if (isIndexPage) {
  window.location.replace(session ? `${appRoot}coba%20baru%20lagi.html` : `${appRoot}login.html`);
} else if (!isLoginPage && !session) {
  window.location.replace(`${appRoot}login.html`);
} else if (isLoginPage && session) {
  window.location.replace(`${appRoot}coba%20baru%20lagi.html`);
}

function addSharedSessionControls() {
  if (!session || isLoginPage) return;

  document.querySelectorAll('[data-simrs-user]').forEach((element) => {
    element.textContent = session.username;
  });

  document.querySelectorAll('[data-logout]').forEach((button) => {
    button.addEventListener('click', SIMRSIGD.logout);
  });

  const nav = document.querySelector('nav[aria-label*="Navigasi"], nav.global-nav');
  if (nav && !nav.querySelector('[data-logout]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.logout = '';
    button.className = 'shared-logout';
    button.textContent = 'Keluar';
    button.addEventListener('click', SIMRSIGD.logout);
    nav.append(button);
  }
}

addSharedSessionControls();

const patients = [
  { name: 'Tn. Budiman K.', mrn: '01-24-55', age: '58 th', triage: 'P0', triageLabel: 'Meninggal / DOA', doctor: 'dr. Anton', consultant: 'dr. Joko, Sp.P', timeIn: '24/11 20:15', timeOut: '24/11 20:45', los: '30m', diagnosis: 'Henti Jantung (DOA)', flow: 'Kamar Jenazah', flowKey: 'pulang', issue: '—' },
  { name: 'An. Ahmad R.', mrn: '01-23-45', age: '12 th', triage: 'P1', triageLabel: 'Resusitasi', doctor: 'dr. Andi', consultant: 'dr. Budi, Sp.An', timeIn: '24/11 20:15', timeOut: '—', los: '22j 15m', diagnosis: 'Syok Sepsis + Pneumonia', flow: 'MRS → Ruang Transit', flowKey: 'transit', issue: 'Bed Rawat Inap Penuh' },
  { name: 'Ny. Siti A.', mrn: '01-24-12', age: '42 th', triage: 'P2', triageLabel: 'Urgent', doctor: 'dr. Cynthia', consultant: 'dr. Jaka, Sp.An', timeIn: '24/11 21:00', timeOut: '25/11 02:30', los: '5j 30m', diagnosis: 'Appendicitis Akut Cito', flow: 'OK IGD / Kamar Bersalin', flowKey: 'rawat', issue: '—' },
  { name: 'Ny. Rina W.', mrn: '01-25-01', age: '31 th', triage: 'P3', triageLabel: 'Non-Urgent', doctor: 'dr. Dian', consultant: '—', timeIn: '25/11 02:00', timeOut: '—', los: '4j 30m', diagnosis: 'Observation Febris', flow: 'Ruang Observasi', flowKey: 'observasi', issue: '—' },
  { name: 'Tn. Yusuf M.', mrn: '01-25-08', age: '67 th', triage: 'P2', triageLabel: 'Urgent', doctor: 'dr. Anton', consultant: 'dr. Rani, Sp.PD', timeIn: '25/11 03:10', timeOut: '—', los: '3j 20m', diagnosis: 'Eksaserbasi Asma', flow: 'Ruang Transit', flowKey: 'transit', issue: 'Menunggu hasil lab' },
  { name: 'Ny. Maya P.', mrn: '01-25-11', age: '26 th', triage: 'P3', triageLabel: 'Non-Urgent', doctor: 'dr. Dian', consultant: '—', timeIn: '25/11 05:40', timeOut: '06:20', los: '40m', diagnosis: 'Gastritis Akut', flow: 'Pulang', flowKey: 'pulang', issue: '—' }
];

const patientRows = document.querySelector('#patient-rows');
const searchInput = document.querySelector('#search-input');
const triageFilter = document.querySelector('#triage-filter');
const flowFilter = document.querySelector('#flow-filter');
const doctorFilter = document.querySelector('#doctor-filter');
const emptyState = document.querySelector('#empty-state');
const visibleCount = document.querySelector('#visible-count');
let toastTimer;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function renderPatients() {
  if (!patientRows) return;
  const query = searchInput.value.trim().toLocaleLowerCase('id');
  const selectedTriage = triageFilter.value;
  const selectedFlow = flowFilter.value;
  const selectedDoctor = doctorFilter.value;
  const filtered = patients.filter((patient) => {
    const matchesText = `${patient.name} ${patient.mrn} ${patient.diagnosis}`.toLocaleLowerCase('id').includes(query);
    const matchesTriage = selectedTriage === 'all' || patient.triage === selectedTriage;
    const matchesFlow = selectedFlow === 'all' || patient.flowKey === selectedFlow;
    const matchesDoctor = selectedDoctor === 'all' || patient.doctor.toLocaleLowerCase('id').includes(selectedDoctor);
    return matchesText && matchesTriage && matchesFlow && matchesDoctor;
  });

  patientRows.innerHTML = filtered.map((patient, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(patient.name)}<br><span class="muted-cell">${escapeHtml(patient.mrn)} · ${escapeHtml(patient.age)}</span></td>
      <td><span class="triage-pill"><i class="triage-dot ${patient.triage.toLowerCase()}"></i>${patient.triage} <span>(${escapeHtml(patient.triageLabel)})</span></span></td>
      <td>${escapeHtml(patient.doctor)}<br><span class="muted-cell">Konsul: ${escapeHtml(patient.consultant)}</span></td>
      <td>${escapeHtml(patient.timeIn)}<br><span class="muted-cell">${escapeHtml(patient.timeOut)}</span></td>
      <td class="${patient.los.includes('j') ? 'los-warning' : ''}">${escapeHtml(patient.los)}</td>
      <td>${escapeHtml(patient.diagnosis)}</td>
      <td>${escapeHtml(patient.flow)}</td>
      <td>${escapeHtml(patient.issue)}</td>
      <td><div class="action-group"><button class="button button-detail" type="button" data-patient-action="Detail" data-patient="${escapeHtml(patient.mrn)}">Detail</button><button class="button button-edit" type="button" data-patient-action="Edit" data-patient="${escapeHtml(patient.mrn)}">Edit</button></div></td>
    </tr>`).join('');

  emptyState.hidden = filtered.length > 0;
  visibleCount.textContent = `Menampilkan ${filtered.length} dari ${patients.length} pasien contoh`;
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2800);
}

if (patientRows) {
  [searchInput, triageFilter, flowFilter, doctorFilter].forEach((control) => {
    control.addEventListener(control === searchInput ? 'input' : 'change', renderPatients);
  });
  renderPatients();

  document.querySelector('#download-button').addEventListener('click', () => {
    const headers = ['Nama', 'No. RM', 'Usia', 'Triase', 'DPJP', 'Diagnosis', 'Alur/Disposisi', 'Kendala'];
    const rows = patients.map((patient) => [patient.name, patient.mrn, patient.age, patient.triage, patient.doctor, patient.diagnosis, patient.flow, patient.issue]);
    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const file = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'morning-report-igd.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('File CSV berhasil diunduh.');
  });

  const triageDialog = document.querySelector('#triage-dialog');
  document.querySelector('[data-open-triage]').addEventListener('click', () => triageDialog.showModal());
  document.querySelectorAll('[data-close-dialog]').forEach((button) => button.addEventListener('click', () => triageDialog.close()));
  document.querySelector('#triage-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    patients.unshift({
      name: formData.get('name'), mrn: formData.get('mrn'), age: formData.get('age'), triage: formData.get('triage'),
      triageLabel: 'Baru', doctor: formData.get('doctor'), consultant: '—', timeIn: '25/11 07:00', timeOut: '—',
      los: '0m', diagnosis: formData.get('diagnosis'), flow: 'Belum ditentukan', flowKey: 'observasi', issue: '—'
    });
    event.currentTarget.reset();
    triageDialog.close();
    renderPatients();
    showToast('Pasien contoh berhasil ditambahkan ke tabel.');
  });

  patientRows.addEventListener('click', (event) => {
    const button = event.target.closest('[data-patient-action]');
    if (button) showToast(`${button.dataset.patientAction} pasien ${button.dataset.patient} · fitur demo`);
  });

  const presentationButton = document.querySelector('#presentation-button');
  presentationButton.addEventListener('click', async () => {
    const enabled = document.body.classList.toggle('presentation-mode');
    presentationButton.setAttribute('aria-pressed', String(enabled));
    presentationButton.innerHTML = enabled ? '<span aria-hidden="true">⛶</span> Keluar presentasi' : '<span aria-hidden="true">⛶</span> Presentasi';
    if (enabled && document.documentElement.requestFullscreen) {
      try { await document.documentElement.requestFullscreen(); } catch { showToast('Mode presentasi aktif.'); }
    } else if (!enabled && document.fullscreenElement) {
      await document.exitFullscreen();
    }
  });

}

const loginForm = document.querySelector('#login-form');
if (loginForm) {
  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const message = document.querySelector('#login-message');
    if (!loginForm.reportValidity()) return;
    message.textContent = '';
    const username = document.querySelector('#email').value.trim();
    const remember = loginForm.elements.remember.checked;
    SIMRSIGD.setSession(username, remember);
    window.location.href = `${appRoot}coba%20baru%20lagi.html`;
  });

  document.querySelector('[data-password-toggle]').addEventListener('click', (event) => {
    const password = document.querySelector('#password');
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    event.currentTarget.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    event.currentTarget.setAttribute('title', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  });

  document.querySelector('#help-link').addEventListener('click', (event) => {
    event.preventDefault();
    document.querySelector('#login-message').textContent = 'Hubungi administrator sistem rumah sakit untuk bantuan akses.';
  });
}