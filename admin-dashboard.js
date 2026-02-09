// admin-dashboard.js — NexOra God Mode Logic

document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("adminToken");

    // SECURITY – Redirect if no token
    if (!token) {
        window.location.href = "admin-login.html";
        return;
    }

    // Sidebar toggle logic (Matches admin-users.css)
    const sidebar = document.getElementById("sidebar");
    const menuBtn = document.getElementById("menuBtn");

    if (menuBtn && sidebar) {
        menuBtn.onclick = (e) => {
            e.stopPropagation();
            sidebar.classList.toggle("open");
        };

        // Close sidebar when tapping outside on mobile
        document.addEventListener("click", (e) => {
            if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== menuBtn) {
                sidebar.classList.remove("open");
            }
        });
    }

    // Logout logic
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.onclick = (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = "admin-login.html";
        };
    }

    // --- DATA FETCHING ---

    try {
        // Fetch User Data & Coins
        const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/admin/users", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        const data = await res.json();

        if (!data.success) {
            console.warn("Auth session invalid");
            localStorage.clear();
            window.location.href = "admin-login.html";
            return;
        }

        const users = data.users || [];

        // Update Total Users Count
        const totalUsersEl = document.getElementById("totalUsers");
        if (totalUsersEl) {
            totalUsersEl.textContent = users.length.toLocaleString();
        }

        // Update Total Coins Distributed
        const totalCoins = users.reduce((sum, u) => sum + (u.coins || 0), 0);
        const totalCoinsEl = document.getElementById("totalCoins");
        if (totalCoinsEl) {
            totalCoinsEl.textContent = totalCoins.toLocaleString();
        }

        // Logic for "System Status" or "Engine Uptime"
        // Since we removed bot counts, we show that the NexOra Engine is operational
        const systemStatus = document.getElementById("systemStatus");
        if (systemStatus) {
            systemStatus.innerHTML = '<span style="color: #00ff88;">ONLINE</span>';
        }

    } catch (err) {
        console.error("Dashboard Fetch Error:", err);
        // Fallback for UI if server is down
        if (document.getElementById("totalUsers")) {
            document.getElementById("totalUsers").textContent = "OFFLINE";
            document.getElementById("totalUsers").style.color = "#ff4444";
        }
    }
});
