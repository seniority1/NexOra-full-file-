/* ================================
   NEXORA ENGINE SECURITY GUARD
================================ */
const token = localStorage.getItem('nexoraToken');
const userId = localStorage.getItem('nexoraUserId'); // 🧠 Critical for Private Room access

if (!token) {
    window.location.href = 'login.html';
}

const API_BASE = "https://nexora-backend-qhhc.onrender.com";

// Hardened Socket connection with explicit Transports
const socket = io(API_BASE, {
    auth: { token },
    transports: ['websocket', 'polling'] 
}); 

// 🚀 Identity Handshake
socket.on("connect", () => {
    console.log("VCF Gainer Socket Connected ✅");
    if (userId) {
        socket.emit("join", userId);
        console.log(`Joined private room: ${userId}`);
    }
});

/* ================================
   MODAL & SIDEBAR LOGIC
================================ */
document.getElementById('menuBtn').onclick = () => document.getElementById('sidebar').classList.add('open');
document.getElementById('closeBtn').onclick = () => document.getElementById('sidebar').classList.remove('open');

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.onclick = () => {
        localStorage.clear();
        window.location.href = 'login.html';
    };
}

function openGainerModal() { document.getElementById('gainerModal').style.display = 'flex'; }
function closeGainerModal() { document.getElementById('gainerModal').style.display = 'none'; }
function closeListModal() { document.getElementById('listModal').style.display = 'none'; }

/* ================================
   ENGINE CORE FUNCTIONS
================================ */

// 1. Initialize Session (Owner Protected)
document.getElementById('startGainerBtn').onclick = async function() {
    const name = document.getElementById('sessionName').value.trim();
    const duration = document.getElementById('duration').value;

    if (!name) return showToast("Please enter a Session Name", "error");

    try {
        const response = await fetch(`${API_BASE}/api/vcf/create`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ name, duration })
        });

        const data = await response.json();
        if (data.success) {
            showToast("Gainer Engine Initialized!", "success");
            closeGainerModal();
            loadActiveSessions(); 
        } else {
            showToast(data.message, "error");
        }
    } catch (err) {
        showToast("Engine Connection Failed", "error");
    }
};

// 2. Load & Render Active Sessions (Strictly User-Isolated)
async function loadActiveSessions() {
    const container = document.getElementById('gainerContainer');
    const slotBadge = document.getElementById('activeSlots');
    
    if (!container) return;

    try {
        const response = await fetch(`${API_BASE}/api/vcf/active-sessions`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error("Sync Failed");

        const sessions = await response.json();
        const sessionList = Array.isArray(sessions) ? sessions : [];
        
        slotBadge.innerText = sessionList.length;
        container.innerHTML = '';

        sessionList.forEach(session => {
            // Re-join socket room for live updates for THIS user's sessions
            socket.emit("joinSession", session.sessionId);
            
            const initialCount = (session.participantCount !== undefined) ? session.participantCount : 0;
            const isCompleted = session.status === 'completed' || session.status === 'expired';
            const timerColor = isCompleted ? "#FF9100" : "#00E5FF";

            container.innerHTML += `
                <div class="deploy-card active-engine" id="card-${session.sessionId}">
                    <div class="card-header" style="display:flex; align-items:center; gap:10px; margin-bottom:15px;">
                        <span class="status-dot ${isCompleted ? '' : 'pulsing'}" style="height:10px; width:10px; background:${timerColor}; border-radius:50%;"></span>
                        <h4 style="margin:0;">${session.name}</h4>
                    </div>
                    <div class="stats-row" style="display:flex; justify-content:space-between; margin-bottom:20px;">
                        <div class="stat">
                            <label style="display:block; font-size:0.7rem; opacity:0.6;">Participants</label>
                            <span class="value live-count" data-count="${session.sessionId}">${initialCount}</span>
                        </div>
                        <div class="stat" style="text-align:right;">
                            <label style="display:block; font-size:0.7rem; opacity:0.6;">${session.status === 'completed' ? 'Expiring In' : 'Time Left'}</label>
                            <span class="value countdown" 
                                  data-expiry="${session.expiresAt}" 
                                  data-status="${session.status}" 
                                  data-completedat="${session.completedAt || ''}" 
                                  id="timer-${session.sessionId}" 
                                  style="color:${timerColor};">--:--:--</span>
                        </div>
                    </div>
                    <div class="card-actions" style="display:flex; gap:10px;">
                        <button onclick="copySessionLink('${session.sessionId}')" class="action-btn" style="flex:1;">🔗 Link</button>
                        <button onclick="viewLiveList('${session.sessionId}')" class="action-btn" style="flex:1; background:rgba(255,255,255,0.1);">👥 View</button>
                    </div>
                </div>`;
        });

        startDashboardTimers(); 

        if (sessionList.length < 5) {
            container.innerHTML += `
                <div class="deploy-card empty-slot" onclick="openGainerModal()">
                    <div class="add-icon">+</div>
                    <span>New VCF Session</span>
                </div>`;
        }
    } catch (err) {
        console.error("Dashboard Sync Error:", err);
        showToast("NexOra Engine Sync Error", "error");
    }
}

// 3. Dual-Mode Live Countdown Logic
function startDashboardTimers() {
    const timers = document.querySelectorAll('.countdown');
    timers.forEach(timer => {
        if (timer.intervalId) clearInterval(timer.intervalId);

        const update = () => {
            const now = new Date().getTime();
            const status = timer.dataset.status;
            let targetTime;

            if (status === 'active') {
                targetTime = new Date(timer.dataset.expiry).getTime();
            } else {
                const completionTime = new Date(timer.dataset.completedat).getTime();
                targetTime = completionTime ? (new Date(completionTime).getTime() + (48 * 60 * 60 * 1000)) : 0;
            }

            const diff = targetTime - now;

            if (diff <= 0 || isNaN(diff)) {
                if (status === 'active') {
                    timer.innerText = "FINISHED";
                    timer.style.color = "#00E5FF";
                } else {
                    timer.innerText = "EXPIRED";
                    timer.style.color = "#ff4757";
                }
                clearInterval(timer.intervalId);
                return;
            }

            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            
            const prefix = status === 'completed' ? "EXP: " : "";
            timer.innerText = `${prefix}${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
        };
        update();
        timer.intervalId = setInterval(update, 1000);
    });
}

/* ================================
   UTILITIES & REAL-TIME
================================ */

socket.on('gainerUpdate', (data) => {
    const countElement = document.querySelector(`[data-count="${data.sessionId}"]`);
    if (countElement && data.count !== undefined) {
        countElement.innerText = data.count;
        
        countElement.animate([
            { transform: 'scale(1.2)', color: '#fff' },
            { transform: 'scale(1)', color: '#00E5FF' }
        ], { duration: 400 });
    }
});

socket.on('sessionFinished', (data) => {
    loadActiveSessions();
});

async function viewLiveList(sessionId) {
    const listContainer = document.getElementById('participantData');
    listContainer.innerHTML = '<tr><td colspan="2" style="text-align:center; padding: 20px;">Fetching...</td></tr>';
    document.getElementById('listModal').style.display = 'flex';

    try {
        const response = await fetch(`${API_BASE}/api/vcf/list/${sessionId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const participants = await response.json();
        
        listContainer.innerHTML = ''; 
        if (!participants || participants.length === 0) {
            listContainer.innerHTML = '<tr><td colspan="2" style="text-align:center; opacity: 0.5;">No participants yet.</td></tr>';
        } else {
            participants.forEach(user => {
                listContainer.innerHTML += `
                    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                        <td style="padding: 12px;">${user.name}</td>
                        <td style="padding: 12px; color: #00E5FF;">${user.phone}</td>
                    </tr>`;
            });
        }
    } catch (err) { showToast("Could not load pool data", "error"); }
}

function copySessionLink(sessionId) {
    const joinLink = `https://nexora.org.ng/join.html?id=${sessionId}`;
    navigator.clipboard.writeText(joinLink).then(() => showToast("Link Copied!", "success"));
}

function showToast(msg, type) {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerText = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 500);
    }, 4000);
}

window.addEventListener('DOMContentLoaded', () => loadActiveSessions());
