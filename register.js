const form = document.getElementById("registerForm");
const message = document.getElementById("message");
const spinner = document.getElementById("spinner");
const button = document.getElementById("signupBtn");
const checkmark = document.getElementById("checkmark");
const errorX = document.getElementById("errorX");
const passwordInput = document.getElementById("password");
const toggleBtn = document.getElementById("togglePassword");

// =============== REFERRAL CODE READ FROM URL ===============
const urlParams = new URLSearchParams(window.location.search);
const referral = urlParams.get("ref") || null;
// ===========================================================

// Password hint element
const passwordHint = document.createElement("div");
passwordHint.style.cssText = `
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.5;
  color: #bbb;
`;
passwordInput.insertAdjacentElement("afterend", passwordHint);

// Password strength checker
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

  if (passed >= 4) {
    color = "#00ff88";
    strengthText = "Strong 💪";
  } else if (passed === 3) {
    color = "#ffaa00";
    strengthText = "Medium ⚡";
  }

  passwordHint.innerHTML = `
    <span style="color:${color}">${strengthText}</span><br>
    <span style="color:${requirements.length ? "#00ff88" : "#ff5555"}">• 8+ characters</span><br>
    <span style="color:${requirements.uppercase ? "#00ff88" : "#ff5555"}">• 1 uppercase letter</span><br>
    <span style="color:${requirements.lowercase ? "#00ff88" : "#ff5555"}">• 1 lowercase letter</span><br>
    <span style="color:${requirements.number ? "#00ff88" : "#ff5555"}">• 1 number</span><br>
    <span style="color:${requirements.special ? "#00ff88" : "#ff5555"}">• 1 special character</span>
  `;

  return passed >= 4;
};

passwordInput.addEventListener("input", (e) => {
  checkPasswordStrength(e.target.value);
});

// Toggle password visibility
toggleBtn.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  toggleBtn.textContent = isHidden ? "Hide" : "Show";
});

// ================= FORM SUBMIT =================
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const password = passwordInput.value.trim();
  const isStrong = checkPasswordStrength(password);

  if (!isStrong) {
    message.style.color = "#ff5555";
    message.textContent = "Please use a stronger password before signing up.";
    errorX.style.display = "block";
    setTimeout(() => (errorX.style.display = "none"), 2500);
    return;
  }

  // Reset UI
  message.textContent = "";
  spinner.style.display = "block";
  checkmark.style.display = "none";
  errorX.style.display = "none";
  button.disabled = true;
  button.textContent = "Registering...";

  const userData = {
    name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    password: password,

    // 🔥 Backend expects "referralCode"
    referralCode: referral,
  };

  try {
    const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });

    const data = await res.json();
    spinner.style.display = "none";

    if (res.ok && data.success) {
      checkmark.style.display = "block";
      message.style.color = "#00ff88";
      message.textContent = data.message || "Registration successful!";

      localStorage.setItem("nexora_email", userData.email);

      form.reset();

      setTimeout(() => {
        checkmark.style.display = "none";
        window.location.href = "verify.html";
      }, 1500);
    } else {
      errorX.style.display = "block";
      message.style.color = "#ff5b5b";
      message.textContent = data.message || "Registration failed. Try again.";

      setTimeout(() => {
        errorX.style.display = "none";
      }, 2500);
    }
  } catch (err) {
    spinner.style.display = "none";
    errorX.style.display = "block";
    message.style.color = "#ff5b5b";
    message.textContent = "Network error. Please check your connection.";

    console.error("Registration error:", err);

    setTimeout(() => {
      errorX.style.display = "none";
    }, 2500);
  }

  button.disabled = false;
  button.textContent = "Sign Up";
});