const forgotForm = document.getElementById("forgotForm");
const message = document.getElementById("message");
const spinner = document.getElementById("spinner");
const checkmark = document.getElementById("checkmark");
const errorX = document.getElementById("errorX");

forgotForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Reset all states
  message.textContent = "";
  message.style.color = "#bbb";
  spinner.style.display = "block";
  checkmark.style.display = "none";
  errorX.style.display = "none";

  const email = document.getElementById("email").value.trim();

  try {
    const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    spinner.style.display = "none";

    if (res.ok) {
      // ✅ Success
      message.style.color = "#00ff88";
      message.textContent = data.message || "Reset code sent successfully!";
      checkmark.style.display = "block";

      setTimeout(() => {
        window.location.href = "reset-password.html";
      }, 2000);
    } else {
      // ❌ Failure
      message.style.color = "#ff5555";
      message.textContent = data.message || "Failed to send reset code.";
      errorX.style.display = "block";
    }
  } catch (err) {
    spinner.style.display = "none";
    message.style.color = "#ff5555";
    message.textContent = "Server error. Please try again.";
    errorX.style.display = "block";
    console.error(err);
  }
});