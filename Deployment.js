// === Navigation & Sidebar ===
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const closeBtn = document.getElementById("closeBtn");

menuBtn.addEventListener("click", () => sidebar.classList.add("open"));
closeBtn.addEventListener("click", () => sidebar.classList.remove("open"));

document.addEventListener("click", (e) => {
    if (!sidebar.contains(e.target) && !menuBtn.contains(e.target) && sidebar.classList.contains("open")) {
        sidebar.classList.remove("open");
    }
});

// === Toast System (For cleaner feedback) ===
function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerText = message;
    document.body.appendChild(toast);
    
    // Auto-remove toast after 3 seconds
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

// === Multi-Bot Logic ===
const deploymentContainer = document.getElementById("deploymentContainer");
const activeSlotsText = document.getElementById("activeSlots");
const deployModal = document.getElementById("deployModal");
const startBtn = document.getElementById("startBtn");

// 🚀 INITIALIZE REAL-TIME SOCKET
const socket = io("https://nexora-backend-qhhc.onrender.com", {
    transports: ["polling", "websocket"]
});

// 🧠 Identity Handshake: Connect this socket to the user's private room
const userId = localStorage.getItem("nexoraUserId");

socket.on("connect", () => {
    console.log("Deployment Socket Connected ✅");
    if (userId) {
        socket.emit("join", userId);
        console.log(`Joined private room: ${userId}`);
    }
});

let userBots = []; 

// === Modal Controls ===
function openDeployModal() {
    deployModal.style.display = "flex";
}

function closeDeployModal() {
    deployModal.style.display = "none";
    startBtn.disabled = false;
    startBtn.innerText = "🚀 Initialize Engine";
    document.getElementById("ownerNumber").value = ""; 
}

window.onclick = (event) => {
    if (event.target == deployModal) closeDeployModal();
}

// === Latency Signal Helper ===
function getPingColor(ms) {
    if (!ms || ms === 0) return "#666";
    if (ms < 300) return "#00ff88"; // Excellent
    if (ms < 800) return "#ffcc00"; // Average
    return "#ff4444";               // Poor
}

// === Load & Render 5 Slots ===
async function loadDeployments() {
    try {
        const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/bot/user-bots", {
            headers: { "Authorization": `Bearer ${localStorage.getItem("nexoraToken")}` }
        });
        const data = await res.json();
        userBots = data.bots || []; 
        renderSlots();
    } catch (err) {
        console.error("Failed to load bots", err);
        showToast("Error connecting to server", "error");
    }
}

function renderSlots() {
    deploymentContainer.innerHTML = "";
    let activeCount = userBots.length;
    activeSlotsText.innerText = activeCount;

    for (let i = 0; i < 5; i++) {
        if (i < activeCount) {
            const bot = userBots[i];
            
            let placeholder = "WAITING...";
            let isPulse = false;
            let displayCode = bot.pairingCode || "";

            // --- NEXORA ENGINE PRIORITY LOGIC ---
            if (bot.status === 'online') {
                placeholder = "RUNNING";
                displayCode = ""; 
            } else if (bot.status === 'initializing') { 
                placeholder = "WAKING UP..."; 
                isPulse = true; 
            } else if (bot.status === 'restarting') { 
                placeholder = "RESTARTING..."; 
                isPulse = true; 
            } else if (bot.status === 'resetting') { 
                placeholder = "REPAIRING..."; 
                isPulse = true; 
                displayCode = ""; 
            } else if (bot.status === 'stopping') { 
                placeholder = "STOPPING..."; 
                isPulse = true; 
            } else if (bot.status === 'stopped') {
                placeholder = "STOPPED";
                displayCode = "";
            } else if (bot.pairingCode && bot.pairingCode.length > 4) {
                placeholder = "CODE READY";
            }

            const cardHTML = `
                <div class="deploy-card ${isPulse ? 'pulse-anim' : ''}" id="card-${bot.phoneNumber}">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                        <div class="card-status ${bot.status === 'online' ? 'online' : 'offline'}" id="status-${bot.phoneNumber}"></div>
                        <div id="ping-${bot.phoneNumber}" style="font-size: 11px; color: ${getPingColor(bot.latency)}; font-family: monospace; font-weight: bold;">
                            📶 ${bot.latency || 0}ms
                        </div>
                    </div>
                    
                    <label>Bot Slot ${i + 1}: ${bot.phoneNumber}</label>
                    
                    <div class="pair-container" style="display: flex; gap: 5px; margin: 10px 0;">
                        <input type="text" id="pair-${bot.phoneNumber}" class="pair-display" 
                               value="${displayCode}"
                               placeholder="${placeholder}" 
                               style="flex: 1; text-align: center; font-weight: bold; background: #1a1a1a; color: ${displayCode ? '#fff' : '#00ff88'}; border: 1px solid #333; padding: 8px;"
                               readonly />
                        <button class="copy-btn" onclick="copyToClipboard('${bot.phoneNumber}')" 
                                style="background: #333; border: 1px solid #444; color: white; padding: 5px 10px; cursor: pointer; border-radius: 4px;">
                            📋
                        </button>
                    </div>

                    <div class="button-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;">
                        <button class="action-btn restart" onclick="restartBot('${bot.phoneNumber}')" title="Restart">🔄</button>
                        <button class="action-btn stop" onclick="stopBot('${bot.phoneNumber}')" title="Stop">🛑</button>
                        <button 
  class="action-btn repair" 
  onclick="resetSession('${bot.phoneNumber}')" 
  title="Repair">
  🛠️
</button>

<button 
  class="action-btn delete" 
  onclick="deleteBot('${bot.phoneNumber}')" 
  title="Delete & Clear Slot">
  🗑
</button>
                    </div>
                </div>
            `;
            
            deploymentContainer.insertAdjacentHTML('beforeend', cardHTML);
            
            // ⚡ REAL-TIME PAIRING CODE LISTENER
            socket.off(`pairing-code-${bot.phoneNumber}`); 
            socket.on(`pairing-code-${bot.phoneNumber}`, (data) => {
                const input = document.getElementById(`pair-${bot.phoneNumber}`);
                const card = document.getElementById(`card-${bot.phoneNumber}`);
                if(input) {
                    input.value = data.code;
                    input.placeholder = "CODE READY";
                    input.style.color = "#fff";
                    input.style.background = "#00800022"; 
                    if(card) card.classList.remove("pulse-anim");
                    showToast("New Pairing Code Received!", "success");
                }
            });

            // ⚡ REAL-TIME STATUS & LATENCY LISTENER
            socket.off(`status-update-${bot.phoneNumber}`);
            socket.on(`status-update-${bot.phoneNumber}`, (data) => {
                const pingDisplay = document.getElementById(`ping-${bot.phoneNumber}`);
                const statusDot = document.getElementById(`status-${bot.phoneNumber}`);
                const card = document.getElementById(`card-${bot.phoneNumber}`);
                const input = document.getElementById(`pair-${bot.phoneNumber}`);

                if (pingDisplay && data.latency !== undefined) {
                    pingDisplay.innerText = `📶 ${data.latency}ms`;
                    pingDisplay.style.color = getPingColor(data.latency);
                }

                if (statusDot && data.status) {
                    statusDot.className = `card-status ${data.status === 'online' ? 'online' : 'offline'}`;
                    
                    if (data.status === 'online') {
                        if (card) card.classList.remove("pulse-anim");
                        if (input) { 
                            input.value = ""; 
                            input.placeholder = "RUNNING"; 
                            input.style.color = "#00ff88"; 
                        }
                    } else if (data.status === 'stopped' || data.status === 'offline') {
                        if (input && !input.value) {
                            input.placeholder = data.status.toUpperCase();
                        }
                    } else if (data.status === 'resetting') {
                        if (input) {
                            input.value = "";
                            input.placeholder = "REPAIRING...";
                            if(card) card.classList.add("pulse-anim");
                        }
                    }
                }
            });

        } else {
            const emptyHTML = `
                <div class="deploy-card empty-slot" onclick="openDeployModal()" style="border: 2px dashed #333; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 180px; cursor: pointer;">
                    <div class="add-icon" style="font-size: 30px; color: #444;">+</div>
                    <p style="color: #666; margin-top: 10px;">Deploy New Bot</p>
                </div>
            `;
            deploymentContainer.insertAdjacentHTML('beforeend', emptyHTML);
        }
    }
}

// === Helper: Copy to Clipboard ===
function copyToClipboard(phone) {
    const copyText = document.getElementById(`pair-${phone}`);
    if (!copyText.value || copyText.value.length < 4) {
        showToast("Wait for code...", "error");
        return;
    }
    navigator.clipboard.writeText(copyText.value);
    showToast("Code Copied!");
}

// === Start Bot Handler ===
startBtn.addEventListener("click", async () => {
    const phoneInput = document.getElementById("ownerNumber");
    let phoneNumber = phoneInput.value.trim();
    const days = document.getElementById("plan").value;

    phoneNumber = phoneNumber.replace(/[\s\-\(\)]/g, "");
    const universalPhoneRegex = /^\+?[1-9]\d{6,14}$/;

    if (!universalPhoneRegex.test(phoneNumber)) {
        showToast("Invalid Number! Use international format", "error");
        return;
    }

    startBtn.disabled = true;
    startBtn.innerHTML = '<span class="spinner"></span> Spawning Engine...';

    try {
        const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/bot/deploy", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("nexoraToken")}`
            },
            body: JSON.stringify({ phoneNumber, days })
        });
        
        const data = await res.json();
        if (res.ok) {
            showToast("Engine started! Listening for code...");
            closeDeployModal();
            await loadDeployments();
        } else {
            showToast(data.message || "Error", "error");
            startBtn.disabled = false;
            startBtn.innerText = "🚀 Initialize Engine";
        }
    } catch (err) {
        showToast("Network Error", "error");
        startBtn.disabled = false;
        startBtn.innerText = "🚀 Initialize Engine";
    }
});

// Smart Offline/Online Status Teller
let isCurrentlyOnline = navigator.onLine; 
let connectionToast = null;

function showConnectionToast(message, type = "offline") {
  if (connectionToast) connectionToast.remove();
  connectionToast = document.createElement("div");
  connectionToast.innerHTML = `<strong>${message}</strong>`;
  connectionToast.style.cssText = `position: fixed; top: 20px; left: 50%; transform: translateX(-50%); padding: 14px 28px; border-radius: 12px; font-size: 0.95rem; font-weight: 600; color: white; z-index: 9999; min-width: 260px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.3); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.15); animation: slideDown 0.4s ease; background: ${type === "offline" ? "#c62828" : "#2e7d32"};`;
  document.body.appendChild(connectionToast);
  if (type === "online") {
    setTimeout(() => {
      if (connectionToast) {
        connectionToast.style.animation = "slideUp 0.4s ease forwards";
        setTimeout(() => connectionToast.remove(), 400);
      }
    }, 2800);
  }
}

const toastStyles = document.createElement("style");
toastStyles.textContent = `@keyframes slideDown { from { transform: translateX(-50%) translateY(-120px); opacity: 0; } to { transform: translateX(-50%) translateY(0); opacity: 1; } } @keyframes slideUp { to { transform: translateX(-50%) translateY(-120px); opacity: 0; } }`;
document.head.appendChild(toastStyles);

function handleConnectionChange() {
  const nowOnline = navigator.onLine;
  if (nowOnline && !isCurrentlyOnline) showConnectionToast("You are back online!", "online");
  else if (!nowOnline && isCurrentlyOnline) showConnectionToast("You are currently offline", "offline");
  isCurrentlyOnline = nowOnline;
}

window.addEventListener("online", handleConnectionChange);
window.addEventListener("offline", handleConnectionChange);

// === Management Functions ===
async function handleAction(endpoint, num, statusLabel) {
    const input = document.getElementById(`pair-${num}`);
    const card = document.getElementById(`card-${num}`);
    if (input) {
        input.value = "";
        input.placeholder = statusLabel.toUpperCase() + "...";
        if(card) card.classList.add("pulse-anim");
    }

    try {
        const res = await fetch(`https://nexora-backend-qhhc.onrender.com/api/bot/${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("nexoraToken")}`
            },
            body: JSON.stringify({ phoneNumber: num })
        });

        if (res.ok) {
            showToast(`Bot ${endpoint} successful`);
            setTimeout(loadDeployments, 1500);
        } else {
            const data = await res.json();
            showToast(data.message || "Action failed", "error");
            if(card) card.classList.remove("pulse-anim");
        }
    } catch (err) {
        showToast("Action failed", "error");
    }
}

async function stopBot(num) { 
    if(confirm("⚠️ Stop this bot?")) await handleAction('stop', num, 'stopping'); 
}

async function restartBot(num) { 
    showToast("Restarting...");
    await handleAction('restart', num, 'restarting'); 
}

async function resetSession(num) {
    if(confirm("🛠️ Repair Connection? This wipes session files and generates a new code.")) {
        await handleAction('reset-session', num, 'repairing');
    }
}

async function deleteBot(num) { 
    if(confirm("🗑️ Delete permanently? This will clear the slot.")) await handleAction('delete', num, 'deleting');
}

document.addEventListener("DOMContentLoaded", loadDeployments);