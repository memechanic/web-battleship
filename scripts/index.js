const mainMenuForm = document.getElementById("main-menu");
const playerNameInput = mainMenuForm.querySelector("input");
const startBtn = mainMenuForm.querySelector("button");

playerNameInput.addEventListener("input", () => {
    startBtn.disabled = playerNameInput.value.trim().length === 0;
});

mainMenuForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const text = playerNameInput.value.trim();

    if (text.length === 0) {
        alert("Введите имя!");
        return;
    };

    sessionStorage.setItem("player_name", text);

    window.location.href = "game.html";
});
