

const API_URL = 'http://localhost:5000/api';
function getToken() {
  return localStorage.getItem('erp_token');
}

function getRole() {
  const user = JSON.parse(localStorage.getItem('erp_user') || '{}');
  return user.role || 'viewer';
}

function isAdmin()   { return getRole() === 'admin'; }
function isManager() { return getRole() === 'admin' || getRole() === 'manager'; }
function isViewer()  { return getRole() === 'viewer'; }

function showRoleBadge() {
  const role = getRole();
  const colors = {
    admin:   { bg: '#dcfce7', color: '#15803d', label: 'Admin' },
    manager: { bg: '#dbeafe', color: '#1d4ed8', label: 'Manager' },
    viewer:  { bg: '#f1f5f9', color: '#475569', label: 'Viewer' },
  };
  const r = colors[role] || colors.viewer;
  const el = document.getElementById('role-badge');
  if (el) {
    el.textContent = r.label;
    el.style.background = r.bg;
    el.style.color = r.color;
  }
}

function logout() {
  localStorage.removeItem('erp_token');
  localStorage.removeItem('erp_user');
  window.location.href = '/login.html';
}

function checkAuth() {
  if (!getToken()) {
    window.location.href = '/login.html';
  }
}

async function apiCall(method, endpoint, body = null) {
  try {
    const options = {
      method: method.toUpperCase(),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      }
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${API_URL}${endpoint}`, options);
    const data = await res.json();

    if (res.status === 401) {
      logout();
      return null;
    }
    return data;
  } catch (err) {
    console.error('API Error:', err);
    showToast('Connection failed. Is server running?', 'error');
    return null;
  }
}

const PAGE_META = {
  dashboard: { title: 'Dashboard Overview',  sub: "Welcome back! Here's what's happening." },
  trucks:    { title: 'Truck Management',     sub: 'Manage your entire fleet from here.' },
  drivers:   { title: 'Driver Management',    sub: 'Manage all your drivers and their records.' },
  trips:     { title: 'Trip Management',      sub: 'Track and manage all shipments.' },
  reports:   { title: 'Financial Reports',    sub: 'Monthly income, expense and profit analysis.' },
};
function showPage(pageId) {

  // sab pages hide
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // selected page show
  const page = document.getElementById(pageId + '-page');
  if (page) {
    page.classList.add('active');
  } else {
    console.log(pageId + " page not found ❌");
  }

  // nav active
  const nav = document.getElementById('nav-' + pageId);
  if (nav) nav.classList.add('active');

  // page title
  const meta = PAGE_META[pageId] || { title: pageId, sub: '' };
  document.getElementById('page-title').textContent = meta.title;
  document.getElementById('page-subtitle').textContent = meta.sub;

  // existing pages
  if (pageId === 'dashboard') loadDashboard();
  if (pageId === 'trucks')    loadTrucks();
  if (pageId === 'drivers')   loadDrivers();
  if (pageId === 'trips')     loadTrips();
  if (pageId === 'reports')   loadReports();

  // 🔥 analytics (tera new feature)
  if (pageId === 'analytics') loadAnalytics();
}

function formatINR(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return '₹0';
  return '₹' + Number(amount).toLocaleString('en-IN');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

function expiryCell(dateStr) {
  if (!dateStr) return '<span style="color:#9ca3af">—</span>';
  const days = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
  const formatted = formatDate(dateStr);
  if (days < 0)   return `<span class="expiry-danger">⚠ ${formatted}</span>`;
  if (days <= 30) return `<span class="expiry-warn">⚠ ${formatted}</span>`;
  return `<span class="expiry-ok">${formatted}</span>`;
}

function statusBadge(status) {
  const map = { 'Delivered': 'badge-green', 'In Transit': 'badge-blue', 'Pending': 'badge-yellow', 'Cancelled': 'badge-red' };
  return `<span class="badge ${map[status] || 'badge-gray'}">${status}</span>`;
}

function truckStatusBadge(status) {
  const map = { 'Active': 'badge-green', 'Repair': 'badge-orange', 'Sold': 'badge-gray' };
  return `<span class="badge ${map[status] || 'badge-gray'}">${status}</span>`;
}
function driverStatusBadge(status) {
  const map = {
    'Active': 'badge-green',
    'Inactive': 'badge-gray',
    'On Leave': 'badge-yellow'
  };
  return `<span class="badge ${map[status] || 'badge-gray'}">${status}</span>`;
}

function profitCell(amount) {
  const cls = amount >= 0 ? 'profit-up' : 'profit-down';
  return `<span class="${cls}">${formatINR(amount)}</span>`;
}
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if(!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

async function loadDashboard() {
  const data = await apiCall('GET', '/reports/dashboard');
  if (!data || !data.success) return;
  const { summary, recentTrips, alerts } = data.data;

  document.getElementById('stat-trucks').textContent   = summary.totalTrucks || 0;
  document.getElementById('stat-drivers').textContent  = summary.totalDrivers || 0;
  document.getElementById('stat-trips').textContent    = summary.totalTrips || 0;
  document.getElementById('stat-profit').textContent   = formatINR(summary.monthlyProfit || 0);

  const tbody = document.getElementById('recent-trips-list');
  tbody.innerHTML = recentTrips.map(t => `
      <tr>
        <td class="td-mono">${t.tripNumber || '—'}</td>
        <td>${t.customerName || '—'}</td>
        <td>${statusBadge(t.deliveryStatus)}</td>
        <td>${profitCell(t.profit || 0)}</td>
      </tr>
    `).join('');
}

async function loadTrucks() {
  const data = await apiCall('GET', '/trucks');
  const container = document.getElementById('truck-list-container');
  if (!data || !data.success) return;

  container.innerHTML = `
    <table class="erp-table">
      <thead>
        <tr>
          <th>Truck No.</th><th>Model</th><th>Status</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${data.data.map(t => `
          <tr>
            <td class="td-mono">${t.truckNumber}</td>
            <td>${t.model}</td>
            <td>${truckStatusBadge(t.status)}</td>
            <td>
              <div class="td-actions">
                ${isManager() ? `<button class="btn btn-secondary btn-sm" onclick="editTruck('${t._id}')">✏️ Edit</button>` : ''}
                ${isAdmin()   ? `<button class="btn btn-danger btn-sm" onclick="deleteTruck('${t._id}','${t.truckNumber}')">🗑</button>` : ''}
                ${isViewer()  ? `<span style="color:#94a3b8;font-size:12px;">View only</span>` : ''}
              </div>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ============================================
// DRIVER MANAGEMENT
// ============================================
async function loadDrivers() {
  const data = await apiCall('GET', '/drivers');
  const container = document.getElementById('driver-list-container');
  if (!container) return;

  if (!data || !data.success || data.data.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No drivers found.</p></div>`;
    return;
  }

  container.innerHTML = `
    <table class="erp-table">
      <thead>
        <tr>
          <th>Name</th><th>Phone</th><th>License No.</th><th>Status</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${data.data.map(d => `
          <tr>
            <td><strong>${d.name}</strong></td>
            <td>${d.phone}</td>
            <td class="td-mono">${d.licenseNumber}</td>
            <td>${driverStatusBadge(d.status)}</td>
            <td>
              <div class="td-actions">
                ${isManager() ? `<button class="btn btn-secondary btn-sm" onclick="editDriver('${d._id}')">✏️</button>` : ''}
                ${isAdmin()   ? `<button class="btn btn-danger btn-sm" onclick="deleteDriver('${d._id}')">🗑</button>` : ''}
                ${isViewer()  ? `<span class="td-muted">View Only</span>` : ''}
              </div>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ============================================
// TRIP MANAGEMENT
// ============================================
async function loadTrips() {
  const data = await apiCall('GET', '/trips');
  const container = document.getElementById('trip-list-container');
  if (!container) return;

  if (!data || !data.success || data.data.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>No trips found.</p></div>`;
    return;
  }

  container.innerHTML = `
    <table class="erp-table">
      <thead>
        <tr>
          <th>Trip ID</th><th>Customer</th><th>Route</th><th>Status</th><th>Profit</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${data.data.map(t => `
          <tr>
            <td class="td-mono">${t.tripNumber}</td>
            <td>${t.customerName}</td>
            <td><small>${t.source} ➔ ${t.destination}</small></td>
            <td>${statusBadge(t.deliveryStatus)}</td>
            <td>${profitCell(t.profit)}</td>
            <td>
              <div class="td-actions">
                ${isManager() ? `<button class="btn btn-secondary btn-sm" onclick="editTrip('${t._id}')">✏️</button>` : ''}
                ${isViewer()  ? `<span class="td-muted">Locked</span>` : ''}
              </div>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ============================================
// REPORTS MANAGEMENT
// ============================================
async function loadReports() {
  const month = document.getElementById('report-month').value;
  const year = document.getElementById('report-year').value;
  
  const data = await apiCall('GET', `/reports/monthly?month=${month}&year=${year}`);
  const container = document.getElementById('report-container');
  if (!container) return;

  if (!data || !data.success) {
    container.innerHTML = `<p>Error loading reports.</p>`;
    return;
  }

  const r = data.data;
  container.innerHTML = `
    <div class="report-summary-grid">
      <div class="stat-card"><h3>Total Revenue</h3><p class="profit-up">${formatINR(r.totalFreight)}</p></div>
      <div class="stat-card"><h3>Total Expenses</h3><p class="profit-down">${formatINR(r.totalExpenses)}</p></div>
      <div class="stat-card"><h3>Net Profit</h3><p style="font-size:24px; font-weight:bold;">${formatINR(r.netProfit)}</p></div>
    </div>
  `;
}

window.addEventListener('DOMContentLoaded', () => {
  checkAuth();

  const user = JSON.parse(localStorage.getItem('erp_user') || '{}');
  if (user.name) {
    const initial = user.name[0].toUpperCase();
    if (document.getElementById('sidebar-user-name')) document.getElementById('sidebar-user-name').textContent = user.name;
    if (document.getElementById('sidebar-avatar')) document.getElementById('sidebar-avatar').textContent = initial;
    if (document.getElementById('topbar-avatar')) document.getElementById('topbar-avatar').textContent = initial;
  }

showRoleBadge();

  const now = new Date();
  if (document.getElementById('report-month')) document.getElementById('report-month').value = now.getMonth() + 1;
  if (document.getElementById('report-year')) document.getElementById('report-year').value = now.getFullYear();

  showPage('dashboard');
});
