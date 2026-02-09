const verifyForm = document.getElementById("verifyForm");
const messageBox = document.querySelector(".message");
const spinner = document.querySelector(".spinner");
const icon = document.querySelector(".icon");
const emailInput = document.getElementById("email");
const resendBtn = document.getElementById("resendCode"); // <a> link

// ✅ Auto-fill email from localStorage if available
const savedEmail = localStorage.getItem("nexora_email");
if (savedEmail) {
  emailInput.value = savedEmail;
  emailInput.readOnly = true;

  // ✏️ Add a small "Edit Email" link
  const editLink = document.createElement("span");
  editLink.textContent = "✏️ Edit";
  editLink.style.cssText = `
    color: #00ff88;
    font-size: 13px;
    margin-left: 8px;
    cursor: pointer;
  `;
  emailInput.insertAdjacentElement("afterend", editLink);

  editLink.addEventListener("click", () => {
    emailInput.readOnly = false;
    emailInput.focus();
    editLink.remove();
    createToast("You can now edit your email.", "info");
  });
} else {
  emailInput.readOnly = false;
}

// 🌟 Toast Notification Setup
const createToast = (text, type = "info") => {
  const toast = document.createElement("div");
  toast.textContent = text;
  toast.className = `toast ${type}`;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 50);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

// 💅 Toast Styles
const toastStyle = document.createElement("style");
toastStyle.textContent = `
.toast {
  position: fixed;
  bottom: 25px;
  right: 25px;
  background: rgba(0,0,0,0.85);
  color: white;
  padding: 12px 18px;
  border-radius: 10px;
  font-size: 14px;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.3s ease;
  z-index: 9999;
  box-shadow: 0 2px 10px rgba(0,0,0,0.3);
}
.toast.success { background-color: #00c97f; }
.toast.error { background-color: #ff4d4d; }
.toast.info { background-color: #00aaff; }
.toast.show {
  opacity: 1;
  transform: translateY(0);
}
`;
document.head.appendChild(toastStyle);

// ✅ Handle form submission (verify code)
verifyForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = emailInput.value.trim();
  const code = document.getElementById("code").value.trim();

  messageBox.textContent = "";
  icon.innerHTML = "";
  spinner.style.display = "block";

  try {
    const response = await fetch("https://nexora-backend-qhhc.onrender.com/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
    });

    const data = await response.json();
    spinner.style.display = "none";

    if (response.ok && data.success) {
      console.log("✅ Verification successful:", data);
      icon.innerHTML = `<span class="checkmark">✔️</span>`;
      messageBox.style.color = "#00ff88";
      messageBox.textContent = "Verification successful! Redirecting...";
      createToast("🎉 Account verified successfully!", "success");

      localStorage.removeItem("nexora_email");

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1500);
    } else {
      console.log("❌ Verification failed:", data);
      icon.innerHTML = `<span class="errorX">❌</span>`;
      messageBox.style.color = "#ff5b5b";
      messageBox.textContent = data.message || "Invalid verification code.";
      createToast(data.message || "Verification failed.", "error");
    }
  } catch (error) {
    spinner.style.display = "none";
    icon.innerHTML = `<span class="errorX">⚠️</span>`;
    messageBox.style.color = "#ff5b5b";
    messageBox.textContent = "Server error. Please try again.";
    console.error("🔥 Backend error:", error);
    createToast("Server error. Please try again later.", "error");
  }
});

// 🔁 Handle resend verification code as link
if (resendBtn) {
  resendBtn.addEventListener("click", async (e) => {
    e.preventDefault(); // Prevent link from navigating

    const email = emailInput.value.trim();

    if (!email) {
      messageBox.style.color = "#ff5b5b";
      messageBox.textContent = "Enter your email first.";
      createToast("Please enter your email first.", "error");
      return;
    }

    spinner.style.display = "block";
    messageBox.textContent = "Sending new verification code...";
    icon.innerHTML = "";

    try {
      console.log("🔁 Resend request for:", email);

      const response = await fetch("https://nexora-backend-qhhc.onrender.com/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      spinner.style.display = "none";

      if (response.ok && data.success) {
        console.log("✅ Resend successful:", data);
        icon.innerHTML = `<span class="checkmark">📨</span>`;
        messageBox.style.color = "#00ff88";
        messageBox.textContent = data.message || "✅ Code resent successfully! Check your inbox.";
        createToast("📩 Verification code resent successfully!", "success");

        resendBtn.textContent = "✔ Code Sent!";
        resendBtn.style.pointerEvents = "none";
        resendBtn.style.opacity = "0.6";

        setTimeout(() => {
          resendBtn.textContent = "Resend Code";
          resendBtn.style.pointerEvents = "auto";
          resendBtn.style.opacity = "1";
        }, 4000);
      } else {
        console.log("❌ Resend failed:", data);
        icon.innerHTML = `<span class="errorX">❌</span>`;
        messageBox.style.color = "#ff5b5b";
        messageBox.textContent = data.message || "Failed to resend code.";
        createToast(data.message || "Failed to resend code.", "error");
      }
    } catch (err) {
      spinner.style.display = "none";
      icon.innerHTML = `<span class="errorX">⚠️</span>`;
      messageBox.style.color = "#ff5b5b";
      messageBox.textContent = "Server error. Try again later.";
      console.error("🔥 Resend error:", err);
      createToast("Server error. Try again later.", "error");
    }
  });
}