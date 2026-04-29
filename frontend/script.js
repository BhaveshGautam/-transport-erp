const API_URL = "http://localhost:5000/api";

// ==================== AUTH ====================
function getToken() {
  return localStorage.getItem('erp_token');
}

function logout() {
  localStorage.removeItem('erp_token');
  localStorage.removeItem('erp_user');
  window.location.href = '/login.html';
}

function checkAuth() {
  if (!getToken()) window.location.href = '/login.html';
}
checkAuth();

// ==================== API HELPER ====================
async function apiCall(method, endpoint, body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`
    }
  };
  if (body) options.body = JSON.stringify(body);
  const res = await fetch(`${API_URL}${endpoint}`, options);
  return res.json();
}

// ==================== NAVIGATION ====================
function showPage(pageId) {
  document.querySelectorAll('.page-content').forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
  });
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const page = document.getElementById(pageId + '-page');
  if (page) {
    page.classList.add('active');
    page.style.display = 'block';
  }

  const nav = document.getElementById('nav-' + pageId);
  if (nav) nav.classList.add('active');

  const titles = {
    'dashboard': 'Dashboard Overview',
    'trucks':    'Truck Management',
    'drivers':   'Driver Records',
    'trips':     'Trip Management',
    'reports':   'Financial Reports'
  };
  document.getElementById('page-title').innerText = titles[pageId] || pageId;

  if (pageId === 'dashboard') loadDashboard();
  if (pageId === 'trucks')    loadTrucks();
  if (pageId === 'drivers')   loadDrivers();
  if (pageId === 'trips')     loadTrips();
  if (pageId === 'reports')   loadReports();
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

// ==================== DASHBOARD ====================
async function loadDashboard() {
  try {
    const data = await apiCall('GET', '/reports/dashboard');
    if (!data.success) return;
    const s = data.data.summary;
    document.getElementById('stat-trucks').innerText  = s.totalTrucks || 0;
    document.getElementById('stat-drivers').innerText = s.totalDrivers || 0;
    document.getElementById('stat-trips').innerText   = s.totalTrips || 0;
    document.getElementById('stat-profit').innerText  = '₹' + (s.monthlyProfit || 0).toLocaleString('en-IN');

    const trips = data.data.recentTrips || [];
    const tbody = document.getElementById('recent-trips-list');
    if (trips.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="px-6 py-8 text-center text-slate-400">No trips yet</td></tr>`;
      return;
    }
    tbody.innerHTML = trips.map(t => `
      <tr class="hover:bg-slate-50">
        <td class="px-6 py-4 font-mono text-sm text-blue-600">${t.tripNumber || '-'}</td>
        <td class="px-6 py-4">${t.source || '-'}</td>
        <td class="px-6 py-4">${t.destination || '-'}</td>
        <td class="px-6 py-4"><span class="px-2 py-1 rounded-full text-xs ${statusColor(t.deliveryStatus)}">${t.deliveryStatus}</span></td>
        <td class="px-6 py-4 text-right font-semibold ${t.profit >= 0 ? 'text-emerald-600' : 'text-red-500'}">₹${(t.profit || 0).toLocaleString('en-IN')}</td>
      </tr>
    `).join('');

    const alerts = data.data.alerts || [];
    const alertBox = document.getElementById('alert-box');
    if (alerts.length > 0) {
      alertBox.classList.remove('hidden');
      alertBox.innerHTML = alerts.map(a => `
        <div class="text-sm ${a.expired ? 'text-red-500' : 'text-amber-600'}">
          ${a.expired ? '🚨' : '⚠️'} <strong>${a.type}</strong> — ${a.item}
          (${a.expired ? `Expired ${Math.abs(a.daysLeft)} days ago` : `${a.daysLeft} days left`})
        </div>`).join('');
    }
  } catch (err) {
    console.error('Dashboard error:', err);
  }
}

function statusColor(status) {
  const map = {
    'Pending':    'bg-amber-100 text-amber-600',
    'In Transit': 'bg-blue-100 text-blue-600',
    'Delivered':  'bg-emerald-100 text-emerald-600',
    'Cancelled':  'bg-red-100 text-red-600',
  };
  return map[status] || 'bg-slate-100 text-slate-600';
}

// ==================== TRUCKS ====================
async function loadTrucks() {
  const search = document.getElementById('truck-search')?.value || '';
  const data = await apiCall('GET', `/trucks?search=${search}`);
  const container = document.getElementById('truck-list-container');
  if (!data.success || data.data.length === 0) {
    container.innerHTML = `<p class="text-slate-400 text-center py-10">No trucks found. Add one!</p>`;
    return;
  }
  container.innerHTML = `
    <table class="w-full text-left">
      <thead class="bg-slate-50 text-xs uppercase font-bold text-slate-500">
        <tr>
          <th class="px-4 py-3">Truck No.</th>
          <th class="px-4 py-3">Model</th>
          <th class="px-4 py-3">Owner</th>
          <th class="px-4 py-3">Insurance</th>
          <th class="px-4 py-3">Fitness</th>
          <th class="px-4 py-3">Status</th>
          <th class="px-4 py-3">Actions</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${data.data.map(t => `
          <tr class="hover:bg-slate-50">
            <td class="px-4 py-3 font-mono font-semibold text-blue-600">${t.truckNumber}</td>
            <td class="px-4 py-3">${t.model}</td>
            <td class="px-4 py-3">${t.ownerName}</td>
            <td class="px-4 py-3 text-sm">${expiryText(t.insuranceExpiry)}</td>
            <td class="px-4 py-3 text-sm">${expiryText(t.fitnessExpiry)}</td>
            <td class="px-4 py-3">
              <span class="px-2 py-1 rounded-full text-xs ${t.status === 'Active' ? 'bg-emerald-100 text-emerald-600' : t.status === 'Repair' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'}">
                ${t.status}
              </span>
            </td>
            <td class="px-4 py-3 flex gap-2">
              <button onclick="editTruck('${t._id}')" class="text-blue-500 hover:text-blue-700">✏️</button>
              <button onclick="deleteTruck('${t._id}', '${t.truckNumber}')" class="text-red-500 hover:text-red-700">🗑️</button>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

function expiryText(dateStr) {
  if (!dateStr) return '-';
  const days = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
  const formatted = new Date(dateStr).toLocaleDateString('en-IN');
  if (days < 0)   return `<span class="text-red-500">⚠ ${formatted}</span>`;
  if (days <= 30) return `<span class="text-amber-500">⚠ ${formatted}</span>`;
  return formatted;
}

function openAddTruckModal() {
  document.getElementById('truck-modal-title').innerText = 'Add New Truck';
  document.getElementById('truck-form') && document.getElementById('truck-form').reset();
  document.getElementById('truck-id').value = '';
  document.getElementById('truckNo').value = '';
  document.getElementById('truckModel').value = '';
  document.getElementById('truckOwner').value = '';
  document.getElementById('truckPhone').value = '';
  document.getElementById('truckInsurance').value = '';
  document.getElementById('truckFitness').value = '';
  document.getElementById('truckStatus').value = 'Active';
  openModal('truck-modal');
}

async function editTruck(id) {
  const data = await apiCall('GET', `/trucks/${id}`);
  if (!data.success) return;
  const t = data.data;
  document.getElementById('truck-modal-title').innerText = 'Edit Truck';
  document.getElementById('truck-id').value = t._id;
  document.getElementById('truckNo').value = t.truckNumber;
  document.getElementById('truckModel').value = t.model;
  document.getElementById('truckOwner').value = t.ownerName;
  document.getElementById('truckPhone').value = t.ownerPhone || '';
  document.getElementById('truckInsurance').value = t.insuranceExpiry?.split('T')[0] || '';
  document.getElementById('truckFitness').value = t.fitnessExpiry?.split('T')[0] || '';
  document.getElementById('truckStatus').value = t.status;
  openModal('truck-modal');
}

async function saveTruck() {
  const id = document.getElementById('truck-id').value;
  const truckData = {
    truckNumber:     document.getElementById('truckNo').value.trim(),
    model:           document.getElementById('truckModel').value.trim(),
    ownerName:       document.getElementById('truckOwner').value.trim(),
    ownerPhone:      document.getElementById('truckPhone').value.trim(),
    insuranceExpiry: document.getElementById('truckInsurance').value,
    fitnessExpiry:   document.getElementById('truckFitness').value,
    status:          document.getElementById('truckStatus').value,
  };
  if (!truckData.truckNumber || !truckData.model || !truckData.ownerName || !truckData.insuranceExpiry || !truckData.fitnessExpiry) {
    alert('Please fill all required fields!'); return;
  }
  const result = id ? await apiCall('PUT', `/trucks/${id}`, truckData) : await apiCall('POST', '/trucks', truckData);
  if (result.success) {
    closeModal('truck-modal');
    loadTrucks();
    showToast(id ? 'Truck updated!' : 'Truck added!');
  } else {
    alert(result.message || 'Error saving truck');
  }
}

async function deleteTruck(id, number) {
  if (!confirm(`Delete truck ${number}?`)) return;
  const result = await apiCall('DELETE', `/trucks/${id}`);
  if (result.success) { loadTrucks(); showToast('Truck deleted!'); }
}

// ==================== DRIVERS ====================
async function loadDrivers() {
  const search = document.getElementById('driver-search')?.value || '';
  const data = await apiCall('GET', `/drivers?search=${search}`);
  const container = document.getElementById('driver-list-container');
  if (!data.success || data.data.length === 0) {
    container.innerHTML = `<p class="text-slate-400 text-center py-10">No drivers found. Add one!</p>`;
    return;
  }
  container.innerHTML = `
    <table class="w-full text-left">
      <thead class="bg-slate-50 text-xs uppercase font-bold text-slate-500">
        <tr>
          <th class="px-4 py-3">Name</th>
          <th class="px-4 py-3">Phone</th>
          <th class="px-4 py-3">License No.</th>
          <th class="px-4 py-3">License Expiry</th>
          <th class="px-4 py-3">Salary</th>
          <th class="px-4 py-3">Status</th>
          <th class="px-4 py-3">Actions</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${data.data.map(d => `
          <tr class="hover:bg-slate-50">
            <td class="px-4 py-3 font-semibold">${d.name}</td>
            <td class="px-4 py-3">${d.phone}</td>
            <td class="px-4 py-3 font-mono text-sm">${d.licenseNumber}</td>
            <td class="px-4 py-3 text-sm">${expiryText(d.licenseExpiry)}</td>
            <td class="px-4 py-3">₹${(d.salary || 0).toLocaleString('en-IN')}</td>
            <td class="px-4 py-3">
              <span class="px-2 py-1 rounded-full text-xs ${d.status === 'Active' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}">
                ${d.status}
              </span>
            </td>
            <td class="px-4 py-3 flex gap-2">
              <button onclick="editDriver('${d._id}')" class="text-blue-500 hover:text-blue-700">✏️</button>
              <button onclick="deleteDriver('${d._id}', '${d.name}')" class="text-red-500 hover:text-red-700">🗑️</button>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

function openAddDriverModal() {
  document.getElementById('driver-modal-title').innerText = 'Add New Driver';
  document.getElementById('driver-id').value = '';
  document.getElementById('driverName').value = '';
  document.getElementById('driverPhone').value = '';
  document.getElementById('driverLicense').value = '';
  document.getElementById('driverLicenseExpiry').value = '';
  document.getElementById('driverSalary').value = '';
  document.getElementById('driverStatus').value = 'Active';
  openModal('driver-modal');
}

async function editDriver(id) {
  const data = await apiCall('GET', `/drivers/${id}`);
  if (!data.success) return;
  const d = data.data;
  document.getElementById('driver-modal-title').innerText = 'Edit Driver';
  document.getElementById('driver-id').value = d._id;
  document.getElementById('driverName').value = d.name;
  document.getElementById('driverPhone').value = d.phone;
  document.getElementById('driverLicense').value = d.licenseNumber;
  document.getElementById('driverLicenseExpiry').value = d.licenseExpiry?.split('T')[0] || '';
  document.getElementById('driverSalary').value = d.salary;
  document.getElementById('driverStatus').value = d.status;
  openModal('driver-modal');
}

async function saveDriver() {
  const id = document.getElementById('driver-id').value;
  const driverData = {
    name:          document.getElementById('driverName').value.trim(),
    phone:         document.getElementById('driverPhone').value.trim(),
    licenseNumber: document.getElementById('driverLicense').value.trim(),
    licenseExpiry: document.getElementById('driverLicenseExpiry').value,
    salary:        document.getElementById('driverSalary').value,
    status:        document.getElementById('driverStatus').value,
  };
  if (!driverData.name || !driverData.phone || !driverData.licenseNumber || !driverData.licenseExpiry || !driverData.salary) {
    alert('Please fill all required fields!'); return;
  }
  const result = id ? await apiCall('PUT', `/drivers/${id}`, driverData) : await apiCall('POST', '/drivers', driverData);
  if (result.success) {
    closeModal('driver-modal');
    loadDrivers();
    showToast(id ? 'Driver updated!' : 'Driver added!');
  } else {
    alert(result.message || 'Error saving driver');
  }
}

async function deleteDriver(id, name) {
  if (!confirm(`Delete driver ${name}?`)) return;
  const result = await apiCall('DELETE', `/drivers/${id}`);
  if (result.success) { loadDrivers(); showToast('Driver deleted!'); }
}

// ==================== TRIPS ====================
async function loadTrips() {
  const search = document.getElementById('trip-search')?.value || '';
  const data = await apiCall('GET', `/trips?search=${search}`);
  const container = document.getElementById('trip-list-container');
  if (!data.success || data.data.length === 0) {
    container.innerHTML = `<p class="text-slate-400 text-center py-10">No trips found. Create one!</p>`;
    return;
  }
  container.innerHTML = `
    <table class="w-full text-left">
      <thead class="bg-slate-50 text-xs uppercase font-bold text-slate-500">
        <tr>
          <th class="px-4 py-3">Trip No.</th>
          <th class="px-4 py-3">Customer</th>
          <th class="px-4 py-3">Route</th>
          <th class="px-4 py-3">Truck</th>
          <th class="px-4 py-3">Driver</th>
          <th class="px-4 py-3">Freight</th>
          <th class="px-4 py-3">Profit</th>
          <th class="px-4 py-3">Status</th>
          <th class="px-4 py-3">Actions</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${data.data.map(t => `
          <tr class="hover:bg-slate-50">
            <td class="px-4 py-3 font-mono text-sm text-blue-600">${t.tripNumber || '-'}</td>
            <td class="px-4 py-3 font-semibold">${t.customerName}</td>
            <td class="px-4 py-3 text-sm text-slate-500">${t.source} → ${t.destination}</td>
            <td class="px-4 py-3 text-sm">${t.truck?.truckNumber || '-'}</td>
            <td class="px-4 py-3 text-sm">${t.driver?.name || '-'}</td>
            <td class="px-4 py-3">₹${(t.freightAmount || 0).toLocaleString('en-IN')}</td>
            <td class="px-4 py-3 font-semibold ${t.profit >= 0 ? 'text-emerald-600' : 'text-red-500'}">₹${(t.profit || 0).toLocaleString('en-IN')}</td>
            <td class="px-4 py-3"><span class="px-2 py-1 rounded-full text-xs ${statusColor(t.deliveryStatus)}">${t.deliveryStatus}</span></td>
            <td class="px-4 py-3 flex gap-2">
              <button onclick="viewTrip('${t._id}')" class="text-green-500 hover:text-green-700">👁️</button>
              <button onclick="editTrip('${t._id}')" class="text-blue-500 hover:text-blue-700">✏️</button>
              <button onclick="deleteTrip('${t._id}', '${t.tripNumber}')" class="text-red-500 hover:text-red-700">🗑️</button>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

async function openAddTripModal() {
  document.getElementById('trip-modal-title').innerText = 'Create New Trip';
  document.getElementById('trip-id').value = '';
  document.getElementById('tripCustomer').value = '';
  document.getElementById('tripSource').value = '';
  document.getElementById('tripDestination').value = '';
  document.getElementById('tripGoods').value = '';
  document.getElementById('tripFreight').value = '';
  document.getElementById('tripDate').value = '';
  document.getElementById('tripStatus').value = 'Pending';

  const [truckData, driverData] = await Promise.all([
    apiCall('GET', '/trucks'),
    apiCall('GET', '/drivers')
  ]);

  document.getElementById('tripTruck').innerHTML = '<option value="">Select Truck</option>' +
    (truckData.data || []).map(t => `<option value="${t._id}">${t.truckNumber} - ${t.model}</option>`).join('');
  document.getElementById('tripDriver').innerHTML = '<option value="">Select Driver</option>' +
    (driverData.data || []).map(d => `<option value="${d._id}">${d.name} - ${d.phone}</option>`).join('');

  openModal('trip-modal');
}

async function editTrip(id) {
  const data = await apiCall('GET', `/trips/${id}`);
  if (!data.success) return;
  const t = data.data;
  await openAddTripModal();
  document.getElementById('trip-modal-title').innerText = 'Edit Trip';
  document.getElementById('trip-id').value = t._id;
  document.getElementById('tripCustomer').value = t.customerName;
  document.getElementById('tripSource').value = t.source;
  document.getElementById('tripDestination').value = t.destination;
  document.getElementById('tripGoods').value = t.goodsType;
  document.getElementById('tripFreight').value = t.freightAmount;
  document.getElementById('tripDate').value = t.tripDate?.split('T')[0] || '';
  document.getElementById('tripStatus').value = t.deliveryStatus;
  document.getElementById('tripTruck').value = t.truck?._id || '';
  document.getElementById('tripDriver').value = t.driver?._id || '';
}

async function saveTrip() {
  const id = document.getElementById('trip-id').value;
  const tripData = {
    truck:          document.getElementById('tripTruck').value,
    driver:         document.getElementById('tripDriver').value,
    customerName:   document.getElementById('tripCustomer').value.trim(),
    source:         document.getElementById('tripSource').value.trim(),
    destination:    document.getElementById('tripDestination').value.trim(),
    goodsType:      document.getElementById('tripGoods').value.trim(),
    freightAmount:  document.getElementById('tripFreight').value,
    tripDate:       document.getElementById('tripDate').value,
    deliveryStatus: document.getElementById('tripStatus').value,
  };
  if (!tripData.truck || !tripData.driver || !tripData.customerName || !tripData.source || !tripData.destination || !tripData.freightAmount || !tripData.tripDate) {
    alert('Please fill all required fields!'); return;
  }
  const result = id ? await apiCall('PUT', `/trips/${id}`, tripData) : await apiCall('POST', '/trips', tripData);
  if (result.success) {
    closeModal('trip-modal');
    loadTrips();
    showToast(id ? 'Trip updated!' : 'Trip created!');
  } else {
    alert(result.message || 'Error saving trip');
  }
}

async function deleteTrip(id, number) {
  if (!confirm(`Delete trip ${number}?`)) return;
  const result = await apiCall('DELETE', `/trips/${id}`);
  if (result.success) { loadTrips(); showToast('Trip deleted!'); }
}

async function viewTrip(id) {
  const data = await apiCall('GET', `/trips/${id}`);
  if (!data.success) return;
  const t = data.data;
  document.getElementById('expense-trip-id').value = id;
  document.getElementById('view-trip-title').innerText = `Trip: ${t.tripNumber}`;
  document.getElementById('view-trip-details').innerHTML = `
    <div class="grid grid-cols-2 gap-3 text-sm mb-4">
      <div><span class="text-slate-500">Customer:</span> <strong>${t.customerName}</strong></div>
      <div><span class="text-slate-500">Route:</span> <strong>${t.source} → ${t.destination}</strong></div>
      <div><span class="text-slate-500">Goods:</span> <strong>${t.goodsType}</strong></div>
      <div><span class="text-slate-500">Freight:</span> <strong class="text-blue-600">₹${(t.freightAmount || 0).toLocaleString('en-IN')}</strong></div>
      <div><span class="text-slate-500">Expenses:</span> <strong class="text-red-500">₹${(t.totalExpenses || 0).toLocaleString('en-IN')}</strong></div>
      <div><span class="text-slate-500">Profit:</span> <strong class="${t.profit >= 0 ? 'text-emerald-600' : 'text-red-500'}">₹${(t.profit || 0).toLocaleString('en-IN')}</strong></div>
    </div>
    <h4 class="font-bold text-sm mb-2">Expenses:</h4>
    ${(t.expenses || []).length === 0
      ? '<p class="text-slate-400 text-sm">No expenses added yet.</p>'
      : t.expenses.map(e => `
          <div class="flex justify-between text-sm py-1 border-b border-slate-100">
            <span>${e.category} ${e.description ? '— ' + e.description : ''}</span>
            <span class="font-semibold text-red-500">₹${e.amount.toLocaleString('en-IN')}</span>
          </div>`).join('')}`;
  openModal('view-trip-modal');
}

async function addExpense() {
  const tripId   = document.getElementById('expense-trip-id').value;
  const category = document.getElementById('expenseCategory').value;
  const amount   = document.getElementById('expenseAmount').value;
  const desc     = document.getElementById('expenseDesc').value;
  if (!category || !amount) { alert('Category aur amount required!'); return; }
  const result = await apiCall('POST', '/expenses', { trip: tripId, category, amount: Number(amount), description: desc });
  if (result.success) {
    showToast(`Expense added! Profit: ₹${result.tripProfit.toLocaleString('en-IN')}`);
    document.getElementById('expenseAmount').value = '';
    document.getElementById('expenseDesc').value = '';
    viewTrip(tripId);
  } else {
    alert(result.message || 'Error adding expense');
  }
}

// ==================== REPORTS ====================
async function loadReports() {
  const year  = document.getElementById('report-year')?.value  || new Date().getFullYear();
  const month = document.getElementById('report-month')?.value || new Date().getMonth() + 1;
  const data = await apiCall('GET', `/reports/monthly?year=${year}&month=${month}`);
  if (!data.success) return;
  const { totals, trips } = data.data;
  document.getElementById('report-freight').innerText  = '₹' + (totals.freight  || 0).toLocaleString('en-IN');
  document.getElementById('report-expenses').innerText = '₹' + (totals.expenses || 0).toLocaleString('en-IN');
  document.getElementById('report-profit').innerText   = '₹' + (totals.profit   || 0).toLocaleString('en-IN');
  const tbody = document.getElementById('report-trips-list');
  if (!trips || trips.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No trips this month</td></tr>`;
    return;
  }
  tbody.innerHTML = trips.map(t => `
    <tr class="hover:bg-slate-50">
      <td class="px-4 py-3 font-mono text-sm text-blue-600">${t.tripNumber}</td>
      <td class="px-4 py-3">${t.customerName}</td>
      <td class="px-4 py-3 text-sm">${t.source} → ${t.destination}</td>
      <td class="px-4 py-3">₹${(t.freightAmount || 0).toLocaleString('en-IN')}</td>
      <td class="px-4 py-3 text-red-500">₹${(t.totalExpenses || 0).toLocaleString('en-IN')}</td>
      <td class="px-4 py-3 font-semibold ${t.profit >= 0 ? 'text-emerald-600' : 'text-red-500'}">₹${(t.profit || 0).toLocaleString('en-IN')}</td>
    </tr>`).join('');
}

async function exportReport() {
  const data = await apiCall('GET', '/reports/export?type=trips');
  if (!data.success) return;
  const rows = data.data.map(t => ({
    tripNumber: t.tripNumber, customer: t.customerName,
    source: t.source, destination: t.destination,
    freight: t.freightAmount, expenses: t.totalExpenses, profit: t.profit, status: t.deliveryStatus,
  }));
  const csv = [Object.keys(rows[0]).join(','), ...rows.map(r => Object.values(r).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'trips_report.csv';
  a.click();
  showToast('Report exported!');
}

// ==================== TOAST ====================
function showToast(msg, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `fixed bottom-6 right-6 z-50 px-5 py-3 rounded-lg shadow-lg text-white text-sm font-semibold ${type === 'success' ? 'bg-emerald-600' : 'bg-red-600'}`;
  toast.innerText = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ==================== INIT ====================
window.onload = () => {
  const user = JSON.parse(localStorage.getItem('erp_user') || '{}');
  if (user.name) {
    document.getElementById('user-name').innerText = user.name;
    document.getElementById('user-avatar').innerText = user.name[0].toUpperCase();
  }
  showPage('dashboard');
};