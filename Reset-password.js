const resetForm = document.getElementById("resetForm");
const messageDiv = document.getElementById("message");
const newPasswordInput = document.getElementById("newPassword");

// 👁️ Show/Hide Password toggle
const toggleBtn = document.createElement("span");
toggleBtn.textContent = "Show";
toggleBtn.style.cssText = `
  margin-left: 8px;
  color: #00ff88;
  cursor: pointer;
  font-size: 13px;
  user-select: none;
  display: inline-block;
  vertical-align: middle;
`;
newPasswordInput.insertAdjacentElement("afterend", toggleBtn);

toggleBtn.addEventListener("click", (e) => {
  e.preventDefault();
  const isHidden = newPasswordInput.type === "password";
  newPasswordInput.type = isHidden ? "text" : "password";
  toggleBtn.textContent = isHidden ? "Hide" : "Show";
});

// 🔄 Spinner element
const spinner = document.createElement("span");
spinner.innerHTML = `
  <span class="spinner" style="
    display: inline-block;
    width: 16px;
    height: 16px;
    border: 2px solid #00ff88;
    border-top: 2px solid transparent;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    margin-left: 8px;
    vertical-align: middle;
  "></span>
`;

// 🌀 Spinner animation CSS
const style = document.createElement("style");
style.innerHTML = `
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
`;
document.head.appendChild(style);

// ✅ Password hint + strength feedback
const passwordHint = document.createElement("div");
passwordHint.style.cssText = `
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.5;
  color: #bbb;
`;
toggleBtn.insertAdjacentElement("afterend", passwordHint);

// ✅ Password strength check
const checkPasswordStrength = (password) => {
  const requirements = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };

  const passed = Object.values(requirements).filter(Boolean).length;

  let color = "#ff5b5b";
  let strengthText = "Weak";
  let border = "1px solid #ff5b5b";
  let glow = "0 0 8px #ff5b5b";

  if (passed >= 4) {
    color = "#00ff88";
    strengthText = "Strong 💪";
    border = "1px solid #00ff88";
    glow = "0 0 8px #00ff88";
  } else if (passed === 3) {
    color = "#ffaa00";
    strengthText = "Medium ⚡";
    border = "1px solid #ffaa00";
    glow = "0 0 8px #ffaa00";
  }

  newPasswordInput.style.border = border;
  newPasswordInput.style.boxShadow = glow;

  passwordHint.innerHTML = `
    <span style="color:${color}; font-weight:500;">${strengthText}</span><br>
    <span style="color:${requirements.length ? "#00ff88" : "#ff5555"}">• 8+ characters</span><br>
    <span style="color:${requirements.uppercase ? "#00ff88" : "#ff5555"}">• 1 uppercase letter</span><br>
    <span style="color:${requirements.lowercase ? "#00ff88" : "#ff5555"}">• 1 lowercase letter</span><br>
    <span style="color:${requirements.number ? "#00ff88" : "#ff5555"}">• 1 number</span><br>
    <span style="color:${requirements.special ? "#00ff88" : "#ff5555"}">• 1 special character</span>
  `;

  return passed >= 4;
};

// 🔁 Live password feedback
newPasswordInput.addEventListener("input", (e) => {
  checkPasswordStrength(e.target.value);
});

// ✅ Reset form submit
resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const resetCode = document.getElementById("code").value.trim();
  const newPassword = newPasswordInput.value.trim();

  // 🚫 Weak password check
  if (!checkPasswordStrength(newPassword)) {
    messageDiv.style.color = "#ff5555";
    messageDiv.textContent = "Please use a stronger password before resetting.";
    newPasswordInput.focus();
    return;
  }

  messageDiv.style.color = "#ffffff";
  messageDiv.textContent = "Resetting password";
  messageDiv.appendChild(spinner);

  try {
    const response = await fetch("https://nexora-backend-qhhc.onrender.com/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, resetCode, newPassword }),
    });

    const data = await response.json();
    spinner.remove();

    if (response.ok && data.success) {
      messageDiv.style.color = "#00ff88";
      messageDiv.textContent = data.message || "Password reset successful! Redirecting...";
      newPasswordInput.style.border = "1px solid #00ff88";
      newPasswordInput.style.boxShadow = "0 0 10px #00ff88";

      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);
    } else {
      messageDiv.style.color = "#ff5555";
      messageDiv.textContent = data.message || "Invalid or expired reset code.";
      newPasswordInput.style.border = "1px solid #ff5555";
      newPasswordInput.style.boxShadow = "0 0 8px #ff5555";
    }
  } catch (err) {
    spinner.remove();
    console.error("🔥 Reset password error:", err);
    messageDiv.style.color = "#ff5555";
    messageDiv.textContent = "Error resetting password. Please try again.";
    newPasswordInput.style.border = "1px solid #ff5555";
    newPasswordInput.style.boxShadow = "0 0 8px #ff5555";
  }
});