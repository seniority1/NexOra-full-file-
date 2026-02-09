// admin-gifted.js — NexOra Gift Logs & Sidebar Logic

let giftLogs = [];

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
    const logoutBtn = document.getElementById("logoutBtn");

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

    // --- LOGOUT LOGIC ---
    if (logoutBtn) {
        logoutBtn.onclick = (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = "admin-login.html";
        };
    }

    // --- SEARCH LOGIC ---
    const searchInput = document.getElementById("giftSearch");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = giftLogs.filter(log => 
                (log.name && log.name.toLowerCase().includes(term)) || 
                (log.email && log.email.toLowerCase().includes(term))
            );
            renderGifts(filtered);
        });
    }

    loadGiftLogs();
});

/* ==========================================================
   FETCH & CALCULATE GIFT DATA
   ========================================================== */
async function loadGiftLogs() {
    const token = localStorage.getItem("adminToken");
    const tableBody = document.getElementById("giftTableBody");

    try {
        const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/admin/gifted", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();

        if (data.success) {
            // Using data.gifts as per your Controller
            giftLogs = data.gifts; 
            
            // Update Stats UI
            const totalCoins = giftLogs.reduce((sum, log) => sum + (Number(log.amount) || 0), 0);
            
            const countEl = document.getElementById("totalGiftedCount");
            const coinsEl = document.getElementById("totalCoinsGifted");

            if (countEl) countEl.textContent = giftLogs.length.toLocaleString();
            if (coinsEl) coinsEl.textContent = totalCoins.toLocaleString();
            
            renderGifts(giftLogs);
        } else {
            tableBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--neon-red); padding:20px;">${data.message}</td></tr>`;
        }
    } catch (err) {
        console.error("Fetch error:", err);
        tableBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--neon-red); padding:20px;">Server Connection Failed</td></tr>`;
    }
}

/* ==========================================================
   RENDER TABLE DATA
   ========================================================== */
function renderGifts(logs) {
    const tableBody = document.getElementById("giftTableBody");
    
    if (!logs || logs.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:30px; color:var(--text-dim);">No gifting history found.</td></tr>`;
        return;
    }

    tableBody.innerHTML = logs.map(log => {
        const dateObj = new Date(log.date || Date.now());
        
        return `
            <tr>
                <td>
                    <strong style="color:var(--text-main);">${log.name || 'Unknown User'}</strong><br>
                    <small style="color:var(--text-dim);">${log.email || 'N/A'}</small>
                </td>
                <td style="color:var(--neon-green); font-weight:bold;">
                    <i class="fas fa-plus-circle"></i> ${Number(log.amount).toLocaleString()}
                </td>
                <td><span style="color:var(--neon-green);">Admin System</span></td>
                <td>
                    ${dateObj.toLocaleDateString('en-GB')}<br>
                    <small style="color:var(--text-dim);">${dateObj.toLocaleTimeString('en-GB', {hour: '2-digit', minute:'2-digit'})}</small>
                </td>
            </tr>
        `;
    }).join('');
}

/* ==========================================================
   EXPORT & CLEANUP ACTIONS
   ========================================================== */
window.downloadGiftCSV = function() {
    if (giftLogs.length === 0) return alert("No data to download!");

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Recipient Name,Email,Amount,Date,Time\n";

    giftLogs.forEach(log => {
        const dateObj = new Date(log.date || Date.now());
        const date = dateObj.toLocaleDateString('en-GB');
        const time = dateObj.toLocaleTimeString('en-GB');
        const row = `"${log.name}","${log.email}","${log.amount}","${date}","${time}"`;
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `NexOra_Gift_Logs_${new Date().toLocaleDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

window.clearAllGiftLogs = async function() {
    const confirmWipe = confirm("⚠️ CRITICAL ACTION: This will permanently wipe all gifting records. This cannot be undone. Proceed?");
    
    if (!confirmWipe) return;

    const token = localStorage.getItem("adminToken");
    try {
        const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/admin/gift-logs/clear", {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();

        if (data.success) {
            alert("Ledger wiped successfully.");
            loadGiftLogs(); 
        } else {
            alert("Error: " + data.message);
        }
    } catch (err) {
        alert("Failed to communicate with server.");
    }
};
