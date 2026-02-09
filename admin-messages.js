// admin-messages.js — NexOra Message Node Controller

const BACKEND_URL = "https://nexora-backend-qhhc.onrender.com/api/contact/";
const messagesDiv = document.getElementById("messages");
const token = localStorage.getItem("adminToken");

/**
 * Helper: Time Ago Logic for NexOra Dashboard
 */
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

/**
 * Fetch and render all user messages
 */
async function fetchMessages() {
    // NexOra themed loading state (Only show on first load)
    if (messagesDiv.innerHTML.trim() === "") {
        messagesDiv.innerHTML = `
            <div style="text-align:center; padding:50px; color:var(--text-dim);">
                <i class="fas fa-spinner fa-spin fa-2x"></i>
                <p style="margin-top:15px;">Synchronizing message feed...</p>
            </div>`;
    }

    try {
        const response = await fetch(BACKEND_URL, {
            method: 'GET',
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const messages = await response.json();

        if (!Array.isArray(messages) || messages.length === 0) {
            messagesDiv.innerHTML = `
                <div style="text-align:center; padding:50px; color:var(--text-dim);">
                    <i class="fas fa-envelope-open fa-2x"></i>
                    <p style="margin-top:15px;">The message ledger is currently empty.</p>
                </div>`;
            return;
        }

        // Render using timeAgo and your original keys: msg.name, msg.email, msg.message
        messagesDiv.innerHTML = messages.map(msg => {
            const relativeTime = timeAgo(msg.createdAt);
            const exactTime = new Date(msg.createdAt).toLocaleString();

            return `
                <div class="message-card" id="msg-${msg._id}">
                    <div class="msg-header">
                        <span class="user-tag"><i class="fas fa-user-circle"></i> ${msg.email}</span>
                        <span class="msg-time" title="${exactTime}">
                            <i class="far fa-clock" style="font-size: 0.9em;"></i> ${relativeTime}
                        </span>
                    </div>
                    <div class="msg-body">
                        <p style="color:var(--neon-green); font-size: 12px; margin-bottom: 5px; font-weight:bold;">
                            Sender: ${msg.name}
                        </p>
                        <div style="white-space: pre-wrap;">${msg.message}</div>
                    </div>
                    <div class="msg-footer">
                        <button onclick="deleteMessage('${msg._id}')" class="delete-btn">
                            <i class="fas fa-trash-alt"></i> Delete
                        </button>
                        <a href="mailto:${msg.email}" class="refresh-btn" style="text-decoration:none; font-size:12px;">
                            <i class="fas fa-reply"></i> Secure Reply
                        </a>
                    </div>
                </div>
            `;
        }).join('');

    } catch (error) {
        console.error("NexOra Sync Error:", error);
        messagesDiv.innerHTML = `
            <div style="text-align:center; padding:50px; color:var(--neon-red);">
                <i class="fas fa-exclamation-triangle fa-2x"></i>
                <p style="margin-top:15px;">Critical connection failure to Message Node.</p>
            </div>`;
    }
}

/**
 * Remove a specific message 
 * Integrates with NexOra Engine cleanup logic
 */
async function deleteMessage(id) {
    if (!confirm("Confirm permanent deletion of this message record?")) return;

    try {
        const response = await fetch(`${BACKEND_URL}${id}`, {
            method: 'DELETE',
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.ok) {
            // Smooth UI removal
            const element = document.getElementById(`msg-${id}`);
            if (element) {
                element.style.opacity = '0';
                element.style.transform = 'translateX(20px)';
            }
            setTimeout(() => fetchMessages(), 300);
        } else {
            alert("Action failed: Node rejected the delete request.");
        }
    } catch (err) {
        console.error("Delete Error:", err);
        alert("Server error during deletion.");
    }
}

// Initial pull on page load
document.addEventListener("DOMContentLoaded", fetchMessages);

// 🔥 Auto-refresh messages every 60 seconds to keep "Time Ago" accurate
setInterval(fetchMessages, 60000);
