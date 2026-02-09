// services.js
document.addEventListener("DOMContentLoaded", function () {
  const coinInput = document.getElementById("coinInput");
  const priceOutput = document.getElementById("priceOutput");

  // 1 NEX Coin = ₦1
  function updatePrice() {
    let coins = parseInt(coinInput.value) || 0;
    if (coins < 500) coins = 0;
    const price = coins; // 1:1 ratio
    priceOutput.textContent = "₦" + price.toLocaleString();
  }

  coinInput.addEventListener("input", updatePrice);
  updatePrice(); // Initial calculation
});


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