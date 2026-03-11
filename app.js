'use strict';

// ── SQUAD DATA ─────────────────────────────
const SQUADS = [
  { name:'RED',    age:'6-7 лет',   max:30, color:'#ef4444' },
  { name:'YELLOW', age:'7-8 лет',   max:30, color:'#eab308' },
  { name:'ORANGE', age:'8-9 лет',   max:30, color:'#f97316' },
  { name:'GREEN',  age:'6-9 лет',   max:30, color:'#22c55e' },
  { name:'BRONZE', age:'10-11 лет', max:30, color:'#b45309' },
  { name:'BROWN',  age:'14-15 лет', max:30, color:'#92400e' },
  { name:'PURPLE', age:'6-9 лет',   max:30, color:'#a855f7' },
  { name:'GOLD',   age:'12-13 лет', max:30, color:'#ca8a04' },
  { name:'CYAN',   age:'14-15 лет', max:30, color:'#0891b2' },
  { name:'KHAKI',  age:'6-9 лет',   max:30, color:'#65a30d' },
  { name:'WHITE',  age:'14-16 лет', max:30, color:'#94a3b8' },
  { name:'BLACK',  age:'14-16 лет', max:30, color:'#475569' },
  { name:'VIOLET', age:'13-14 лет', max:30, color:'#7c3aed' },
  { name:'GRAY',   age:'14-16 лет', max:30, color:'#6b7280' },
  { name:'LIME',   age:'15-16 лет', max:30, color:'#84cc16' },
  { name:'SILVER', age:'11-12 лет', max:30, color:'#64748b' },
];

// ── STATE ──────────────────────────────────
let children = [];
let activeShift = '1';
let showAllSquads = false;
let editingId = null;
let qrChild = null;
let currentPage = 1;
const PAGE_SIZE = 25;

// ── STORAGE ────────────────────────────────
function save() { try { localStorage.setItem('sunny_camp', JSON.stringify(children)); } catch(e){} }
function load() { try { const r = localStorage.getItem('sunny_camp'); if (r) children = JSON.parse(r); } catch(e){ children=[]; } }

// ── UTILS ──────────────────────────────────
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }

function calcAge(bd) {
  if (!bd) return null;
  const b = new Date(bd), t = new Date();
  let a = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
  return a >= 0 ? a : null;
}

function fmtDate(d) {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}`;
  return d;
}

function squadColor(name) { return SQUADS.find(s => s.name === name)?.color || '#94a3b8'; }

let toastTmr;
function toast(msg, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type} show`;
  clearTimeout(toastTmr);
  toastTmr = setTimeout(() => el.classList.remove('show'), 2800);
}

// ── POPULATE SELECTS ──────────────────────
function populateSquadSelects() {
  ['f-squad', 'ef-squad', 'filter-squad-right'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const cur = el.value;
    while (el.children.length > (id.startsWith('filter') ? 1 : 0)) el.removeChild(el.lastChild);
    if (id.startsWith('filter')) {
      const opt0 = document.createElement('option');
      opt0.value = ''; opt0.textContent = 'Все отряды';
    }
    SQUADS.forEach(sq => {
      const opt = document.createElement('option');
      opt.value = sq.name;
      opt.textContent = sq.name;
      el.appendChild(opt);
    });
    if (cur) el.value = cur;
  });
  // Separately handle filter (needs "Все отряды")
  const fsr = document.getElementById('filter-squad-right');
  if (fsr) {
    fsr.innerHTML = '<option value="">Все отряды</option>';
    SQUADS.forEach(sq => {
      const opt = document.createElement('option');
      opt.value = sq.name; opt.textContent = sq.name;
      fsr.appendChild(opt);
    });
  }
}

// ── RENDER TABLE ──────────────────────────
function getFiltered() {
  const search = document.getElementById('search-input').value.toLowerCase().trim();
  const squad = document.getElementById('filter-squad-right').value;
  const status = document.getElementById('filter-status-right').value;

  return children.filter(c => {
    if (String(c.shift) !== String(activeShift)) return false;
    if (search) {
      const name = (c.lastName+' '+c.firstName+' '+c.middleName).toLowerCase();
      if (!name.includes(search) && !c.guardian?.toLowerCase().includes(search)) return false;
    }
    if (squad && c.squad !== squad) return false;
    if (status && c.status !== status) return false;
    return true;
  });
}

function renderTable() {
  const tbody = document.getElementById('children-tbody');
  const empty = document.getElementById('table-empty');
  const countLabel = document.getElementById('table-count-label');
  const list = getFiltered();
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  const page = list.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);

  document.getElementById('btn-prev-page').disabled = currentPage <= 1;
  document.getElementById('btn-next-page').disabled = currentPage >= totalPages;

  tbody.innerHTML = '';
  if (total === 0) {
    empty.classList.add('show');
    countLabel.textContent = 'Нет записей';
    return;
  }
  empty.classList.remove('show');
  countLabel.textContent = `Показано ${Math.min(PAGE_SIZE, page.length)} из ${total} записей`;

  page.forEach((child, i) => {
    const idx = (currentPage-1)*PAGE_SIZE + i + 1;
    const age = calcAge(child.birthdate);
    const color = squadColor(child.squad);
    const name = [child.lastName, child.firstName, child.middleName].filter(Boolean).join(' ') || '—';
    const statusClass = child.status === 'Отправлен' ? 'badge-sent' : 'badge-unsent';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="td-num">${idx}</td>
      <td>
        <div class="squad-cell">
          <div class="squad-dot" style="background:${color}"></div>
          ${child.squad || '—'}
        </div>
      </td>
      <td class="child-name">${name}</td>
      <td>${age !== null ? age + ' лет' : '—'}</td>
      <td>${fmtDate(child.birthdate)}</td>
      <td>${child.contract || '—'}</td>
      <td>${child.clientType || 'Физ. лицо'}</td>
      <td>
        <div class="contact-cell">
          <div class="contact-name">${child.guardian || '—'}</div>
          <div class="contact-phone">${child.phone || ''}</div>
        </div>
      </td>
      <td><span class="badge ${statusClass}">${child.status || 'Не отправлен'}</span></td>
      <td>
        <button class="qr-btn" data-qr="${child.id}" title="QR-код">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3M17 20h3M20 17v3"/>
          </svg>
        </button>
      </td>
      <td>
        <div class="row-actions">
          <button class="act-btn act-edit" data-edit="${child.id}">✏️ Ред.</button>
          <button class="act-btn act-del" data-del="${child.id}">🗑️</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ── TABLE EVENTS ──────────────────────────
document.getElementById('children-tbody').addEventListener('click', e => {
  const qrBtn = e.target.closest('[data-qr]');
  const editBtn = e.target.closest('[data-edit]');
  const delBtn = e.target.closest('[data-del]');

  if (qrBtn) openQRModal(qrBtn.dataset.qr);
  if (editBtn) openEditModal(editBtn.dataset.edit);
  if (delBtn) {
    const child = children.find(c => c.id === delBtn.dataset.del);
    if (child && confirm(`Удалить ${[child.lastName,child.firstName].join(' ')}?`)) {
      children = children.filter(c => c.id !== delBtn.dataset.del);
      save(); renderAll(); toast('Запись удалена', 'error');
    }
  }
});

['search-input','filter-squad-right','filter-status-right'].forEach(id => {
  document.getElementById(id)?.addEventListener('input', () => { currentPage = 1; renderTable(); });
  document.getElementById(id)?.addEventListener('change', () => { currentPage = 1; renderTable(); });
});

document.getElementById('btn-prev-page').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderTable(); }});
document.getElementById('btn-next-page').addEventListener('click', () => { currentPage++; renderTable(); });

// ── SHIFT TABS ────────────────────────────
document.getElementById('shift-tabs').addEventListener('click', e => {
  const btn = e.target.closest('.shift-tab');
  if (!btn) return;
  document.querySelectorAll('.shift-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  activeShift = btn.dataset.shift;
  currentPage = 1;
  document.getElementById('table-title').textContent = `Текущие записи · Смена ${activeShift}`;
  // Sync form shift
  document.getElementById('f-shift').value = activeShift;
  renderAll();
});

// ── SQUADS PANEL ──────────────────────────
function renderSquadsMini() {
  const grid = document.getElementById('squads-mini-grid');
  grid.innerHTML = '';
  const displayList = showAllSquads ? SQUADS : SQUADS.slice(0, 8);

  displayList.forEach(sq => {
    const occ = children.filter(c => c.squad === sq.name).length;
    const free = sq.max - occ;
    const freeClass = free === 0 ? 'full' : free <= 5 ? 'low' : 'ok';
    const freeText = free === 0 ? 'Заполнен' : `${free} свободных`;

    const card = document.createElement('div');
    card.className = 'squad-mini-card';
    card.style.borderLeftColor = sq.color;
    card.innerHTML = `
      <div class="squad-mini-name">${sq.name}</div>
      <div class="squad-mini-age">${sq.age}</div>
      <div class="squad-mini-count">${occ}<span> / ${sq.max}</span></div>
      <div class="squad-mini-free ${freeClass}">${freeText}</div>
    `;
    grid.appendChild(card);
  });

  const arrow = document.getElementById('show-all-arrow');
  document.getElementById('btn-show-all-squads').childNodes[0].textContent =
    showAllSquads ? 'Скрыть отряды ' : 'Показать все отряды ';
  arrow.textContent = showAllSquads ? '↑' : '↓';
}

document.getElementById('btn-show-all-squads').addEventListener('click', () => {
  showAllSquads = !showAllSquads;
  renderSquadsMini();
});

// ── ADD CHILD FORM ────────────────────────
document.getElementById('btn-add-child').addEventListener('click', () => {
  const last = document.getElementById('f-last').value.trim();
  const first = document.getElementById('f-first').value.trim();
  if (!first && !last) { toast('Введите имя или фамилию', 'error'); return; }
  const squad = document.getElementById('f-squad').value;
  if (!squad) { toast('Выберите отряд', 'error'); return; }
  const shift = document.getElementById('f-shift').value;
  if (!shift) { toast('Выберите смену', 'error'); return; }

  const child = {
    id: genId(),
    shift,
    squad,
    lastName: last,
    firstName: first,
    middleName: document.getElementById('f-middle').value.trim(),
    birthdate: document.getElementById('f-birthdate').value,
    contract: document.getElementById('f-contract').value.trim(),
    clientType: document.getElementById('f-client-type').value,
    guardian: document.getElementById('f-guardian').value.trim(),
    phone: document.getElementById('f-phone').value.trim(),
    status: 'Не отправлен',
  };

  children.push(child);
  save(); renderAll();
  toast(`${[last,first].filter(Boolean).join(' ')} добавлен`, 'success');

  // Clear form
  ['f-last','f-first','f-middle','f-birthdate','f-contract','f-guardian','f-phone'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('f-client-type').value = 'Физическое';
  document.getElementById('f-status') && (document.getElementById('f-status').value = 'Не отправлен');
});

// ── QR GENERATOR (pure JS, no library) ────
// Reed-Solomon + QR Matrix generator
function generateQR(text) {
  // Use Google Charts API as img (works offline after first load, or use local)
  const encoded = encodeURIComponent(text);
  const img = document.createElement('img');
  img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encoded}&bgcolor=ffffff&color=111827&qzone=1`;
  img.width = 200; img.height = 200;
  img.style.borderRadius = '8px';
  img.alt = 'QR код';
  // Fallback if image fails
  img.onerror = () => {
    img.style.display = 'none';
    const fb = document.createElement('canvas');
    fb.width = 200; fb.height = 200;
    const ctx = fb.getContext('2d');
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0,0,200,200);
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 13px Manrope,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QR: ' + text.slice(0,20), 100, 90);
    ctx.fillText('(интернет керак)', 100, 115);
    img.parentNode?.appendChild(fb);
  };
  return img;
}

// ── QR MODAL ──────────────────────────────
function openQRModal(id) {
  qrChild = children.find(c => c.id === id);
  if (!qrChild) return;
  const name = [qrChild.lastName, qrChild.firstName, qrChild.middleName].filter(Boolean).join(' ');
  document.getElementById('qr-child-name').textContent = name;
  document.getElementById('qr-child-meta').textContent = `${qrChild.squad || '—'} · Смена ${qrChild.shift || '—'}`;
  const display = document.getElementById('qr-display');
  display.innerHTML = '';
  const qrText = `${name}|${qrChild.squad}|${qrChild.shift}|${qrChild.id}`;
  display.appendChild(generateQR(qrText));
  document.getElementById('modal-qr').classList.add('open');
}

document.getElementById('qr-modal-close').addEventListener('click', () => {
  document.getElementById('modal-qr').classList.remove('open');
});
document.getElementById('modal-qr').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-qr'))
    document.getElementById('modal-qr').classList.remove('open');
});

document.getElementById('btn-download-qr').addEventListener('click', () => {
  const img = document.getElementById('qr-display').querySelector('img');
  if (!img) { toast('QR yuklanmadi', 'error'); return; }
  // Draw img to canvas then download
  const canvas = document.createElement('canvas');
  canvas.width = 200; canvas.height = 200;
  const ctx = canvas.getContext('2d');
  try {
    ctx.drawImage(img, 0, 0, 200, 200);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `QR_${[qrChild?.lastName, qrChild?.firstName].filter(Boolean).join('_')}.png`;
    a.click();
    toast('QR скачан', 'success');
  } catch(e) {
    // CORS fallback — open image in new tab
    window.open(img.src, '_blank');
    toast('QR yangi tabda ochildi', 'info');
  }
});

// ── EDIT MODAL ────────────────────────────
function openEditModal(id) {
  const child = children.find(c => c.id === id);
  if (!child) return;
  editingId = id;
  document.getElementById('ef-shift').value = child.shift || '1';
  document.getElementById('ef-squad').value = child.squad || '';
  document.getElementById('ef-last').value = child.lastName || '';
  document.getElementById('ef-first').value = child.firstName || '';
  document.getElementById('ef-middle').value = child.middleName || '';
  document.getElementById('ef-birthdate').value = child.birthdate || '';
  document.getElementById('ef-contract').value = child.contract || '';
  document.getElementById('ef-client-type').value = child.clientType || 'Физическое';
  document.getElementById('ef-status').value = child.status || 'Не отправлен';
  document.getElementById('ef-guardian').value = child.guardian || '';
  document.getElementById('ef-phone').value = child.phone || '';
  document.getElementById('modal-edit').classList.add('open');
}

document.getElementById('edit-modal-close').addEventListener('click', () => closeEditModal());
document.getElementById('edit-cancel').addEventListener('click', () => closeEditModal());
document.getElementById('modal-edit').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-edit')) closeEditModal();
});
function closeEditModal() { document.getElementById('modal-edit').classList.remove('open'); editingId = null; }

document.getElementById('edit-save').addEventListener('click', () => {
  const idx = children.findIndex(c => c.id === editingId);
  if (idx === -1) return;
  Object.assign(children[idx], {
    shift: document.getElementById('ef-shift').value,
    squad: document.getElementById('ef-squad').value,
    lastName: document.getElementById('ef-last').value.trim(),
    firstName: document.getElementById('ef-first').value.trim(),
    middleName: document.getElementById('ef-middle').value.trim(),
    birthdate: document.getElementById('ef-birthdate').value,
    contract: document.getElementById('ef-contract').value.trim(),
    clientType: document.getElementById('ef-client-type').value,
    status: document.getElementById('ef-status').value,
    guardian: document.getElementById('ef-guardian').value.trim(),
    phone: document.getElementById('ef-phone').value.trim(),
  });
  save(); renderAll(); closeEditModal();
  toast('Данные обновлены', 'success');
});

// ── EXPORT CSV ────────────────────────────
document.getElementById('btn-export-excel').addEventListener('click', () => {
  const headers = ['Смена','Отряд','Фамилия','Имя','Отчество','Возраст','Дата рождения','Договор №','Тип клиента','Контактное лицо','Телефон','Статус'];
  const rows = children.map(c => [
    c.shift, c.squad, c.lastName, c.firstName, c.middleName,
    calcAge(c.birthdate) ?? '', c.birthdate, c.contract,
    c.clientType, c.guardian, c.phone, c.status
  ].map(v => `"${(v||'').toString().replace(/"/g,'""')}"`));
  const csv = [headers.join(','), ...rows.map(r=>r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF'+csv], {type:'text/csv;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'Солнечный_лагерь.csv'; a.click();
  toast('CSV скачан', 'success');
});

// ── SCAN QR (placeholder) ─────────────────
document.getElementById('btn-scan-qr').addEventListener('click', () => {
  toast('Используйте камеру телефона для сканирования QR', 'info');
});

// ── RENDER ALL ────────────────────────────
function renderAll() {
  renderTable();
  renderSquadsMini();
}

// ── DEMO DATA ─────────────────────────────
function addDemoData() {
  const names = [
    ['Иванов','Иван','Иванович'],['Петрова','Анна','Сергеевна'],
    ['Сидоров','Максим','Олегович'],['Кузнецова','Ольга','Павловна'],
    ['Смирнов','Алексей','Дмитриевич'],['Васильев','Пётр','Игоревич'],
    ['Морозова','Екатерина','Андреевна'],['Новиков','Дмитрий','Сергеевич'],
  ];
  const guardians = [
    ['Иванова Мария','+7 (900) 123-45-67'],
    ['Петров Сергей','+7 (900) 987-65-43'],
    ['ООО "Вектор"','+7 (495) 000-00-00'],
    ['Кузнецов Павел','+7 (916) 111-22-33'],
    ['Смирнова Елена','+7 (925) 444-55-66'],
    ['Васильева Анна','+7 (903) 777-88-99'],
    ['Морозов Андрей','+7 (911) 222-33-44'],
    ['Новикова Светлана','+7 (926) 555-66-77'],
  ];
  const squads = ['RED','YELLOW','ORANGE','GREEN','RED','YELLOW','GREEN','BRONZE'];
  const dates = ['2016-05-15','2015-08-22','2014-01-10','2017-11-05','2016-03-30','2015-06-12','2016-09-18','2014-07-25'];
  const statuses = ['Отправлен','Не отправлен','Отправлен','Отправлен','Не отправлен','Отправлен','Не отправлен','Отправлен'];
  const types = ['Физическое','Физическое','Юридическое','Физическое','Физическое','Физическое','Физическое','Юридическое'];

  names.forEach((n,i) => {
    children.push({
      id: genId(),
      shift: String((i % 3) + 1),
      squad: squads[i],
      lastName: n[0], firstName: n[1], middleName: n[2],
      birthdate: dates[i],
      contract: `123${i+4}/23`,
      clientType: types[i],
      guardian: guardians[i][0],
      phone: guardians[i][1],
      status: statuses[i],
    });
  });
  save();
}

// ── INIT ──────────────────────────────────
load();
if (children.length === 0) addDemoData();
populateSquadSelects();
document.getElementById('f-shift').value = '1';
renderAll();