
// 🌐 Configuration
const BACKEND_URL = "https://nexora-backend-qhhc.onrender.com";
const API_URL = `${BACKEND_URL}/api/admin`;

// 🏗️ DOM Elements
const titleInput = document.getElementById("title");
const messageInput = document.getElementById("message");
const linkInput = document.getElementById("linkInput");
const targetUserInput = document.getElementById("targetUser");
const sendBtn = document.getElementById("sendBtn");
const notificationsList = document.getElementById("notifications");
const tokenInput = document.getElementById("tokenInput");
const saveTokenBtn = document.getElementById("saveTokenBtn");
const tokenStatus = document.getElementById("tokenStatus");
const refreshBtn = document.getElementById("refreshBtn");

// 🚀 New UI Elements for Hiding Auth
const authBox = document.getElementById("authBox");
const toggleAuth = document.getElementById("toggleAuth");

// 🔐 Token Management
let TOKEN = localStorage.getItem("adminToken");

// Show auth box ONLY if token is missing
if (!TOKEN) {
    authBox.style.display = "block";
} else {
    tokenStatus.innerText = "✅ Authorized";
    tokenStatus.style.color = "#22c55e";
}

// Toggle Auth Box when clicking Gear Icon
toggleAuth.addEventListener("click", () => {
    const isHidden = authBox.style.display === "none";
    authBox.style.display = isHidden ? "block" : "none";
});

saveTokenBtn.addEventListener("click", () => {
    const newToken = tokenInput.value.trim();
    if (newToken) {
        localStorage.setItem("adminToken", newToken);
        TOKEN = newToken;
        tokenStatus.innerText = "✅ Token Saved!";
        tokenStatus.style.color = "#22c55e";
        tokenInput.value = "";
        
        // 🚀 Auto-hide box after success
        setTimeout(() => {
            authBox.style.display = "none";
        }, 1500);
        
        fetchNotifications();
    }
});

// 📥 Fetch existing notifications (History)
async function fetchNotifications() {
    if (!TOKEN) return;
    
    try {
        const res = await fetch(`${API_URL}/notifications`, {
            headers: { Authorization: `Bearer ${TOKEN}` },
        });
        const data = await res.json();
        
        if (data.success) {
            renderNotifications(data.notifications);
        }
    } catch (err) {
        console.error("❌ Failed to fetch notifications:", err);
    }
}

// 🖼️ Render notifications with WhatsApp Link & Delete Button
function renderNotifications(notifications) {
    notificationsList.innerHTML = "";
    if (!notifications || notifications.length === 0) {
        notificationsList.innerHTML = "<li style='color: #94a3b8; text-align: center; list-style: none; padding: 20px;'>No recent notifications in history.</li>";
        return;
    }

    notifications.forEach((n) => {
        const li = document.createElement("li");
        const isPrivate = n.targetUser && n.targetUser.trim() !== "";
        const targetLabel = isPrivate ? `🎯 Private: ${n.targetUser}` : "📢 Global Broadcast";
        
        const linkBadge = n.link 
            ? `<span class="notif-link-badge">🔗 Link: ${n.link}</span>` 
            : "";
        
        li.innerHTML = `
            <div class="notif-header">
                <strong>${n.title}</strong>
                <button class="delete-btn" onclick="deleteNotification('${n._id}')">Delete</button>
            </div>
            <p style="color: #cbd5e1; margin: 8px 0; font-size: 14px;">${n.message}</p>
            ${linkBadge}
            <small style="font-size: 11px; color: #64748b; display: block; margin-top: 10px;">
                ${targetLabel} • ${new Date(n.createdAt).toLocaleString()}
            </small>
        `;
        notificationsList.appendChild(li);
    });
}

// 🗑️ Delete Notification Logic
async function deleteNotification(id) {
    if (!confirm("Are you sure you want to delete this notification?")) return;

    try {
        const res = await fetch(`${API_URL}/notifications/${id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${TOKEN}` },
        });

        const data = await res.json();
        if (data.success) {
            fetchNotifications(); 
        } else {
            alert(data.message || "Failed to delete notification");
        }
    } catch (err) {
        console.error("❌ Delete error:", err);
        alert("Error connecting to server.");
    }
}

window.deleteNotification = deleteNotification;

// 🚀 Dispatch a new notification
sendBtn.addEventListener("click", async () => {
    const title = titleInput.value.trim();
    const message = messageInput.value.trim();
    const link = linkInput.value.trim(); 
    const targetUser = targetUserInput.value.trim();

    if (!TOKEN) {
        authBox.style.display = "block";
        return alert("Please save an Admin Token first!");
    }
    if (!title || !message) return alert("Title and message are required");

    try {
        const res = await fetch(`${API_URL}/broadcast`, { 
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${TOKEN}`,
            },
            body: JSON.stringify({ title, message, targetUser, link }),
        });

        const data = await res.json();
        if (data.success) {
            titleInput.value = "";
            messageInput.value = "";
            linkInput.value = "";
            targetUserInput.value = "";
            
            alert(targetUser ? `Private message sent to ${targetUser}` : "Global broadcast sent!");
            fetchNotifications();
        } else {
            alert(data.message || "Failed to send notification");
        }
    } catch (err) {
        console.error("❌ Failed to send notification:", err);
        alert("Server error. Check backend logs.");
    }
});

// 🔄 Manual Refresh
refreshBtn.addEventListener("click", fetchNotifications);

// ⚡ Socket.IO Real-time Connection
const socket = io(BACKEND_URL);
socket.on("connect", () => console.log("Connected to Broadcast System"));
socket.on("newNotification", () => fetchNotifications());

// Initial load
fetchNotifications();