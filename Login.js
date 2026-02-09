const form = document.getElementById("loginForm");
const msgBox = document.getElementById("messageBox");
const passwordInput = document.getElementById("password");
const spinner = document.getElementById("spinner");
const checkmark = document.getElementById("checkmark");
const errorX = document.getElementById("errorX");
const togglePassword = document.getElementById("togglePassword");

// 👁️ Show/Hide password
togglePassword.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePassword.textContent = isHidden ? "Hide" : "Show";
});

// 🔄 Animation setup
[spinner, checkmark, errorX].forEach((el) => {
  el.style.display = "none";
  el.style.opacity = 0;
  el.style.transform = "scale(0.9)";
  el.style.transition = "opacity 0.3s ease, transform 0.3s ease";
});

// ✨ Helper functions
const fadeIn = (el) => {
  el.style.display = "block";
  requestAnimationFrame(() => {
    el.style.opacity = 1;
    el.style.transform = "scale(1)";
  });
};

const fadeOut = (el) => {
  el.style.opacity = 0;
  el.style.transform = "scale(0.9)";
  setTimeout(() => (el.style.display = "none"), 300);
};

// 🚀 Submit handler
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  msgBox.style.display = "none";
  msgBox.textContent = "";
  fadeOut(checkmark);
  fadeOut(errorX);

  const email = document.getElementById("email").value.trim();
  const password = passwordInput.value.trim();

  fadeIn(spinner);

  try {
    const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    fadeOut(spinner);

   if (res.ok && data.success) {
  fadeIn(checkmark);
  msgBox.style.color = "#00ff88";
  msgBox.textContent = "Login successful! Redirecting...";
  msgBox.style.display = "block";

  // 🧠 Save user info for dashboard
  localStorage.setItem("nexoraUser", data.user.name);
  localStorage.setItem("nexoraEmail", data.user.email);
  localStorage.setItem("nexoraToken", data.token);

  setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 1500);
} else {
  fadeIn(errorX);
  msgBox.style.color = "#ff5555";
  msgBox.textContent = data.message || "Invalid credentials.";
  msgBox.style.display = "block";
} // 👈 you need this closing brace here

} catch (err) {
  console.error("🔥 Login error:", err);
  fadeOut(spinner);
  fadeIn(errorX);
  msgBox.style.color = "#ff5555";
  msgBox.textContent = "Server error. Please try again later.";
  msgBox.style.display = "block";
}
});