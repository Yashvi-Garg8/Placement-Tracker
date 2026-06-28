// Common API Endpoints
const API_BASE = '/api/applications';
const API_AUTH = '/api/auth';

// State management
let activeStatusFilter = '';
let searchTimeout = null;

// Page Detection & Routing
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('authForm')) {
    initAuthPage();
  } else if (document.getElementById('appTable')) {
    initDashboardPage();
  } else if (document.getElementById('statusBarChart')) {
    initAnalyticsPage();
  }
});

// Toast System
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✓' : 'ℹ'}</span> ${message}`;
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

function createToastContainer() {
  const container = document.createElement('div');
  container.id = 'toastContainer';
  container.className = 'toast-container';
  document.body.appendChild(container);
  return container;
}

// ----------------------------------------------------
// 1. Authentication Page Logic (login.html)
// ----------------------------------------------------
let isRegisterMode = false;

function initAuthPage() {
  // Ensure starting clean
  isRegisterMode = false;
  toggleAuthUI();
}

function toggleAuthMode() {
  isRegisterMode = !isRegisterMode;
  toggleAuthUI();
}

function toggleAuthUI() {
  const title = document.getElementById('authTitle');
  const subtitle = document.getElementById('authSubtitle');
  const nameGroup = document.getElementById('nameGroup');
  const submitBtn = document.getElementById('authSubmitBtn');
  const toggleText = document.getElementById('toggleAuthText');
  const errorMsg = document.getElementById('authError');

  errorMsg.style.display = 'none';

  if (isRegisterMode) {
    title.textContent = 'Create Account';
    subtitle.textContent = 'Sign up to start tracking your applications';
    nameGroup.style.display = 'flex';
    document.getElementById('nameInput').setAttribute('required', 'true');
    submitBtn.textContent = 'Register';
    toggleText.innerHTML = 'Already have an account? <span onclick="toggleAuthMode()">Sign in</span>';
  } else {
    title.textContent = 'Welcome Back';
    subtitle.textContent = 'Please enter your credentials to access your tracker';
    nameGroup.style.display = 'none';
    document.getElementById('nameInput').removeAttribute('required');
    submitBtn.textContent = 'Sign In';
    toggleText.innerHTML = 'Don\'t have an account? <span onclick="toggleAuthMode()">Sign up</span>';
  }
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const email = document.getElementById('emailInput').value.trim();
  const password = document.getElementById('passwordInput').value;
  const errorMsg = document.getElementById('authError');
  
  errorMsg.style.display = 'none';

  if (isRegisterMode) {
    const name = document.getElementById('nameInput').value.trim();
    try {
      const res = await fetch(`${API_AUTH}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name })
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Registration successful! Please sign in.');
        isRegisterMode = false;
        toggleAuthUI();
        document.getElementById('passwordInput').value = '';
      } else {
        errorMsg.textContent = data.error || 'Registration failed.';
        errorMsg.style.display = 'block';
      }
    } catch (e) {
      errorMsg.textContent = 'Connection error.';
      errorMsg.style.display = 'block';
    }
  } else {
    try {
      const res = await fetch(`${API_AUTH}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        window.location.href = '/dashboard.html';
      } else {
        errorMsg.textContent = data.error || 'Invalid credentials.';
        errorMsg.style.display = 'block';
      }
    } catch (e) {
      errorMsg.textContent = 'Connection error.';
      errorMsg.style.display = 'block';
    }
  }
}

function handleGoogleLogin() {
  window.location.href = '/oauth2/authorization/google';
}

// ----------------------------------------------------
// 2. Profile Hydration for Secured Pages
// ----------------------------------------------------
async function hydrateUserProfile() {
  try {
    const res = await fetch(`${API_AUTH}/me`);
    if (!res.ok) {
      window.location.href = '/login.html';
      return null;
    }
    const user = await res.json();
    document.getElementById('userName').textContent = user.name || 'User';
    document.getElementById('userEmail').textContent = user.email || '';
    
    // Set Avatar Initials
    const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'U';
    document.getElementById('userAvatar').textContent = initials;
    return user;
  } catch (e) {
    window.location.href = '/login.html';
    return null;
  }
}

async function handleLogout() {
  await fetch(`${API_AUTH}/logout`, { method: 'POST' });
  window.location.href = '/login.html';
}

// ----------------------------------------------------
// 3. Dashboard Logic (dashboard.html)
// ----------------------------------------------------
let allApplications = [];

async function initDashboardPage() {
  const authenticated = await hydrateUserProfile();
  if (!authenticated) return;

  fetchApplications();
}

async function fetchApplications() {
  const search = document.getElementById('searchInput').value;
  const sort = document.getElementById('sortSelect').value;
  
  let url = `${API_BASE}?sort=${sort}`;
  if (activeStatusFilter) url += `&status=${activeStatusFilter}`;
  if (search) url += `&search=${encodeURIComponent(search)}`;

  try {
    const res = await fetch(url);
    if (res.status === 401) {
      window.location.href = '/login.html';
      return;
    }
    allApplications = await res.json();
    renderTable(allApplications);
    updateSummaryCards();
  } catch (e) {
    showToast('Failed to fetch applications', 'error');
  }
}

function renderTable(apps) {
  const tbody = document.getElementById('appBody');
  const empty = document.getElementById('emptyMsg');
  tbody.innerHTML = '';
  
  if (apps.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  apps.forEach(app => {
    const tr = document.createElement('tr');
    
    // Formatting applied date
    const formattedAppliedDate = app.appliedDate ? app.appliedDate : '—';
    
    // Formatting deadline with color coding
    let deadlineBadgeHtml = '—';
    if (app.deadline) {
      const urgency = getDeadlineUrgency(app.deadline);
      deadlineBadgeHtml = `<span class="badge-urgency urgency-${urgency.color}">${app.deadline}</span>`;
    }

    // Determine Stage progress button
    let progressBtnHtml = '—';
    const nextStatus = getNextStatus(app.status);
    if (nextStatus) {
      progressBtnHtml = `<button class="stage-btn" onclick="moveStage('${app.id}', '${nextStatus}')">Move to ${nextStatus}</button>`;
    }

    // Row layout mapping columns
    tr.innerHTML = `
      <td data-label="Company"><strong>${app.company}</strong></td>
      <td data-label="Role">${app.role}</td>
      <td data-label="Status"><span class="badge badge-${app.status}">${app.status}</span></td>
      <td data-label="Applied Date">${formattedAppliedDate}</td>
      <td data-label="Deadline">${deadlineBadgeHtml}</td>
      <td data-label="Job Link">${app.jobLink ? `<a href="${app.jobLink}" target="_blank">Link</a>` : '—'}</td>
      <td data-label="Notes" style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${app.notes || ''}">${app.notes || '—'}</td>
      <td data-label="Stage Progress">${progressBtnHtml}</td>
      <td data-label="Actions" class="action-btns">
        <button class="btn-icon" onclick='openEdit(${JSON.stringify(app)})' title="Edit">
            ✏️
        </button>
        <button class="btn-icon" onclick="deleteApp('${app.id}')" title="Delete" style="color:red;">
            🗑️
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function getDeadlineUrgency(deadlineStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const deadline = new Date(deadlineStr);
  deadline.setHours(0, 0, 0, 0);

  const diffTime = deadline - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 3) {
    return { color: 'red', label: 'Urgent' };
  } else if (diffDays <= 7) {
    return { color: 'yellow', label: 'Approaching' };
  } else {
    return { color: 'gray', label: 'Safe' };
  }
}

function getNextStatus(currentStatus) {
  switch (currentStatus) {
    case 'Applied': return 'OA';
    case 'OA': return 'Interview';
    case 'Interview': return 'Offer';
    default: return null;
  }
}

async function updateSummaryCards() {
  try {
    const res = await fetch(`${API_BASE}/summary`);
    if (!res.ok) return;
    const data = await res.json();
    
    // Update individual values
    ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'].forEach(status => {
      const el = document.getElementById(`count-${status}`);
      if (el) {
        el.textContent = data[status] || 0;
      }
    });
  } catch (e) {
    console.error('Failed to load summary counts', e);
  }
}

// Search and Sorting handlers
function handleSearchInput() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    fetchApplications();
  }, 300);
}

function handleSortSelect() {
  fetchApplications();
}

// Filter triggers
function toggleStatusFilter(status) {
  const cards = document.querySelectorAll('.summary-card');
  const badge = document.getElementById('activeFilterBadge');
  const val = document.getElementById('filterValue');

  cards.forEach(card => {
    if (card.getAttribute('data-status') === status) {
      if (activeStatusFilter === status) {
        // Clear filter
        activeStatusFilter = '';
        card.classList.remove('active-filter');
        badge.style.display = 'none';
      } else {
        activeStatusFilter = status;
        card.classList.add('active-filter');
        badge.style.display = 'inline-flex';
        val.textContent = status;
      }
    } else {
      card.classList.remove('active-filter');
    }
  });

  fetchApplications();
}

function clearStatusFilter() {
  activeStatusFilter = '';
  document.querySelectorAll('.summary-card').forEach(c => c.classList.remove('active-filter'));
  document.getElementById('activeFilterBadge').style.display = 'none';
  fetchApplications();
}

// Modal open/close
function openModal() {
  document.getElementById('modalTitle').textContent = 'Add Application';
  document.getElementById('appId').value = '';
  ['company', 'role', 'jobLink', 'notes', 'deadline'].forEach(id => document.getElementById(id).value = '');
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
  document.getElementById('deadline').value = app.deadline || '';
  document.getElementById('jobLink').value = app.jobLink || '';
  document.getElementById('notes').value = app.notes || '';
  document.getElementById('modalOverlay').classList.add('active');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

function handleModalOverlayClick(event) {
  if (event.target.id === 'modalOverlay') {
    closeModal();
  }
}

// Add/Edit Save Application
async function saveApplication() {
  const id = document.getElementById('appId').value;
  const company = document.getElementById('company').value.trim();
  const role = document.getElementById('role').value.trim();
  const status = document.getElementById('status').value;
  const appliedDate = document.getElementById('appliedDate').value || null;
  const deadline = document.getElementById('deadline').value || null;
  const jobLink = document.getElementById('jobLink').value.trim() || null;
  const notes = document.getElementById('notes').value.trim() || null;

  if (!company || !role) {
    showToast('Company and Role are required fields.', 'error');
    return;
  }

  const payload = { company, role, status, appliedDate, deadline, jobLink, notes };

  try {
    const url = id ? `${API_BASE}/${id}` : API_BASE;
    const res = await fetch(url, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (res.ok) {
      showToast(id ? 'Application updated successfully' : 'Application added successfully');
      closeModal();
      fetchApplications();
    } else {
      showToast(data.error || 'Failed to save application', 'error');
    }
  } catch (e) {
    showToast('Connection error', 'error');
  }
}

// Progress Stage
async function moveStage(id, targetStatus) {
  const app = allApplications.find(a => a.id === id);
  if (!app) return;

  const payload = {
    ...app,
    status: targetStatus
  };

  try {
    const res = await fetch(`${API_BASE}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (res.ok) {
      showToast(`Status updated to ${targetStatus}`);
      fetchApplications();
    } else {
      const data = await res.json();
      showToast(data.error || 'Failed to update status', 'error');
    }
  } catch (e) {
    showToast('Connection error', 'error');
  }
}

// Delete Application
async function deleteApp(id) {
  if (!confirm('Are you sure you want to delete this application?')) return;

  try {
    const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Application deleted successfully');
      fetchApplications();
    } else {
      showToast('Failed to delete application', 'error');
    }
  } catch (e) {
    showToast('Connection error', 'error');
  }
}

// Export CSV
function exportCsv() {
  const search = document.getElementById('searchInput').value;
  const sort = document.getElementById('sortSelect').value;
  
  let downloadUrl = `${API_BASE}/export?sort=${sort}`;
  if (activeStatusFilter) downloadUrl += `&status=${activeStatusFilter}`;
  if (search) downloadUrl += `&search=${encodeURIComponent(search)}`;

  window.location.href = downloadUrl;
  showToast('Downloading CSV...');
}

// ----------------------------------------------------
// 4. Analytics Page Logic (analytics.html)
// ----------------------------------------------------
async function initAnalyticsPage() {
  const authenticated = await hydrateUserProfile();
  if (!authenticated) return;

  try {
    const summaryRes = await fetch(`${API_BASE}/summary`);
    const summaryData = await summaryRes.json();

    const allAppsRes = await fetch(`${API_BASE}?sort=date-asc`);
    const allApps = await allAppsRes.json();

    renderStatusChart(summaryData);
    renderTimelineChart(allApps);
    renderFunnel(summaryData);
  } catch (e) {
    showToast('Failed to load analytics data', 'error');
  }
}

function renderStatusChart(summaryData) {
  const ctx = document.getElementById('statusBarChart').getContext('2d');
  
  const labels = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'];
  const values = labels.map(l => summaryData[l] || 0);

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Applications count',
        data: values,
        backgroundColor: [
          'rgba(99, 102, 241, 0.7)',  // Applied
          'rgba(217, 119, 6, 0.7)',   // OA
          'rgba(147, 51, 234, 0.7)',  // Interview
          'rgba(21, 128, 61, 0.7)',   // Offer
          'rgba(185, 28, 28, 0.7)'    // Rejected
        ],
        borderColor: [
          '#6366f1', '#d97706', '#9333ea', '#15803d', '#b91c1c'
        ],
        borderWidth: 1.5,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1 }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

function renderTimelineChart(apps) {
  const ctx = document.getElementById('timelineLineChart').getContext('2d');

  // Group applications by week of appliedDate
  const weeklyCounts = {};

  apps.forEach(app => {
    if (!app.appliedDate) return;
    
    // Find Monday of the appliedDate week
    const date = new Date(app.appliedDate);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const monday = new Date(date.setDate(diff));
    const weekStr = monday.toISOString().split('T')[0];

    weeklyCounts[weekStr] = (weeklyCounts[weekStr] || 0) + 1;
  });

  const sortedWeeks = Object.keys(weeklyCounts).sort();
  const datasetValues = sortedWeeks.map(w => weeklyCounts[w]);

  // Format labels nicely
  const weekLabels = sortedWeeks.map(w => {
    const d = new Date(w);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  });

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: weekLabels,
      datasets: [{
        label: 'Applications Submitted',
        data: datasetValues,
        fill: true,
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        borderColor: '#6366f1',
        tension: 0.3,
        borderWidth: 2,
        pointBackgroundColor: '#4f46e5'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1 }
        }
      }
    }
  });
}

function renderFunnel(summaryData) {
  // Conversion funnel: Applied -> OA -> Interview -> Offer
  // Rejected counts are exclusions, but let's base it on the relative conversion
  
  const applied = summaryData['Applied'] || 0;
  const oa = summaryData['OA'] || 0;
  const interview = summaryData['Interview'] || 0;
  const offer = summaryData['Offer'] || 0;

  // Let's compute cumulatives:
  // Cumulative offers made it through OA and Interview.
  // So:
  // Offers = offer
  // Interviewed = interview + offer
  // OA = oa + interview + offer
  // Applied = applied + oa + interview + offer (Total registered funnel base)
  
  const totalApplied = applied + oa + interview + offer;
  const totalOa = oa + interview + offer;
  const totalInterview = interview + offer;
  const totalOffer = offer;

  // Update elements style/width and rates
  updateFunnelRow('Applied', totalApplied, totalApplied > 0 ? 100 : 0, 'Base');
  
  const oaRate = totalApplied > 0 ? Math.round((totalOa / totalApplied) * 100) : 0;
  updateFunnelRow('OA', totalOa, oaRate, `${oaRate}% of Applied`);

  const intRate = totalApplied > 0 ? Math.round((totalInterview / totalApplied) * 100) : 0;
  updateFunnelRow('Interview', totalInterview, intRate, `${intRate}% of Applied`);

  const offerRate = totalApplied > 0 ? Math.round((totalOffer / totalApplied) * 100) : 0;
  updateFunnelRow('Offer', totalOffer, offerRate, `${offerRate}% conversion`);
}

function updateFunnelRow(stage, count, percent, rateLabel) {
  const bar = document.getElementById(`funnelBar-${stage}`);
  const rate = document.getElementById(`funnelRate-${stage}`);

  if (bar) {
    bar.style.width = `${percent}%`;
    bar.textContent = `${count} (${percent}%)`;
  }
  if (rate && stage !== 'Applied') {
    rate.textContent = rateLabel;
  }
}