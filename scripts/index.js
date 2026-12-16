const mainMenuForm = document.getElementById("main-menu");
const playerNameInput = mainMenuForm.querySelector("input");
const startBtn = mainMenuForm.querySelector("button");

playerNameInput.addEventListener("input", () => {
    const text = playerNameInput.value;
    if (text.length !== 0) {
        startBtn.removeAttribute("disabled");
    }
    else {
        startBtn.setAttribute("disabled", "");
    }
});

mainMenuForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const text = playerNameInput.value;

    if (text.length === 0) {
        alert("Введите имя!");
        return;
    };

    sessionStorage.setItem("player_name", text);

    window.location.href = "game.html";
});