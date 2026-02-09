// admin-users.js — NexOra User Management & Sidebar Logic

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("adminToken");

    // SECURITY – Redirect if no token
    if (!token) {
        window.location.href = "admin-login.html";
        return;
    }

    // --- SIDEBAR CONTROLS ---
    const menuBtn = document.getElementById("menuBtn");
    const closeSidebar = document.getElementById("closeSidebar");
    const sidebar = document.getElementById("sidebar");
    const logoutBtn = document.getElementById("logoutBtn");

    if (menuBtn && sidebar) {
        menuBtn.onclick = (e) => {
            e.stopPropagation();
            sidebar.classList.add("open");
        };

        if (closeSidebar) {
            closeSidebar.onclick = () => sidebar.classList.remove("open");
        }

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

    // --- HELPER FUNCTION: Time Ago Logic ---
    function timeAgo(date) {
        if (!date) return "Never";
        
        const now = new Date();
        const past = new Date(date);
        const seconds = Math.floor((now - past) / 1000);

        if (seconds < 60) return `${seconds}s ago`;
        
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        
        const days = Math.floor(hours / 24);
        if (days < 7) return `${days}d ago`;
        
        const weeks = Math.floor(days / 7);
        if (weeks < 4) return `${weeks}w ago`;
        
        const months = Math.floor(days / 30);
        if (months < 12) return `${months}mo ago`;
        
        const years = Math.floor(days / 365);
        return `${years}y ago`;
    }

    // --- USER MANAGEMENT LOGIC ---
    const userTableBody = document.getElementById("userTableBody");
    const totalUsersEl = document.getElementById("totalUsers");
    const userSearch = document.getElementById("userSearch");
    let allUsers = [];

    // Fetch Users
    async function fetchUsers() {
        try {
            const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/admin/users", {
                headers: { "Authorization": `Bearer ${token}` }
            });
            const data = await res.json();

            if (data.success) {
                allUsers = data.users;
                totalUsersEl.textContent = allUsers.length.toLocaleString();
                renderTable(allUsers);
            } else {
                userTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--neon-red);">Failed to load users.</td></tr>`;
            }
        } catch (err) {
            console.error("Fetch Error:", err);
            userTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--neon-red);">Server Connection Error.</td></tr>`;
        }
    }

    // Render Table Rows
function renderTable(users) {
    if (users.length === 0) {
        userTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px;">No users found matching that criteria.</td></tr>`;
        return;
    }

    userTableBody.innerHTML = users.map(user => {
        const dateObj = new Date(user.createdAt);
        const joinedDate = dateObj.toLocaleDateString('en-GB'); 
        
        // 1. Calculate the relative time string
        const lastActiveStatus = user.lastLoginAt ? timeAgo(user.lastLoginAt) : "Never";

        // 2. Color logic: Check if login was within the last 24 hours
        let statusColor = "var(--text-dim)"; // Default (Never or old)
        let glowClass = "";
        
        if (user.lastLoginAt) {
            const lastActiveDate = new Date(user.lastLoginAt);
            const hoursSinceLogin = (new Date() - lastActiveDate) / (1000 * 60 * 60);

            if (hoursSinceLogin <= 24) {
                statusColor = "var(--neon-green)"; // Vibrant green for active
                glowClass = "active-glow"; // Optional: adding a class for a neon effect
            }
        }

        return `
            <tr>
                <td>
                    <strong>${user.name || 'Unknown User'}</strong>
                    <small style="display:block; color:var(--text-dim);">${user.email}</small>
                </td>
                <td><span style="color:var(--neon-green); font-weight:bold;">${(user.coins || 0).toLocaleString()}</span></td>
                <td>${joinedDate}</td>
                <td style="color:${statusColor}; font-weight: 500;">
                    <i class="far fa-clock" style="font-size: 0.85em;"></i> 
                    <span class="${glowClass}">${lastActiveStatus}</span>
                </td>
                <td>
                    <button onclick="deleteUser('${user._id}')" class="delete-btn">
                        <i class="fas fa-trash-alt"></i> Delete
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}


    // Search Logic
    userSearch.addEventListener("input", (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allUsers.filter(u => 
            (u.name && u.name.toLowerCase().includes(term)) || 
            u.email.toLowerCase().includes(term)
        );
        renderTable(filtered);
    });

    /**
     * DELETE USER LOGIC
     * Matches Backend Router: router.delete("/users/:id", verifyAdmin, deleteUserAccount);
     */
    window.deleteUser = async (userId) => {
        const confirmation = confirm("CRITICAL ACTION: This will permanently delete the User Account and ALL their active Bot Deployments. Proceed?");
        if (!confirmation) return;

        try {
            const res = await fetch(`https://nexora-backend-qhhc.onrender.com/api/admin/users/${userId}`, {
                method: "DELETE",
                headers: { 
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const contentType = res.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                throw new Error("Invalid Server Response");
            }

            const data = await res.json();

            if (data.success) {
                alert(data.message);
                allUsers = allUsers.filter(u => u._id !== userId);
                totalUsersEl.textContent = allUsers.length.toLocaleString();
                renderTable(allUsers);
            } else {
                alert("NexOra Error: " + data.message);
            }
        } catch (err) {
            console.error("Deletion Failed:", err);
            alert("Execution Failure: Failed to connect to the User Management Node.");
        }
    };

    fetchUsers();

    // Auto-refresh the relative times every 60 seconds without hitting the server
    setInterval(() => {
        if (allUsers.length > 0) renderTable(allUsers);
    }, 60000);
});
