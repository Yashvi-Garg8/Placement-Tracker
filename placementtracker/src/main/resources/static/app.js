const API = '/api/applications';

async function fetchApplications() {
  const search = document.getElementById('searchInput').value;
  const status = document.getElementById('statusFilter').value;
  let url = API;
  if (status) url += `?status=${status}`;
  else if (search) url += `?search=${search}`;

  const res = await fetch(url);
  const data = await res.json();
  renderTable(data);
  fetchSummary();
}

function renderTable(apps) {
  const tbody = document.getElementById('appBody');
  const empty = document.getElementById('emptyMsg');
  tbody.innerHTML = '';
  empty.style.display = apps.length === 0 ? 'block' : 'none';

  apps.forEach(app => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${app.company}</strong></td>
      <td>${app.role}</td>
      <td><span class="badge badge-${app.status}">${app.status}</span></td>
      <td>${app.appliedDate || '—'}</td>
      <td>${app.jobLink ? `<a href="${app.jobLink}" target="_blank">View</a>` : '—'}</td>
      <td>${app.notes || '—'}</td>
      <td class="action-btns">
        <button class="btn-edit" onclick='openEdit(${JSON.stringify(app)})'>Edit</button>
        <button class="btn-delete" onclick="deleteApp('${app.id}')">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

async function fetchSummary() {
  const res = await fetch(`${API}/summary`);
  const data = await res.json();
  const order = ['Applied','OA','Interview','Offer','Rejected'];
  const container = document.getElementById('summary');
  container.innerHTML = order.map(s => `
    <div class="card">
      <div class="count">${data[s] || 0}</div>
      <div class="label">${s}</div>
    </div>`).join('');
}

function openModal() {
  document.getElementById('modalTitle').textContent = 'Add Application';
  document.getElementById('appId').value = '';
  ['company','role','jobLink','notes'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('status').value = 'Applied';
  document.getElementById('appliedDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('modalOverlay').classList.add('active');
}

function openEdit(app) {
  document.getElementById('modalTitle').textContent = 'Edit Application';
  document.getElementById('appId').value = app.id;
  document.getElementById('company').value = app.company;
  document.getElementById('role').value = app.role;
  document.getElementById('status').value = app.status;
  document.getElementById('appliedDate').value = app.appliedDate || '';
  document.getElementById('jobLink').value = app.jobLink || '';
  document.getElementById('notes').value = app.notes || '';
  document.getElementById('modalOverlay').classList.add('active');
}

function closeModal(e) {
  if (!e || e.target.id === 'modalOverlay')
    document.getElementById('modalOverlay').classList.remove('active');
}

async function saveApplication() {
  const id = document.getElementById('appId').value;
  const company = document.getElementById('company').value.trim();
  const role = document.getElementById('role').value.trim();
  if (!company || !role) { alert('Company and Role are required.'); return; }

  const payload = {
    company, role,
    status: document.getElementById('status').value,
    appliedDate: document.getElementById('appliedDate').value || null,
    jobLink: document.getElementById('jobLink').value || null,
    notes: document.getElementById('notes').value || null,
  };

  const res = await fetch(id ? `${API}/${id}` : API, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) { closeModal(); fetchApplications(); }
}

async function deleteApp(id) {
  if (!confirm('Delete this application?')) return;
  await fetch(`${API}/${id}`, { method: 'DELETE' });
  fetchApplications();
}

fetchApplications();