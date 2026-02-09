// ——— FINAL & PERFECT FINGERPRINT + DEVICE INFO ———
function getDeviceFingerprint() {
  const canvas = (() => {
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      ctx.textBaseline = "top";
      ctx.font = "14px Arial";
      ctx.fillStyle = "#f60";
      ctx.fillText("NexOra Fingerprint 2025", 2, 2);
      ctx.fillStyle = "#069";
      ctx.fillText("Unique Hash", 2, 20);
      return canvas.toDataURL();
    } catch (e) { return ""; }
  })();

  const data = [
    navigator.userAgent,
    navigator.language || navigator.userLanguage,
    screen.width + "x" + screen.height + "x" + screen.colorDepth,
    new Date().getTimezoneOffset(),
    !!window.sessionStorage,
    !!window.indexedDB,
    canvas,
    navigator.hardwareConcurrency || "",
    navigator.deviceMemory || ""
  ].join("|||");

  return btoa(data).replace(/=/g, "").substring(0, 64);
}

// ——— DOM READY ———
document.addEventListener("DOMContentLoaded", () => {
  const fpInput = document.getElementById("fingerprint");
  if (fpInput) {
    const fp = getDeviceFingerprint();
    fpInput.value = fp;
    console.log("Device Fingerprint:", fp);
  }

  document.getElementById("loginBtn")?.addEventListener("click", async () => {
    const loginBtn = document.getElementById("loginBtn");
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const fingerprint = document.getElementById("fingerprint").value;
    const errorBox = document.getElementById("error");

    if (!email || !password) {
      errorBox.textContent = "Fill in all fields";
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = "Logging in...";

    try {
      const res = await fetch("https://nexora-backend-qhhc.onrender.com/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, deviceFingerprint: fingerprint })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        errorBox.textContent = data.message || "Login failed";
        return;
      }

      // SUCCESS – SAVE EVERYTHING CORRECTLY
      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("currentFingerprint", fingerprint);     // THIS WAS THE MISSING PIECE
      localStorage.setItem("nexoraLoginData", JSON.stringify(data));

      // Optional: show success for 300ms
      loginBtn.textContent = "Success!";
      setTimeout(() => {
        window.location.href = "admin-dashboard.html";
      }, 300);

    } catch (err) {
      errorBox.textContent = "Network error";
      console.error(err);
    } finally {
      setTimeout(() => {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login";
      }, 1000);
    }
  });
});
