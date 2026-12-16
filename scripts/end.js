const winner = sessionStorage.getItem("winner");
if (winner) {
    document.getElementById("winner").textContent = winner;
}
