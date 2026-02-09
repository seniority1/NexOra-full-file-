// =========================
// Sidebar open/close
// =========================
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const closeBtn = document.getElementById("closeBtn");

menuBtn?.addEventListener("click", () => sidebar.classList.add("active"));
closeBtn?.addEventListener("click", () => sidebar.classList.remove("active"));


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


// =========================
// Fetch User Transactions
// =========================
// =========================
// Fetch User Transactions
// =========================
async function loadTransactions() {
  const token = localStorage.getItem("nexoraToken");
  const email = localStorage.getItem("nexoraEmail");
  const tableBody = document.getElementById("txTable");

  if (!token || !email) {
    tableBody.innerHTML = `<tr><td colspan="4">Not logged in. Please log in to view transactions.</td></tr>`;
    return;
  }

  try {
    const res = await fetch(
      `https://nexora-backend-qhhc.onrender.com/api/user/transactions?email=${email}`,
      {
        headers: {
          "Authorization": "Bearer " + token
        }
      }
    );

    if (res.status === 401) {
      tableBody.innerHTML =
        `<tr><td colspan="4">Session expired. Please log in again.</td></tr>`;
      return;
    }

    const data = await res.json();

    if (!data.success) {
      tableBody.innerHTML =
        `<tr><td colspan="4">Failed to load transactions.</td></tr>`;
      return;
    }

    const rows = data.transactions
      .map(tx => {
        return `
          <tr>
            <td>${tx.amount}</td>
            <td>${tx.type}</td>
            <td>${tx.description || "-"}</td>
            <td>${tx.date ? new Date(tx.date).toLocaleString() : "-"}</td>
          </tr>
        `;
      })
      .join("");

    tableBody.innerHTML =
      rows || `<tr><td colspan="4">No transactions yet.</td></tr>`;

  } catch (err) {
    console.error("Error loading transactions:", err);
    tableBody.innerHTML = `<tr><td colspan="4">Server error.</td></tr>`;
  }
}

loadTransactions();