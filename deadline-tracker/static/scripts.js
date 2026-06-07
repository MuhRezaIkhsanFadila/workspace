document.addEventListener("DOMContentLoaded", () => {
    const taskCards = document.querySelectorAll(".task-card");

    function updateCountdowns() {
        const now = Date.now();
        taskCards.forEach((card) => {
            const deadline = new Date(card.dataset.deadline).getTime();
            const display = card.querySelector(".countdown");
            if (!display || Number.isNaN(deadline)) return;

            const diff = deadline - now;
            card.classList.remove("overdue", "highlight");
            display.classList.remove("overdue", "soon");

            if (diff <= 0) {
                display.textContent = "Overdue";
                display.classList.add("overdue");
                card.classList.add("overdue");
                return;
            }

            const minutes = Math.floor(diff / 60000);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);
            const remainingHours = hours % 24;
            const remainingMinutes = minutes % 60;

            display.textContent = `${days}h ${remainingHours}j ${remainingMinutes}m`;

            if (diff < 24 * 60 * 60 * 1000) {
                display.classList.add("soon");
                card.classList.add("highlight");
            }
        });
    }

    updateCountdowns();
    setInterval(updateCountdowns, 60 * 1000);
});
