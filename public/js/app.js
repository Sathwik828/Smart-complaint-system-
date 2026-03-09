const API_URL = '/api';

// Utility: Show Alert
function showAlert(elementId, message, type) {
    const alertEl = document.getElementById(elementId);
    if (!alertEl) return;
    alertEl.textContent = message;
    alertEl.className = `alert alert-${type}`;
    alertEl.style.display = 'block';
    setTimeout(() => {
        alertEl.style.display = 'none';
    }, 4000);
}

// Utility: Check if logged in
function checkAuth() {
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('role');
    const currentPath = window.location.pathname;

    const authPages = ['/login.html', '/register.html', '/admin-login.html'];
    const userPages = ['/dashboard.html', '/submit-complaint.html', '/complaint-status.html'];
    const adminPages = ['/admin-dashboard.html'];

    if (token) {
        if (authPages.includes(currentPath)) {
            window.location.href = userRole === 'admin' ? '/admin-dashboard.html' : '/dashboard.html';
        } else if (userPages.includes(currentPath) && userRole === 'admin') {
            window.location.href = '/admin-dashboard.html';
        } else if (adminPages.includes(currentPath) && userRole !== 'admin') {
            window.location.href = '/dashboard.html';
        }
    } else {
        if (userPages.includes(currentPath) || adminPages.includes(currentPath)) {
            window.location.href = '/login.html';
        }
    }

    // Set user name display if available
    const userNameDisplay = document.getElementById('userNameDisplay');
    if (userNameDisplay) {
        const userName = localStorage.getItem('userName');
        if (userName) userNameDisplay.textContent = userName;
    }
}

// Ensure auth check on every page
checkAuth();

// Event Listeners for Forms and Buttons
document.addEventListener('DOMContentLoaded', () => {
    
    // Register Form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const phone = document.getElementById('phone').value;
            const password = document.getElementById('password').value;

            try {
                const res = await fetch(`${API_URL}/auth/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, phone, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('userName', data.user.name);
                    localStorage.setItem('role', 'user');
                    window.location.href = '/dashboard.html';
                } else {
                    showAlert('registerAlert', data.msg || 'Registration failed', 'danger');
                }
            } catch (err) {
                showAlert('registerAlert', 'Server error. Try again later.', 'danger');
            }
        });
    }

    // Login Form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            try {
                const res = await fetch(`${API_URL}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('userName', data.user.name);
                    localStorage.setItem('role', 'user');
                    window.location.href = '/dashboard.html';
                } else {
                    showAlert('loginAlert', data.msg || 'Invalid Credentials', 'danger');
                }
            } catch (err) {
                showAlert('loginAlert', 'Server error. Try again later.', 'danger');
            }
        });
    }

    // Admin Login Form
    const adminLoginForm = document.getElementById('adminLoginForm');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            try {
                const res = await fetch(`${API_URL}/auth/admin-login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('role', 'admin');
                    window.location.href = '/admin-dashboard.html';
                } else {
                    showAlert('adminLoginAlert', data.msg || 'Invalid Credentials', 'danger');
                }
            } catch (err) {
                showAlert('adminLoginAlert', 'Server error. Try again later.', 'danger');
            }
        });
    }

    // Submit Complaint Form
    const submitComplaintForm = document.getElementById('submitComplaintForm');
    if (submitComplaintForm) {
        submitComplaintForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData();
            formData.append('category', document.getElementById('category').value);
            formData.append('description', document.getElementById('description').value);
            
            const imageFile = document.getElementById('image').files[0];
            if (imageFile) {
                formData.append('image', imageFile);
            }

            try {
                const res = await fetch(`${API_URL}/complaints`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                    body: formData
                });
                
                if (res.ok) {
                    showAlert('submitAlert', 'Complaint submitted successfully!', 'success');
                    submitComplaintForm.reset();
                    document.getElementById('fileName').textContent = '';
                } else {
                    showAlert('submitAlert', 'Failed to submit complaint', 'danger');
                }
            } catch (err) {
                showAlert('submitAlert', 'Server error. Try again later.', 'danger');
            }
        });
    }

    // Logout Buttons
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.clear();
            window.location.href = '/login.html';
        });
    }

    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', () => {
            localStorage.clear();
            window.location.href = '/admin-login.html';
        });
    }
});

// User Dashboard specific functions
async function initDashboard() {
    try {
        const res = await fetch(`${API_URL}/complaints/my`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const complaints = await res.json();
        
        // Update Stats
        document.getElementById('totalCount').textContent = complaints.length;
        document.getElementById('pendingCount').textContent = complaints.filter(c => c.status === 'Pending').length;
        document.getElementById('resolvedCount').textContent = complaints.filter(c => c.status === 'Resolved').length;

        // Populate Table (only first 5 for dashboard)
        const tbody = document.getElementById('recentComplaintsBody');
        tbody.innerHTML = '';

        if (complaints.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center">No recent complaints found.</td></tr>';
            return;
        }

        const recent = complaints.slice(0, 5);
        recent.forEach(c => {
            const date = new Date(c.createdAt).toLocaleDateString();
            const badgeClass = c.status === 'Pending' ? 'badge-pending' : (c.status === 'Resolved' ? 'badge-resolved' : 'badge-progress');
            
            const row = `<tr>
                <td><strong>#${c._id.substring(c._id.length - 6).toUpperCase()}</strong><br><small style="color:#64748b">${c.category}</small></td>
                <td><div class="complaint-desc" title="${c.description}">${c.description}</div></td>
                <td>${date}</td>
                <td><span class="badge ${badgeClass}">${c.status}</span></td>
            </tr>`;
            tbody.innerHTML += row;
        });

    } catch (err) {
        console.error('Error fetching dashboard data:', err);
    }
}

// Complaint Status page specific function
async function loadAllComplaints() {
    try {
        const res = await fetch(`${API_URL}/complaints/my`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const complaints = await res.json();
        
        const tbody = document.getElementById('allComplaintsBody');
        tbody.innerHTML = '';

        if (complaints.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">No complaints found.</td></tr>';
            return;
        }

        complaints.forEach(c => {
            const date = new Date(c.createdAt).toLocaleDateString();
            const badgeClass = c.status === 'Pending' ? 'badge-pending' : (c.status === 'Resolved' ? 'badge-resolved' : 'badge-progress');
            const imgBtn = c.image ? `<button onclick="openModal('${c.image}')" class="btn btn-outline" style="padding: 0.2rem 0.6rem; font-size: 0.8rem;"><i class="fa-solid fa-image"></i> View</button>` : '<span style="color:#94a3b8; font-size: 0.85rem;">No Image</span>';

            const row = `<tr>
                <td style="font-weight:600; color:var(--primary-color);">#${c._id.substring(c._id.length - 6).toUpperCase()}</td>
                <td>${c.category}</td>
                <td><div class="complaint-desc" title="${c.description}">${c.description}</div></td>
                <td>${imgBtn}</td>
                <td>${date}</td>
                <td><span class="badge ${badgeClass}">${c.status}</span></td>
            </tr>`;
            tbody.innerHTML += row;
        });

    } catch (err) {
        console.error('Error fetching complaints:', err);
        document.getElementById('allComplaintsBody').innerHTML = '<tr><td colspan="6" class="text-center" style="color:var(--danger)">Failed to load data</td></tr>';
    }
}

// Admin Dashboard specific functions
async function loadAdminDashboard() {
    try {
        const res = await fetch(`${API_URL}/complaints/all`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
                 window.location.href = '/admin-login.html';
            }
            throw new Error('Failed to fetch');
        }

        const complaints = await res.json();
        
        // Update Stats
        document.getElementById('adminTotalCount').textContent = complaints.length;
        document.getElementById('adminPendingCount').textContent = complaints.filter(c => c.status === 'Pending' || c.status === 'In Progress').length;
        document.getElementById('adminResolvedCount').textContent = complaints.filter(c => c.status === 'Resolved').length;

        const tbody = document.getElementById('adminComplaintsBody');
        tbody.innerHTML = '';

        if (complaints.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">No complaints found.</td></tr>';
            return;
        }

        complaints.forEach(c => {
            const date = new Date(c.createdAt).toLocaleDateString();
            const imgBtn = c.image ? `<button onclick="openModal('${c.image}')" class="btn btn-outline" style="padding: 0.2rem 0.5rem; font-size: 0.8rem; margin-top: 0.5rem;"><i class="fa-solid fa-image"></i> View Media</button>` : '';
            const userStr = c.user_id ? `<strong>${c.user_id.name}</strong><br><span style="font-size:0.8rem;color:#64748b;">${c.user_id.email}</span><br><span style="font-size:0.8rem;color:#64748b;">${c.user_id.phone}</span>` : 'Unknown User';

            const statusOptions = ['Pending', 'In Progress', 'Resolved'].map(s => 
                `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`
            ).join('');

            const row = `<tr id="row-${c._id}">
                <td style="font-weight:700; color:var(--text-dark);">#${c._id.substring(c._id.length - 6).toUpperCase()}</td>
                <td>${userStr}</td>
                <td><span class="badge" style="background-color:#e2e8f0; color:#334155;">${c.category}</span></td>
                <td><div style="font-size:0.9rem; margin-bottom:0.5rem;">${c.description}</div>${imgBtn}</td>
                <td style="font-size:0.9rem;">${date}</td>
                <td>
                    <select class="form-control" style="padding:0.4rem; font-size:0.85rem;" onchange="updateStatus('${c._id}', this.value)">
                        ${statusOptions}
                    </select>
                </td>
                <td>
                    <button onclick="deleteComplaint('${c._id}')" class="btn btn-danger" title="Delete Fake Complaint" style="padding:0.4rem 0.6rem;"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`;
            tbody.innerHTML += row;
        });

    } catch (err) {
        console.error('Error fetching admin data:', err);
        document.getElementById('adminComplaintsBody').innerHTML = '<tr><td colspan="7" class="text-center" style="color:var(--danger)">Failed to load management data. Verify permissions.</td></tr>';
    }
}

async function updateStatus(id, newStatus) {
    try {
        const res = await fetch(`${API_URL}/complaints/${id}/status`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (res.ok) {
            showAlert('adminAlert', 'Status updated successfully!', 'success');
            loadAdminDashboard(); // Refresh stats
        } else {
            showAlert('adminAlert', 'Failed to update status', 'danger');
        }
    } catch (err) {
        showAlert('adminAlert', 'Error updating status', 'danger');
    }
}

async function deleteComplaint(id) {
    if (!confirm('Are you sure you want to delete this complaint? This action cannot be undone.')) return;

    try {
        const res = await fetch(`${API_URL}/complaints/${id}`, {
            method: 'DELETE',
            headers: { 
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (res.ok) {
            showAlert('adminAlert', 'Complaint deleted successfully!', 'success');
            document.getElementById(`row-${id}`).remove();
            loadAdminDashboard(); // Refresh stats
        } else {
            showAlert('adminAlert', 'Failed to delete complaint', 'danger');
        }
    } catch (err) {
        showAlert('adminAlert', 'Error deleting complaint', 'danger');
    }
}
