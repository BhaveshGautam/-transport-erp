const API_URL = "http://localhost:5000/api";

// Token management
function getToken() {
  return localStorage.getItem('erp_token');
}

function setToken(token) {
  localStorage.setItem('erp_token', token);
}

// Logout function
function logout() {
  localStorage.removeItem('erp_token');
  localStorage.removeItem('erp_user');
  window.location.href = '/login.html';
}

// Check login on page load
function checkAuth() {
  const token = getToken();
  if (!token) {
    window.location.href = '/login.html';
  }
}
checkAuth();
// 1. Dashboard Stats Load Karna
async function loadDashboardStats() {
    try {
        const res = await fetch(`${API_URL}/reports/dashboard`);
        const data = await res.json();
        
        document.getElementById('truck-count').innerText = data.totalTrucks || 0;
        // Baaki stats update karne ka logic
    } catch (err) {
        console.error("Dashboard load error:", err);
    }
}

// 2. Trucks Load Karna
async function loadTrucks() {
    try {
        const res = await fetch(`${API_URL}/trucks`);
        const trucks = await res.json();
        const container = document.getElementById('truck-list-container');
        
        if (trucks.length === 0) {
            container.innerHTML = `<p class="text-slate-400 text-center py-10">No trucks found.</p>`;
            return;
        }

        let html = `
            <table class="w-full text-left">
                <thead class="bg-slate-50 text-xs uppercase font-bold text-slate-500">
                    <tr>
                        <th class="px-6 py-4">Truck Number</th>
                        <th class="px-6 py-4">Model</th>
                        <th class="px-6 py-4">Status</th>
                        <th class="px-6 py-4">Action</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">`;
        
        trucks.forEach(t => {
            html += `
                <tr>
                    <td class="px-6 py-4 font-medium">${t.truckNumber}</td>
                    <td class="px-6 py-4">${t.model}</td>
                    <td class="px-6 py-4">
                        <span class="px-3 py-1 rounded-full text-xs ${t.status === 'Active' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}">
                            ${t.status}
                        </span>
                    </td>
                    <td class="px-6 py-4">
                        <button onclick="deleteTruck('${t._id}')" class="text-red-500 hover:text-red-700"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>`;
        });
        html += `</tbody></table>`;
        container.innerHTML = html;
        document.getElementById('truck-count').innerText = trucks.length;
    } catch (err) {
        console.error("Trucks load error:", err);
    }
}

// 3. Naya Truck Add Karna (Using Axios - As per prompt)
document.getElementById('truck-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const truckData = {
        truckNumber: document.getElementById('truckNo').value,
        model: document.getElementById('truckModel').value,
        status: 'Active'
    };

    try {
        // Axios Call
        const response = await fetch(`${API_URL}/trucks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(truckData)
        });

        if (response.ok) {
            alert("✅ Truck Registered Successfully!");
            closeModal('truck-modal');
            document.getElementById('truck-form').reset();
            loadTrucks(); // List refresh karo
        }
    } catch (err) {
        alert("Error adding truck");
    }
});

// 4. Truck Delete Karna
async function deleteTruck(id) {
    if (confirm("Are you sure you want to delete this truck?")) {
        await fetch(`${API_URL}/trucks/${id}`, { method: 'DELETE' });
        loadTrucks();
    }
}

// Page load par dashboard dikhao
window.onload = () => {
    showPage('dashboard');
    loadTrucks();
};
