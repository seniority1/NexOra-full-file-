// === NexOra Referral Dashboard Sidebar Control ===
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
if (menuBtn && sidebar) {
  menuBtn.addEventListener("click", () => {
    sidebar.classList.add("open");
    overlay.style.display = "block";
    setTimeout(() => (overlay.style.opacity = "1"), 10);
  });
}

// ❌ Close sidebar
if (closeBtn && sidebar) {
  closeBtn.addEventListener("click", () => {
    sidebar.classList.remove("open");
    overlay.style.opacity = "0";
    setTimeout(() => (overlay.style.display = "none"), 300);
  });
}

// 💫 Close when clicking overlay
overlay.addEventListener("click", () => {
  sidebar?.classList.remove("open");
  overlay.style.opacity = "0";
  setTimeout(() => (overlay.style.display = "none"), 300);
});

// 🚪 Logout clears session (support both token keys)
const logoutBtn = document.querySelector(".logout");
if (logoutBtn) {
  logoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    localStorage.removeItem("nexoraUser");
    localStorage.removeItem("nexoraEmail");
    localStorage.removeItem("token");
    localStorage.removeItem("nexoraToken");
    window.location.href = "login.html";
  });
}

// Helper: show a non-blocking notice on the page
function showNotice(text) {
  let notice = document.getElementById("notLoggedMsg");
  if (!notice) {
    notice = document.createElement("div");
    notice.id = "notLoggedMsg";
    notice.style.cssText = `
      margin: 12px 0;
      padding: 10px;
      border-radius: 8px;
      background: rgba(255,255,255,0.04);
      color: #ffcc00;
      text-align: center;
      font-size: 0.95rem;
    `;
    // insert notice near top of page (after header if exists)
    const header = document.querySelector("header") || document.body;
    header.parentNode.insertBefore(notice, header.nextSibling);
  }
  notice.textContent = text;
}

// 📝 Load referral dashboard data
async function loadReferral() {
  // Support both storage keys used in your app
  const token = localStorage.getItem("token") || localStorage.getItem("nexoraToken");
  const refLinkInput = document.getElementById("refLink");
  const coinsEl = document.getElementById("coins");
  const pendingEl = document.getElementById("pending");
  const refTable = document.getElementById("refTable");
  const copyBtn = document.querySelector(".referral-box button");

  // If user is not logged in, don't redirect — show notice and put page in "guest" mode
  if (!token) {
    showNotice("You are not logged in. Sign in to see referral stats and transactions.");
    // show fallback UI (clear values / disable copy)
    if (refLinkInput) {
      refLinkInput.value = ""; // or optionally show a signup/referral share link for guests
      refLinkInput.placeholder = "Sign in to generate your referral link";
      refLinkInput.disabled = true;
    }
    if (coinsEl) coinsEl.textContent = "0";
    if (pendingEl) pendingEl.textContent = "0";
    if (refTable) {
      refTable.innerHTML =
        '<tr><td colspan="3" style="text-align:center">Sign in to view referral transactions.</td></tr>';
    }
    if (copyBtn) {
      copyBtn.disabled = true;
      copyBtn.title = "Sign in to copy your referral link";
    }
    return; // exit early — no backend call
  }

  // If token exists, enable copy button (if present)
  const copyBtnElement = document.querySelector(".referral-box button");
  if (copyBtnElement) {
    copyBtnElement.disabled = false;
    copyBtnElement.title = "Copy referral link";
  }

  try {
    const res = await fetch(
      "https://nexora-backend-qhhc.onrender.com/api/referral/dashboard",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Backend Error: ${errText || res.statusText}`);
    }

    const data = await res.json();

    // Update referral link and stats (safe guards)
    if (refLinkInput) {
      refLinkInput.value = data.referralLink || "";
      refLinkInput.disabled = false;
    }
    if (coinsEl) coinsEl.textContent = data.coins ?? 0;
    if (pendingEl) pendingEl.textContent = data.pendingReferralCoins ?? 0;

    // Populate referral transactions table
    if (refTable) {
      refTable.innerHTML = ""; // clear existing rows

      if (Array.isArray(data.referralTransactions) && data.referralTransactions.length > 0) {
        data.referralTransactions.forEach((t) => {
          const row = document.createElement("tr");
          row.innerHTML = `
            <td>${t.amount}</td>
            <td>${t.description}</td>
            <td>${new Date(t.date).toLocaleDateString()}</td>
          `;
          refTable.appendChild(row);
        });
      } else {
        refTable.innerHTML =
          '<tr><td colspan="3" style="text-align:center">No referral transactions yet.</td></tr>';
      }
    }
  } catch (err) {
    console.error("Error loading referral data:", err);
    showNotice("Failed to load referral data. Please check your network or sign in again.");
    if (refTable) {
      refTable.innerHTML =
        '<tr><td colspan="3" style="text-align:center">Unable to fetch referral transactions.</td></tr>';
    }
  }
}


// Smart Offline/Online Status Teller (Only notifies on change)
let isCurrentlyOnline = navigator.onLine; // Track current state
let connectionToast = null;

// Create or update the toast
function showConnectionToast(message, type = "offline") {
  // Remove any existing toast
  if (connectionToast) {
    connectionToast.remove();
  }

  connectionToast = document.createElement("div");
  connectionToast.innerHTML = `<strong>${message}</strong>`;
  connectionToast.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    padding: 14px 28px;
    border-radius: 12px;
    font-size: 0.95rem;
    font-weight: 600;
    color: white;
    z-index: 9999;
    min-width: 260px;
    text-align: center;
    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255,255,255,0.15);
    animation: slideDown 0.4s ease;
    background: ${type === "offline" ? "#c62828" : "#2e7d32"};
  `;

  document.body.appendChild(connectionToast);

  // Auto-hide only for "back online" message
  if (type === "online") {
    setTimeout(() => {
      if (connectionToast) {
        connectionToast.style.animation = "slideUp 0.4s ease forwards";
        setTimeout(() => connectionToast.remove(), 400);
      }
    }, 2800); // Show for ~2.8 seconds
  }
}

// Animations
const toastStyles = document.createElement("style");
toastStyles.textContent = `
  @keyframes slideDown {
    from { transform: translateX(-50%) translateY(-120px); opacity: 0; }
    to { transform: translateX(-50%) translateY(0); opacity: 1; }
  }
  @keyframes slideUp {
    to { transform: translateX(-50%) translateY(-120px); opacity: 0; }
  }
`;
document.head.appendChild(toastStyles);

// Handle connection changes
function handleConnectionChange() {
  const nowOnline = navigator.onLine;

  // Only trigger notifications when the state actually changes
  if (nowOnline && !isCurrentlyOnline) {
    // Was offline → now online
    showConnectionToast("You are back online!", "online");
  } else if (!nowOnline && isCurrentlyOnline) {
    // Was online → now offline
    showConnectionToast("You are currently offline", "offline");
  }

  // Update current state
  isCurrentlyOnline = nowOnline;
}

// Listen to real-time network changes
window.addEventListener("online", handleConnectionChange);
window.addEventListener("offline", handleConnectionChange);

// On page load: DO NOT show any toast if already online (most common case)
document.addEventListener("DOMContentLoaded", () => {
  isCurrentlyOnline = navigator.onLine;
  // No toast on initial load — only on actual changes
});
// 📝 Copy referral link
function copyReferral() {
  const input = document.getElementById("refLink");
  if (!input || !input.value) return alert("No referral link to copy!");
  input.select();
  input.setSelectionRange(0, 99999); // mobile support
  navigator.clipboard
    .writeText(input.value)
    .then(() => alert("Referral link copied!"))
    .catch(() => alert("Failed to copy referral link."));
}

// Attach copy button (guarded)
const copyBtn = document.querySelector(".referral-box button");
if (copyBtn) copyBtn.addEventListener("click", copyReferral);

// Load referral data on page load
document.addEventListener("DOMContentLoaded", loadReferral);