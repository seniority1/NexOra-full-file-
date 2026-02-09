// 🌑 NexOra Buy Coins Script

// === Function used by HTML onclick ===
function buyCoins(amount, coins) {
  startPayment(amount, coins);
}

// === Start Flutterwave Payment ===
function startPayment(amount, coins) {
  const userEmail = localStorage.getItem("nexoraEmail");
  const userName = localStorage.getItem("nexoraUser");
  const token = localStorage.getItem("nexoraToken");

  if (!userEmail || !token) {
    alert("Please log in first.");
    return (window.location.href = "login.html");
  }

  FlutterwaveCheckout({
    public_key: "FLWPUBK-cf91f982cc201f576c9b8d59259be057-X",
    tx_ref: "NEXORA-" + Date.now(),
    amount: parseInt(amount),
    currency: "NGN",
    payment_options: "card, banktransfer, ussd",

    customer: {
      email: userEmail,
      name: userName || "NexOra User",
    },

    callback: function (response) {
      verifyPayment(response, coins, token, userEmail);
    },

    onclose: function () {
      console.log("💨 Payment window closed.");
    },

    customizations: {
      title: "NexOra Coin Purchase",
      description: `Purchase of ${coins} NexCoins`,
      logo: "https://ui-avatars.com/api/?name=NexOra&background=00ff88&color=fff",
    },
  });
}

async function verifyPayment(response, coins, token, userEmail) {
  console.log("✅ Payment successful:", response);

  try {
    const res = await fetch(
      "https://nexora-backend-qhhc.onrender.com/api/payment/verify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: userEmail,
          coins: parseInt(coins),
          transaction_id: response.transaction_id, // REQUIRED
        }),
      }
    );

    const data = await res.json();
    console.log("Backend:", data);

    if (res.ok && data.success) {
      alert(`🎉 You’ve received ${coins} NexCoins!`);
      localStorage.setItem("nexoraCoins", data.newCoins);
      window.location.href = "profile.html";
    } else {
      alert("⚠️ Payment verified but failed to add coins.");
    }
  } catch (err) {
    console.error("❌ Error verifying payment:", err);
    alert("Network error while updating your NexCoins.");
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

// === Optional: Event listener for any button click ===
document.addEventListener("click", (e) => {
  if (e.target.classList.contains("buy-btn")) {
    const amount = e.target.getAttribute("data-amount");
    const coins = e.target.getAttribute("data-coins");

    startPayment(amount, coins);
  }
});