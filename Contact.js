// contact.js

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contactForm");
  const submitButton = form.querySelector("button[type='submit']");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const message = document.getElementById("message").value.trim();

    if (!name || !email || !message) {
      alert("Please fill in all fields.");
      return;
    }

    const data = { name, email, message };

    try {
      // Disable button and show subtle spinner
      submitButton.disabled = true;
      submitButton.style.backgroundColor = ""; // reset color
      submitButton.innerHTML = `
        Sending
        <span class="spinner" style="
          display: inline-block;
          width: 12px;
          height: 12px;
          border: 2px solid rgba(255, 255, 255, 0.6);
          border-top: 2px solid #fff;
          border-radius: 50%;
          margin-left: 6px;
          vertical-align: middle;
          animation: spin 0.8s linear infinite;
        "></span>
      `;

      // Add spinner animation style if not already added
      if (!document.getElementById("spinner-style")) {
        const style = document.createElement("style");
        style.id = "spinner-style";
        style.innerHTML = `
          @keyframes spin { 
            0% { transform: rotate(0deg); } 
            100% { transform: rotate(360deg); } 
          }
        `;
        document.head.appendChild(style);
      }

      // Send data to backend
      const response = await fetch(
        "https://nexora-backend-qhhc.onrender.com/api/contact/",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();

      if (response.ok) {
        // Success: green button with checkmark
        submitButton.innerHTML = "Sent ✅";
        submitButton.style.backgroundColor = "#28a745"; // green
        form.reset();
      } else {
        // Error: red button
        submitButton.innerHTML = "Failed ❌";
        submitButton.style.backgroundColor = "#dc3545"; // red
      }
    } catch (error) {
      console.error("Error sending message:", error);
      submitButton.innerHTML = "Error ❌";
      submitButton.style.backgroundColor = "#dc3545"; // red
    } finally {
      // Revert button after 2 seconds
      setTimeout(() => {
        submitButton.disabled = false;
        submitButton.textContent = "Send Message";
        submitButton.style.backgroundColor = ""; // reset to original
      }, 2000);
    }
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
});