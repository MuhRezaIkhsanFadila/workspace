document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form");
  form?.addEventListener("submit", () => {
    form.querySelector("button")?.setAttribute("disabled", "true");
  });
});
