// addcoins.js — NexOra Economy & Sidebar Logic

document.addEventListener("DOMContentLoaded", () => {
    // --- SIDEBAR CONTROLS ---
    const menuBtn = document.getElementById("menuBtn");
    const closeSidebar = document.getElementById("closeSidebar"); // Explicit X button
    const sidebar = document.getElementById("sidebar");
    const logoutBtn = document.getElementById("logoutBtn");

    if (menuBtn && sidebar) {
        // Open Sidebar
        menuBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            sidebar.classList.add("open");
        });

        // Close Sidebar via X Button
        if (closeSidebar) {
            closeSidebar.addEventListener("click", () => {
                sidebar.classList.remove("open");
            });
        }

        // Close sidebar when clicking outside on mobile
        document.addEventListener("click", (e) => {
            if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== menuBtn) {
                sidebar.classList.remove("open");
            }
        });
    }

    // --- LOGOUT LOGIC ---
    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.href = "admin-login.html";
        });
    }

    // --- ADD COINS FORM LOGIC ---
    const form = document.getElementById("addCoinsForm");
    const statusMsg = document.getElementById("statusMsg");

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = document.getElementById("email").value.trim();
            const amount = Number(document.getElementById("amount").value);

            const token = localStorage.getItem("adminToken");
            if (!token) {
                alert("Session expired. Please login again.");
                window.location.href = "admin-login.html";
                return;
            }

            // UI Feedback: Processing
            statusMsg.textContent = "Processing Transaction...";
            statusMsg.style.color = "var(--neon-green)"; 
            statusMsg.style.opacity = "0.7";

            try {
                const res = await fetch(
                    "https://nexora-backend-qhhc.onrender.com/api/admin/add-coins",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`,
                        },
                        body: JSON.stringify({ email, amount }),
                    }
                );

                const data = await res.json();

                if (!res.ok) {
                    statusMsg.textContent = `❌ ${data.message || "Error processing request"}`;
                    statusMsg.style.color = "var(--neon-red)";
                    statusMsg.style.opacity = "1";
                    return;
                }

                // Success State
                statusMsg.innerHTML = `<i class="fas fa-check-circle"></i> Success! New Balance: <strong>${data.coins.toLocaleString()}</strong>`;
                statusMsg.style.color = "var(--neon-green)";
                statusMsg.style.opacity = "1";

                form.reset();

                // Clear success message after 5 seconds
                setTimeout(() => {
                    statusMsg.textContent = "";
                }, 5000);

            } catch (err) {
                console.error("Server error:", err);
                statusMsg.textContent = "❌ Connection Failed. Check your network.";
                statusMsg.style.color = "var(--neon-red)";
                statusMsg.style.opacity = "1";
            }
        });
    }
});
