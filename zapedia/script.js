const countdownEl = document.getElementById("countdown");
const scrollButtons = document.querySelectorAll("[data-scroll]");
const API_BASE = window.ZAPEDIA_API_BASE || "";

function startCountdown(minutes = 30) {
  let remaining = minutes * 60;

  const timer = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      clearInterval(timer);
      remaining = minutes * 60;
      startCountdown(minutes);
      return;
    }
    const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
    const secs = String(remaining % 60).padStart(2, "0");
    countdownEl.textContent = `00:${mins}:${secs}`;
  }, 1000);
}

if (countdownEl) {
  startCountdown();
}

scrollButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.scroll);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});

const authForms = [
  { id: "auth-register", endpoint: "/api/auth/register" },
  { id: "auth-login", endpoint: "/api/auth/login" },
];

const setStatus = (formId, status, message) => {
  const statusEl = document.querySelector(`[data-status="${formId}"]`);
  if (!statusEl) return;
  statusEl.textContent = message || "";
  statusEl.classList.remove("success", "error", "loading");
  if (status) {
    statusEl.classList.add(status);
  }
};

authForms.forEach(({ id, endpoint }) => {
  const form = document.getElementById(id);
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(form).entries());
    setStatus(id, "loading", "Memproses...");

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result?.message || "Terjadi kesalahan.");
      }

      setStatus(id, "success", result?.message || "Berhasil!");
      if (id === "auth-register") {
        form.reset();
      }
    } catch (error) {
      setStatus(id, "error", error.message);
    }
  });
});
