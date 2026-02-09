// 🌑 NexOra Profile Script

const userNameEl = document.getElementById("userName");
const userEmailEl = document.getElementById("userEmail");
const userCoinsEl = document.getElementById("userCoins");
const logoutBtn = document.getElementById("logoutBtn");
const deleteBtn = document.getElementById("deleteBtn");

// Load saved user info
window.addEventListener("DOMContentLoaded", async () => {
  const name = localStorage.getItem("nexoraUser");
  const email = localStorage.getItem("nexoraEmail");
  const coins = localStorage.getItem("nexoraCoins") || 0;
  const token = localStorage.getItem("nexoraToken");

  if (!email || !token) {
    window.location.href = "login.html";
    return;
  }

  userNameEl.textContent = name || "Unknown User";
  userEmailEl.textContent = email;
  userCoinsEl.textContent = coins;

  // Optionally: Fetch fresh user data from backend
  try {
    const res = await fetch(
      `https://nexora-backend-qhhc.onrender.com/api/user/profile?email=${email}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (res.ok) {
      const data = await res.json();
      if (data.user) {
        userNameEl.textContent = data.user.name;
        userCoinsEl.textContent = data.user.coins || 0;
        localStorage.setItem("nexoraUser", data.user.name);
        localStorage.setItem("nexoraCoins", data.user.coins);
      }
    }
  } catch (err) {
    console.warn("⚠️ Could not fetch live user profile:", err.message);
  }
});

// === Logout ===
logoutBtn.addEventListener("click", () => {
  localStorage.clear();
  window.location.href = "login.html";
});

// === Delete Account (Danger Zone) ===
deleteBtn?.addEventListener("click", async () => {
  const email = localStorage.getItem("nexoraEmail");
  const token = localStorage.getItem("nexoraToken");

  if (!email || !token) return (window.location.href = "login.html");

  const confirmDelete = confirm(
    "⚠️ Are you sure you want to permanently delete your account? This action cannot be undone."
  );
  if (!confirmDelete) return;

  try {
    const res = await fetch(
      "https://nexora-backend-qhhc.onrender.com/api/auth/delete-account",
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email }),
      }
    );

    const data = await res.json();

    if (res.ok && data.success) {
      alert("✅ Account deleted successfully.");
      localStorage.clear();
      window.location.href = "register.html";
    } else {
      alert(data.message || "❌ Failed to delete account.");
    }
  } catch (err) {
    alert("Network error. Please try again later.");
  }
});