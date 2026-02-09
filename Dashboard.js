// === NexOra Dashboard Sidebar Control ===
const sidebar = document.getElementById("sidebar");
const menuBtn = document.getElementById("menuBtn");
const closeBtn = document.getElementById("closeBtn");

// 🌫️ Optional overlay for mobile blur background
const overlay = document.createElement("div");
overlay.id = "overlay";
overlay.style.cssText = `
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(3px);
  display: none;
  z-index: 5;
  transition: opacity 0.3s ease;
`;
document.body.appendChild(overlay);

// 🟩 Open sidebar
menuBtn.addEventListener("click", () => {
  sidebar.classList.add("open");
  overlay.style.display = "block";
  setTimeout(() => (overlay.style.opacity = "1"), 10);
});

// ❌ Close sidebar
closeBtn.addEventListener("click", () => {
  sidebar.classList.remove("open");
  overlay.style.opacity = "0";
  setTimeout(() => (overlay.style.display = "none"), 300);
});

// 💫 Close when clicking overlay
overlay.addEventListener("click", () => {
  sidebar.classList.remove("open");
  overlay.style.opacity = "0";
  setTimeout(() => (overlay.style.display = "none"), 300);
});

// 🧠 LOAD LIVE DATA (Coins, Active Bots, Activity)
document.addEventListener("DOMContentLoaded", async () => {
  const usernameEl = document.querySelector(".username");
  const coinBalanceEl = document.getElementById("coinBalance");
  const activeBotsCountEl = document.getElementById("activeBotsCount");
  const activityListEl = document.getElementById("activityList");

  const token = localStorage.getItem("nexoraToken");
  const userEmail = localStorage.getItem("nexoraEmail");

  if (!token || !userEmail) {
    window.location.href = "login.html";
    return;
  }

  try {
    // 1. Fetch User Profile (Coins & Name)
    const profileRes = await fetch(`https://nexora-backend-qhhc.onrender.com/api/user/info?email=${userEmail}`, {
        headers: { "Authorization": `Bearer ${token}` }
    });
    const profileData = await profileRes.json();

    if (profileRes.ok) {
        usernameEl.textContent = `${profileData.name} 👋`;
        coinBalanceEl.textContent = (profileData.coins || 0).toLocaleString() + " NexCoins";
    }

    // 2. Fetch Active Deployments
    const botRes = await fetch("https://nexora-backend-qhhc.onrender.com/api/bot/user-bots", {
        headers: { "Authorization": `Bearer ${token}` }
    });
    const botData = await botRes.json();

    if (botRes.ok && botData.bots) {
        const bots = botData.bots;
        const onlineCount = bots.filter(b => b.status === "online").length;
        
        if(activeBotsCountEl) activeBotsCountEl.textContent = `${onlineCount} Active / ${bots.length} Total`;

        if (bots.length > 0) {
            activityListEl.innerHTML = bots.map(bot => `
                <div class="activity-item" style="background: #1a1a1a; padding: 12px; border-radius: 10px; margin-bottom: 10px; border-left: 4px solid ${bot.status === 'online' ? '#00ff88' : '#ff4444'}; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <p style="margin: 0; font-weight: bold; color: #fff;">${bot.phoneNumber}</p>
                        <small style="color: #888;">Instance Status</small>
                    </div>
                    <span class="status-badge" style="background: ${bot.status === 'online' ? '#00ff8822' : '#ff444422'}; color: ${bot.status === 'online' ? '#00ff88' : '#ff4444'}; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold;">
                        ${bot.status.toUpperCase()}
                    </span>
                </div>
            `).join('');
        } else {
            activityListEl.innerHTML = `<p style="color: #666; text-align:center;">No active deployments found.</p>`;
        }
    }

    // 3. Fetch notifications
    fetchNotifications(userEmail);

  } catch (err) {
    console.error("❌ Dashboard Sync Error:", err);
    usernameEl.textContent = "Empire User 👋";
  }
});



// ==================== USER NOTIFICATIONS ====================
const notifBtn = document.getElementById("notifBtn");
const notifCount = document.getElementById("notifCount");
const notifSound = document.getElementById("notifSound"); // 🔊 Sound Element

const notifDropdown = document.createElement("div");
notifDropdown.id = "notifDropdown";
notifDropdown.style.cssText = `
  position: absolute;
  right: 0;
  top: 50px;
  width: 320px;
  max-height: 450px;
  overflow-y: auto;
  background: #0f172a;
  border: 1px solid #a855f7;
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.6);
  display: none;
  z-index: 1000;
`;
notifBtn.parentElement.appendChild(notifDropdown);

let notifications = [];
let soundInterval = null; // ⏱️ Interval Tracker

// 🔊 Function to play the sound reminder
function playNotifSound() {
  const currentEmail = localStorage.getItem("nexoraEmail");
  const unreadCount = notifications.filter(n => !n.readBy?.includes(currentEmail)).length;

  // Play ONLY if there are unread items AND the dropdown is closed
  if (unreadCount > 0 && notifDropdown.style.display !== "block") {
    if (notifSound) {
      notifSound.play().catch(() => console.log("Audio play blocked until user interaction."));
    }
  } else {
    stopSoundReminder();
  }
}

// ⏱️ Start recurring 2-minute reminder + Visual Pulse
function startSoundReminder() {
  if (!soundInterval) {
    playNotifSound(); // Play once immediately
    
    // 🚀 Add Pulse Animation to Badge
    if (notifCount) notifCount.classList.add("pulse-active");
    
    soundInterval = setInterval(playNotifSound, 120000); // Repeat every 2 mins
  }
}

// 🛑 Stop the reminder + Remove Visual Pulse
function stopSoundReminder() {
  if (soundInterval) {
    clearInterval(soundInterval);
    soundInterval = null;
    
    // 🚀 Remove Pulse Animation
    if (notifCount) notifCount.classList.remove("pulse-active");
  }
}

async function fetchNotifications(email) {
  try {
    const res = await fetch(`https://nexora-backend-qhhc.onrender.com/api/user/notifications?email=${email}`);
    notifications = await res.json();
    updateNotifUI();

    // Check if we need to start the sound/pulse reminder
    const unreadCount = notifications.filter(n => !n.readBy?.includes(email)).length;
    if (unreadCount > 0) {
      startSoundReminder();
    }
  } catch (err) {
    console.error("❌ Error fetching notifications:", err);
  }
}

function updateNotifUI() {
  const currentEmail = localStorage.getItem("nexoraEmail");
  const unreadCount = notifications.filter(n => !n.readBy?.includes(currentEmail)).length;

  if (notifCount) {
    notifCount.style.display = unreadCount > 0 ? "flex" : "none";
    notifCount.textContent = unreadCount;
  }

  notifDropdown.innerHTML = notifications.length > 0 ? notifications
    .map(n => {
      const isPrivate = n.targetUser && n.targetUser.trim() !== "";
      const isRead = n.readBy?.includes(currentEmail);

      const actionButton = n.link ? `
        <a href="${n.link}" target="_blank" style="
          display: inline-block;
          margin-top: 10px;
          background: #25d366;
          color: white;
          padding: 6px 14px;
          border-radius: 20px;
          text-decoration: none;
          font-size: 11px;
          font-weight: bold;
          text-align: center;
          transition: all 0.2s;
        ">
          📱 Join WhatsApp Channel
        </a>
      ` : "";

      return `
        <div style="
          background: ${isRead ? '#1e293b' : '#3b0762'}; 
          padding: 12px; 
          margin-bottom: 8px; 
          border-radius: 8px; 
          border-left: ${isPrivate ? '4px solid #00ff88' : 'none'};
        ">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <small style="color: ${isPrivate ? '#00ff88' : '#a855f7'}; font-weight: bold; font-size: 10px; text-transform: uppercase;">
              ${isPrivate ? '📩 Direct Message' : '📢 Broadcast'}
            </small>
            <small style="color: #94a3b8; font-size: 10px;">${new Date(n.createdAt).toLocaleDateString()}</small>
          </div>
          <strong style="display: block; color: white; font-size: 14px; margin-bottom: 2px;">${n.title}</strong>
          <p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.4;">${n.message}</p>
          ${actionButton}
        </div>
      `;
    }).join("") : `<p style="color:#888; text-align:center; padding: 20px;">No notifications yet.</p>`;
}

notifBtn.addEventListener("click", async (e) => {
  e.stopPropagation();
  const isOpen = notifDropdown.style.display === "block";
  notifDropdown.style.display = isOpen ? "none" : "block";

  // When opening, stop the recurring sound and pulsing
  if (!isOpen) {
    stopSoundReminder(); 
    
    const email = localStorage.getItem("nexoraEmail");
    const unreadCount = notifications.filter(n => !n.readBy?.includes(email)).length;
    
    if (unreadCount > 0) {
      await fetch(`https://nexora-backend-qhhc.onrender.com/api/user/notifications/mark-read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });

      notifications.forEach(n => {
        if (!n.readBy) n.readBy = [];
        if (!n.readBy.includes(email)) n.readBy.push(email);
      });
      updateNotifUI();
    }
  }
});

document.addEventListener("click", () => {
    notifDropdown.style.display = "none";
});

document.getElementById("logoutBtn")?.addEventListener("click", (e) => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = "login.html";
});