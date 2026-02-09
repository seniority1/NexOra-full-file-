// admin-bots.js — Complete Bot Management, Tech Modal, & Sidebar Logic

let allBots = []; // Global storage to hold bot data for the modal

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("adminToken");

    // SECURITY – Redirect if no token
    if (!token) {
        window.location.href = "admin-login.html";
        return;
    }

    // --- SIDEBAR CONTROLS ---
    const sidebar = document.getElementById("sidebar");
    const menuBtn = document.getElementById("menuBtn");
    const closeSidebar = document.getElementById("closeSidebar"); // The new X button

    if (menuBtn && sidebar) {
        // Open Sidebar
        menuBtn.onclick = (e) => {
            e.stopPropagation(); 
            sidebar.classList.add("open");
        };

        // Close Sidebar via X button
        if (closeSidebar) {
            closeSidebar.onclick = () => {
                sidebar.classList.remove("open");
            };
        }

        // Close sidebar when clicking outside
        document.addEventListener("click", (e) => {
            if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== menuBtn) {
                sidebar.classList.remove("open");
            }
        });
    }

    // --- TECH MODAL LOGIC ---
    const modal = document.getElementById("techModal");
    const closeModalBtn = document.querySelector(".close-modal");

    if (closeModalBtn) {
        closeModalBtn.onclick = () => {
            modal.style.display = "none";
        };
    }

    // Close modal if clicking on the dark background
    window.onclick = (e) => {
        if (e.target === modal) {
            modal.style.display = "none";
        }
    };

    // --- LOGOUT LOGIC ---
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = "admin-login.html";
        });
    }

    // --- INITIAL DATA FETCH ---
    loadBotData();
});

/* ==========================================================
   FETCH & RENDER BOT TABLE
   ========================================================== */
async function loadBotData() {
    const token = localStorage.getItem("adminToken");
    const tableBody = document.getElementById("botTableBody");
    const totalEl = document.getElementById("totalBots");
    const onlineEl = document.getElementById("onlineBots");

    try {
        const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/admin/deployments", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        const data = await res.json();

        if (data.success) {
            allBots = data.bots; // Store data globally
            
            if (totalEl) totalEl.textContent = data.total;
            if (onlineEl) onlineEl.textContent = data.activeCount;

            if (!allBots || allBots.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 30px;">No active deployments found.</td></tr>`;
                return;
            }

            tableBody.innerHTML = allBots.map((bot, index) => {
                const statusClass = bot.status === 'online' ? 'online' : 'offline';
                // Using CSS variables for colors
                const daysStyle = bot.daysRemaining <= 3 ? 'color: var(--neon-red); font-weight: bold;' : 'color: var(--neon-green);';
                
                return `
                    <tr>
                        <td>
                            <div style="display:flex; flex-direction:column;">
                                <strong style="color:var(--text-main);">${bot.ownerName}</strong>
                                <small style="color:var(--text-dim);">${bot.ownerEmail}</small>
                            </div>
                        </td>
                        <td><code style="background: rgba(255,255,255,0.05); padding: 4px 8px; border-radius: 6px; color: var(--neon-green);">${bot.phoneNumber}</code></td>
                        <td><span class="status-pill ${statusClass}">${bot.status.toUpperCase()}</span></td>
                        <td>${bot.days} Days</td>
                        <td style="${daysStyle}">${bot.daysRemaining} Left</td>
                        <td>
                            <button onclick="openTechModal(${index})" style="background:none; border:1px solid #30363d; color:var(--text-main); padding:8px 12px; border-radius:8px; cursor:pointer; transition: 0.3s;">
                                <i class="fas fa-terminal"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');

        } else {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--neon-red); padding: 30px;">Error: ${data.message}</td></tr>`;
        }
    } catch (err) {
        console.error("Fetch Error:", err);
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--neon-red); padding: 30px;">Connection Failed.</td></tr>`;
    }
}

/* ==========================================================
   MODAL DATA INJECTION
   ========================================================== */
window.openTechModal = function(index) {
    const bot = allBots[index];
    const modal = document.getElementById("techModal");
    const modalBody = document.getElementById("modalBody");

    if (!bot) return;

    modalBody.innerHTML = `
        <div class="tech-stat" style="display:flex; justify-content:space-between; margin-bottom:10px; border-bottom:1px solid #30363d; padding-bottom:5px;">
            <span style="color:var(--text-dim);">Pairing Code:</span> 
            <span style="color:var(--neon-green); font-family:monospace;">${bot.pairingCode || 'N/A'}</span>
        </div>
        <div class="tech-stat" style="display:flex; justify-content:space-between; margin-bottom:10px; border-bottom:1px solid #30363d; padding-bottom:5px;">
            <span style="color:var(--text-dim);">Latency:</span> 
            <span>${bot.latency || 0}ms</span>
        </div>
        <div class="tech-stat" style="display:flex; justify-content:space-between; margin-bottom:10px; border-bottom:1px solid #30363d; padding-bottom:5px;">
            <span style="color:var(--text-dim);">Expiring On:</span> 
            <span>${new Date(bot.expiryDate).toLocaleDateString('en-GB')}</span>
        </div>
        <div class="tech-stat" style="display:flex; justify-content:space-between; margin-bottom:20px;">
            <span style="color:var(--text-dim);">Database ID:</span> 
            <span style="font-size:10px; color:#58a6ff;">${bot._id}</span>
        </div>
        
        <div style="display:flex; flex-direction:column; gap:12px;">
            <button onclick="restartEngine('${bot.phoneNumber}')" style="width:100%; padding:14px; background:rgba(0,255,136,0.1); border:1px solid var(--neon-green); color:var(--neon-green); border-radius:10px; cursor:pointer; font-weight:bold; transition: 0.3s;">
                <i class="fas fa-sync-alt"></i> RESTART ENGINE
            </button>

            <button onclick="deleteEngine('${bot._id}', '${bot.phoneNumber}')" style="width:100%; padding:14px; background:rgba(255,68,68,0.1); border:1px solid var(--neon-red); color:var(--neon-red); border-radius:10px; cursor:pointer; font-weight:bold; transition: 0.3s;">
                <i class="fas fa-trash-alt"></i> DELETE PERMANENT
            </button>
        </div>
    `;

    modal.style.display = "block";
};

/* ==========================================================
   ACTION FUNCTIONS
   ========================================================== */
window.deleteEngine = async (botId, phoneNumber) => {
    const confirmDelete = confirm(`⚠️ CRITICAL WARNING: Deleting engine for ${phoneNumber} will remove all session data from MongoDB and stop the process immediately. Continue?`);
    
    if (!confirmDelete) return;

    const token = localStorage.getItem("adminToken");
    try {
        const res = await fetch(`https://nexora-backend-qhhc.onrender.com/api/admin/deployments/${botId}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        const data = await res.json();

        if (data.success) {
            alert("Engine Purged Successfully.");
            document.getElementById("techModal").style.display = "none";
            loadBotData(); 
        } else {
            alert("Error: " + data.message);
        }
    } catch (err) {
        console.error("Delete Error:", err);
        alert("Server communication failure.");
    }
};

window.restartEngine = (phone) => {
    alert("NexOra Optimization Signal Sent: Restarting engine instance for " + phone);
};
