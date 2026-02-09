/* ==== NexOra Settings Logic ==== */

// API Base URL
const API_BASE = "https://nexora-backend-qhhc.onrender.com/api/user";

// 🔑 UPDATED: Using matching keys from your login script
const userEmail = localStorage.getItem("nexoraEmail"); 
const userToken = localStorage.getItem("nexoraToken"); 

// 🛡️ Safety: Fix for the "console.warn is not a function" error
if (typeof console.warn !== 'function') {
    console.warn = function(msg) { console.log("WARN: " + msg); };
}

document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 NexOra Settings Initializing...");

    // 1. Sidebar Toggle Logic
    const menuBtn = document.getElementById('menuBtn');
    const closeBtn = document.getElementById('closeBtn');
    const sidebar = document.getElementById('sidebar');

    if (menuBtn && sidebar) {
        menuBtn.addEventListener('click', () => sidebar.classList.add('active'));
    }
    if (closeBtn && sidebar) {
        closeBtn.addEventListener('click', () => sidebar.classList.remove('active'));
    }

    // 2. Logout Others Button Listener
    const logoutBtn = document.getElementById('logoutOthersBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logoutAllOthers);
    }

    // 3. Initialize Data & Auth Check
    if (!userEmail || !userToken) {
        showToast("Session missing. Please login again.");
        console.warn("Missing nexoraEmail or nexoraToken in localStorage.");
    } else {
        loadSettings();
    }
});

// 🧠 Load preferences and sessions from Backend
async function loadSettings() {
    try {
        // Fetch User Info (contains preferences)
        const infoRes = await fetch(`${API_BASE}/info?email=${userEmail}`, {
            headers: { "Authorization": `Bearer ${userToken}` }
        });
        const infoData = await infoRes.json();

        if (infoData.success && infoData.preferences) {
            syncToggles(infoData.preferences);
        }

        // Fetch Sessions
        const sessionRes = await fetch(`${API_BASE}/get-sessions?email=${userEmail}`, {
            headers: { "Authorization": `Bearer ${userToken}` }
        });
        const sessionData = await sessionRes.json();

        if (sessionData.success) {
            renderSessions(sessionData.sessions);
        }
    } catch (err) {
        console.error("❌ Error loading settings:", err);
        showToast("Failed to sync with server.");
    }
}

// 🔄 Sync Toggle Switches with Database State
function syncToggles(prefs) {
    const toggleIds = ['deployAlerts', 'broadcastAlerts', 'txAlerts'];
    
    toggleIds.forEach(id => {
        const toggleEl = document.getElementById(id);
        if (toggleEl) {
            // Set the checkbox state based on Database (default to true)
            toggleEl.checked = prefs[id] !== false;

            // Handle toggle changes
            toggleEl.onchange = async (e) => {
                await updatePreferenceInBackend(id, e.target.checked);
            };
        }
    });
}

// 📡 Send preference update to Backend
async function updatePreferenceInBackend(field, value) {
    try {
        const res = await fetch(`${API_BASE}/update-preferences`, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${userToken}` 
            },
            body: JSON.stringify({
                email: userEmail,
                preferences: { [field]: value }
            })
        });
        const data = await res.json();
        if (data.success) {
            showToast(`${field.replace('Alerts', '')} preference updated!`);
        }
    } catch (err) {
        console.error("Failed to save preference:", err);
        showToast("Connection error.");
    }
}

// 📱 Render Session List
function renderSessions(sessions) {
    const sessionList = document.getElementById('sessionList');
    if (!sessionList) return;

    // 1. Update Current Device block
    const current = sessions.find(s => s.token === userToken);
    const activeBlock = sessionList.querySelector('.active-session');
    
    if (activeBlock && current) {
        const browserMatch = current.device.match(/(firefox|chrome|safari|edg|opr)/ig);
        const browserName = browserMatch ? browserMatch[0] : "Primary Device";
        activeBlock.querySelector('strong').innerText = `Current Device (${browserName})`;
        activeBlock.querySelector('span').innerText = `${current.ip || 'Unknown IP'} • Active Now`;
    }

    // 2. Clear old "other" entries
    const oldOthers = sessionList.querySelectorAll('.session-item:not(.active-session)');
    oldOthers.forEach(el => el.remove());

    // 3. Render Other Sessions
    const others = sessions.filter(s => s.token !== userToken);
    others.forEach(s => {
        const browserMatch = s.device.match(/(firefox|chrome|safari|edg|opr)/ig);
        const browserName = browserMatch ? browserMatch[0] : "Other Device";
        
        const div = document.createElement('div');
        div.className = 'session-item';
        div.innerHTML = `
            <div class="session-info">
                <strong>${browserName}</strong>
                <span>${s.ip || 'Unknown IP'} • ${new Date(s.lastActive).toLocaleDateString()}</span>
            </div>
            <span class="status-label" style="background: rgba(255,255,255,0.05); color: #aaa;">Logged In</span>
        `;
        sessionList.appendChild(div);
    });
}

// 🚪 Kill other sessions
async function logoutAllOthers() {
    if (!confirm("This will log you out of all other devices. Continue?")) return;

    try {
        const res = await fetch(`${API_BASE}/logout-others`, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${userToken}` 
            },
            body: JSON.stringify({
                email: userEmail,
                currentToken: userToken
            })
        });

        const data = await res.json();
        if (data.success) {
            showToast("All other devices logged out.");
            loadSettings(); 
        }
    } catch (err) {
        console.error("Logout Others Error:", err);
        showToast("Could not clear sessions.");
    }
}

// 🍞 Utility: Toast Notification
function showToast(message) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa fa-check-circle"></i> ${message}`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
        if (container.childNodes.length === 0) container.remove();
    }, 3000);
}
