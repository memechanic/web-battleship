const winner = sessionStorage.getItem("winner");
if (winner) {
    document.getElementById("winner").textContent = winner;
    document.getElementById("score").textContent = sessionStorage.getItem("score") ?? "0";
    document.getElementById("play-time").textContent = sessionStorage.getItem("play_time") ?? "00:00";
}
