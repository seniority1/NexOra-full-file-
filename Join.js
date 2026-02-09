/* ================================
   NEXORA ENGINE CONFIG
================================ */
const API_BASE = "https://nexora-backend-qhhc.onrender.com";
const socket = io(API_BASE); 

const urlParams = new URLSearchParams(window.location.search);
const sessionId = urlParams.get('id');

// 🔔 VAPID Public Key (Required for Notifications)
const VAPID_PUBLIC_KEY = "BFAIzel96PcjCHiwYdnpq_tZqX7LcJpDk1EsvvrZ1tKtmLwlh0vxtYfMil89UyzSstAJhwtARpqgxyv5btCJNXo";

/* ================================
   BOSS CHECK LOGIC
================================ */
function handleBossAction() {
  const token = localStorage.getItem('nexoraToken');
  if (token) {
    window.location.href = "dashboard.html";
  } else {
    window.location.href = "register.html";
  }
}

/* ================================
   ELEMENT REFERENCES
================================ */
const countrySelector = document.getElementById("countrySelector");
const countrySheet = document.getElementById("countrySheet");
const countryList = document.getElementById("countryList");
const searchInput = document.getElementById("countrySearch");
const selectedFlag = document.getElementById("selectedFlag");
const selectedCountryText = document.getElementById("selectedCountryText");
const selectedCode = document.getElementById("selectedCode");
const joinBtn = document.getElementById("joinBtn");
const sessionTitle = document.getElementById("sessionTitle");
const progContainer = document.getElementById("progContainer");
const progBar = document.getElementById("progBar");
const countdownEl = document.getElementById("countdown");
const liveCountEl = document.getElementById("liveCount");

/* ================================
   NOTIFICATION SYSTEM HELPERS
================================ */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function enableNotifications(phone) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  try {
    const register = await navigator.serviceWorker.register('/sw.js');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;

    const subscription = await register.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });

    await fetch(`${API_BASE}/api/vcf/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, phone, subscription })
    });
  } catch (err) { console.warn("Push failed", err); }
}

/* ================================
   RENDER LIST FUNCTION
================================ */
function renderList(filter = "") {
  if (!countryList) return;
  countryList.innerHTML = "";
  const filtered = countryData.filter(item => 
    item.n.toLowerCase().includes(filter.toLowerCase()) || 
    item.c.includes(filter)
  );

  filtered.forEach(item => {
    const div = document.createElement("div");
    div.className = "country-item";
    div.style.cssText = "display:flex; align-items:center; padding:15px; cursor:pointer; border-bottom:1px solid rgba(255,255,255,0.05);";
    div.innerHTML = `
      <span style="margin-right:15px; font-size:1.2rem;">${item.f}</span>
      <span style="flex:1;">${item.n}</span>
      <span class="code" style="opacity:0.6;">+${item.c}</span>
    `;
    div.onclick = () => {
      updateSelectedCountry(item);
      countrySheet.classList.remove("active");
    };
    countryList.appendChild(div);
  });
}

function updateSelectedCountry(item) {
  selectedFlag.textContent = item.f;
  selectedCountryText.textContent = item.n;
  selectedCode.textContent = `+${item.c}`;
}

/* ================================
   OPEN/CLOSE LOGIC
================================ */
if (countrySelector) {
    countrySelector.onclick = () => {
      countrySheet.classList.add("active");
      renderList();
      setTimeout(() => searchInput.focus(), 300);
    };
}

if (countrySheet) {
    countrySheet.onclick = (e) => {
      if (e.target === countrySheet) countrySheet.classList.remove("active");
    };
}

if (searchInput) {
    searchInput.oninput = (e) => renderList(e.target.value);
}

/* ================================
   AUTO-DETECT COUNTRY
================================ */
async function autoDetectCountry() {
  try {
    const res = await fetch("https://ipapi.co/json/");
    const data = await res.json();
    if (!data || !data.country_code) return;
    const matched = countryData.find(c => {
      return c.n.toLowerCase().includes(data.country_name.toLowerCase());
    });
    if (matched) updateSelectedCountry(matched);
  } catch (e) { console.warn("Auto-detect failed."); }
}

/* ================================
   SESSION & TIMER LOGIC
================================ */
async function initSession() {
  if (!sessionId) {
    sessionTitle.innerText = "Session Not Found";
    joinBtn.disabled = true;
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/vcf/session/${sessionId}`);
    const result = await res.json();

    if (result.success && result.data) {
      sessionTitle.innerText = result.data.title || `Pool: ${sessionId}`;
      
      if (liveCountEl) {
        liveCountEl.innerText = result.data.participantCount || 0;
      }

      if (result.data.status === 'expired') {
        showExpiredState();
        return;
      }

      if (result.data.status === 'completed') {
        joinBtn.disabled = true;
        joinBtn.innerHTML = "🏁 POOL FINISHED";
        
        if (result.data.completedAt) {
          const compTime = new Date(result.data.completedAt).getTime();
          const expiryLimit = compTime + (48 * 60 * 60 * 1000);
          startExpiryCountdown(expiryLimit);
        }

        const hasJoined = localStorage.getItem(`joined_${sessionId}`);
        if (hasJoined) {
          showDownloadState(`/api/vcf/download/${sessionId}`);
        } else {
          showMissedOutState();
        }
      } 
      else if (result.data.expiresAt) {
        startCountdown(result.data.expiresAt);
      }
    }
  } catch (err) { console.error("Session Init Error:", err); }
  
  socket.emit("joinSession", sessionId);
}

function startExpiryCountdown(expiryTime) {
  if (!countdownEl) return;
  if (timerInterval) clearInterval(timerInterval);
  
  const updateExpiry = () => {
    const distance = expiryTime - new Date().getTime();
    if (distance <= 0) {
      countdownEl.innerText = "EXPIRED";
      countdownEl.style.color = "#ff4757";
      showExpiredState();
      clearInterval(timerInterval);
      return;
    }
    const h = Math.floor(distance / 3600000);
    const m = Math.floor((distance % 3600000) / 60000);
    const s = Math.floor((distance % 60000) / 1000);
    
    countdownEl.style.color = "#FF9100";
    countdownEl.innerText = `EXPIRING: ${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  };
  updateExpiry();
  timerInterval = setInterval(updateExpiry, 1000);
}

function showExpiredState() {
  const modal = document.getElementById("successModal");
  modal.querySelector("h3").innerText = "⚠️ Link Expired";
  modal.querySelector("p").innerHTML = "This VCF download link has expired (48-hour limit reached). Why not host your own pool?";
  const btn = document.getElementById("modalActionBtn");
  btn.innerText = "🚀 HOST MY OWN POOL";
  btn.onclick = handleBossAction;
  
  joinBtn.disabled = true;
  joinBtn.innerHTML = "⌛ LINK EXPIRED";
  if (countdownEl) countdownEl.innerText = "EXPIRED";
  modal.style.display = "flex";
}

function showDownloadState(endpoint) {
  const modal = document.getElementById("successModal");
  modal.querySelector("h3").innerText = "VCF is Ready!";
  modal.querySelector("p").innerHTML = "The pool is complete! Your VCF is ready for download. **Warning: This link expires in 48 hours.**";
  const btn = document.getElementById("modalActionBtn");
  btn.innerText = "📥 DOWNLOAD VCF";
  
  btn.onclick = () => { 
    const savedPhone = localStorage.getItem(`phone_${sessionId}`);
    if (!savedPhone) return alert("Phone verification missing.");
    window.location.href = `${API_BASE}${endpoint}?phone=${encodeURIComponent(savedPhone)}`; 
  };
  modal.style.display = "flex";
}

function showMissedOutState() {
  const modal = document.getElementById("successModal");
  modal.querySelector("h3").innerText = "Pool Closed";
  modal.querySelector("p").innerHTML = "You missed this pool! Only participants can download the VCF. Why not host your own?";
  const btn = document.getElementById("modalActionBtn");
  btn.innerText = "🚀 HOST MY OWN POOL";
  btn.onclick = handleBossAction;
  modal.style.display = "flex";
}

let timerInterval = null;
function startCountdown(expiryTime) {
  if (!countdownEl) return;
  if (timerInterval) clearInterval(timerInterval);
  const updateTimer = () => {
    const distance = new Date(expiryTime).getTime() - new Date().getTime();
    if (distance <= 0) {
      countdownEl.innerText = "00:00:00";
      clearInterval(timerInterval);
      location.reload(); 
      return;
    }
    const h = Math.floor(distance / 3600000);
    const m = Math.floor((distance % 3600000) / 60000);
    const s = Math.floor((distance % 60000) / 1000);
    countdownEl.innerText = `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  };
  updateTimer();
  timerInterval = setInterval(updateTimer, 1000);
}

/* ================================
   PWA INSTALL GLOBALS
================================ */
let deferredPrompt;
const installBanner = document.getElementById('installBanner');
const installBtn = document.getElementById('installBtn');

// 1. Listen for the event but keep it hidden initially
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    console.log("NexOra Engine: PWA ready for install trigger.");
    // We removed 'display: block' from here so it stays hidden until join
});

// 2. Function to show the banner after the user is "Happy" (Joined)
function triggerInstallPrompt() {
    if (deferredPrompt && installBanner) {
        installBanner.style.display = 'flex'; // Uses flex for the sleek design
    }
}

/* ================================
   JOIN SUBMISSION
================================ */
joinBtn.onclick = async function () {
  const WHATSAPP_CHANNEL_LINK = "https://whatsapp.com/channel/0029VbB4xAq3QxRwqM7VBc3C";

  if (localStorage.getItem(`joined_${sessionId}`)) {
    joinBtn.innerHTML = "✅ ENTRY SECURED";
    joinBtn.disabled = true;
    setupSuccessModal(WHATSAPP_CHANNEL_LINK);
    document.getElementById("successModal").style.display = "flex";
    
    // Show install prompt even if they return to the page
    setTimeout(triggerInstallPrompt, 1000); 
    return;
  }

  const consentBox = document.getElementById("consentCheckbox");
  const consentLabel = consentBox ? consentBox.nextElementSibling : null;

  if (consentBox && !consentBox.checked) {
    if (consentLabel) {
      consentLabel.classList.add("consent-error");
      if (navigator.vibrate) navigator.vibrate(50);
      setTimeout(() => consentLabel.classList.remove("consent-error"), 2000);
    } else {
      alert("Please accept the consent terms to join.");
    }
    return;
  }

  const dialCode = selectedCode.textContent.replace("+", "");
  let phone = document.getElementById("participantPhone").value.trim();
  const name = document.getElementById("participantName").value.trim();

  if (!name || !phone) {
    alert("Please enter name and phone.");
    return;
  }

  phone = phone.replace(/^0+/, "").replace(/[\s\-]/g, "");
  const finalPhone = `+${dialCode}${phone}`;

  joinBtn.disabled = true;
  joinBtn.innerHTML = `<span class="spinner"></span> SECURING...`;
  progContainer.style.display = "block";
  progBar.style.width = "0%";
  setTimeout(() => { progBar.style.width = "100%"; }, 100);

  try {
    const response = await fetch(`${API_BASE}/api/vcf/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, name, phone: finalPhone })
    });

    const data = await response.json();

    if (data.success || (response.status === 400 && data.message.includes("already"))) {
      localStorage.setItem(`joined_${sessionId}`, "true");
      localStorage.setItem(`phone_${sessionId}`, finalPhone);
      
      await enableNotifications(finalPhone);

      progContainer.style.display = "none";
      joinBtn.innerHTML = "✅ JOINED";

      setupSuccessModal(WHATSAPP_CHANNEL_LINK);
      document.getElementById("successModal").style.display = "flex";

      // 🔥 Trigger the PWA Install Prompt after a short delay
      setTimeout(triggerInstallPrompt, 1500);

    } else {
      alert(data.message || "Unable to join.");
      resetJoinButton();
    }
  } catch (err) {
    if (localStorage.getItem(`joined_${sessionId}`)) {
      progContainer.style.display = "none";
      joinBtn.innerHTML = "✅ JOINED";
      setTimeout(triggerInstallPrompt, 1500);
      return;
    }
    alert("Network error.");
    resetJoinButton();
  }
};

function setupSuccessModal(link) {
    document.getElementById("modalHeading").innerText = "Entry Secured! 🔥";
    document.getElementById("successMessage").innerHTML = "You are now in the pool. Join our channel to get the VCF file <b>instantly</b> once it's ready!";
    
    if (!document.getElementById("whatsappBtn")) {
        const waBtn = document.createElement("a");
        waBtn.id = "whatsappBtn";
        waBtn.href = link;
        waBtn.target = "_blank";
        waBtn.innerHTML = `<span>📢</span> JOIN UPDATES CHANNEL`;
        waBtn.className = "action-btn"; 
        waBtn.style.cssText = `
            display: flex !important; 
            align-items: center; 
            justify-content: center; 
            gap: 10px; 
            background: linear-gradient(135deg, #25D366, #128C7E) !important; 
            color: white !important; 
            text-decoration: none; 
            padding: 14px; 
            border-radius: 16px; 
            font-weight: 800; 
            font-size: 0.9rem; 
            margin: 15px 0;
            box-shadow: 0 10px 20px rgba(37, 211, 102, 0.2);
            text-transform: uppercase;
        `;
        
        const modalBtn = document.getElementById("modalActionBtn");
        modalBtn.parentNode.insertBefore(waBtn, modalBtn);
    }

    if (!document.getElementById("bossBtn")) {
      const bossBtn = document.createElement("button");
      bossBtn.id = "bossBtn";
      bossBtn.innerText = "⚡ Host My Own Pool";
      bossBtn.style.cssText = `margin-top:10px; width:100%; padding:12px; background:transparent; border:1px solid rgba(0, 229, 255, 0.3); color:#fff; border-radius:12px; font-size:0.75rem; font-weight:600; cursor:pointer;`;
      bossBtn.onclick = handleBossAction;
      document.querySelector(".success-card").appendChild(bossBtn);
    }
}

function resetJoinButton() {
  joinBtn.disabled = false;
  joinBtn.innerHTML = "🚀 JOIN POOL";
  progContainer.style.display = "none";
  progBar.style.width = "0%";
}

/* ================================
   REAL-TIME EVENTS
=============================== */
socket.on('gainerUpdate', (data) => {
  if (data.sessionId === sessionId && liveCountEl) {
    liveCountEl.innerText = data.count;
    liveCountEl.style.transform = "scale(1.2)";
    setTimeout(() => { liveCountEl.style.transform = "scale(1)"; }, 300);
  }
});

socket.on('sessionFinished', (data) => {
  location.reload();
});

/* ================================
   INSTALL BUTTON CLICK ACTION
================================ */
if (installBtn) {
    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User response to install: ${outcome}`);
        deferredPrompt = null;
        installBanner.style.display = 'none';
    });
}

window.addEventListener('appinstalled', () => {
    if (installBanner) installBanner.style.display = 'none';
    console.log('NexOra App was successfully installed.');
});

/* ================================
   INITIALIZE
================================ */
window.addEventListener('DOMContentLoaded', () => {
  initSession();
  renderList();
  autoDetectCountry();
});