const winner = sessionStorage.getItem("winner");
if (winner) {
    document.getElementById("winner").textContent = winner;
    document.getElementById("score").textContent = sessionStorage.getItem("winner_score") ?? "—";
    document.getElementById("sunk-ships").textContent = sessionStorage.getItem("sunk_ships") ?? "—";
    document.getElementById("play-time").textContent = sessionStorage.getItem("play_time") ?? "00:00";
}
