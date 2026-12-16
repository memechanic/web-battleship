const BOARD_SIZE = 10;
const GAME_DURATION = 10 * 60;
const COLUMN_LABELS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'];
const FLEET_LENGTHS = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
const NEIGHBOR_OFFSETS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1],
];

const playerBoard = createEmptyBoard();
const enemyBoard = createEmptyBoard();
const playerShips = [];
const enemyShips = [];
let selectedShip = null;
let computerTimeoutId = null;
let timerId;
let deadline;
let remainingMs = GAME_DURATION * 1000;
const computerTurnTime = {
    min: 700, max: 1000
}


const game = {
    status: "setup",
    currentTurn: "player",
    scores: { player: 0, enemy: 0 },
    timeLeft: GAME_DURATION
};

function formatTime(seconds) {
    const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
    const rest = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${rest}`;
}

function startTimer() {
    deadline = performance.now() + remainingMs;
    updateTimer();
}

function updateTimer() {
    if (game.status !== "playing") return;

    remainingMs = Math.max(0, deadline - performance.now());
    game.timeLeft = Math.ceil(remainingMs / 1000);
    document.getElementById("timer").textContent = `Время: ${formatTime(game.timeLeft)}`;
    clearTimeout(timerId);
    if (game.timeLeft === 0) {
        finishGame("enemy");
        return;
    }

    // После паузы до смены секунды может оставаться меньше 1000 мс.
    timerId = setTimeout(updateTimer, remainingMs % 1000 || 1000);
}

function updateScore(owner, result) {
    if (result === "hit") game.scores[owner] += 10;
    if (result === "sunk") game.scores[owner] += 30;
    if (result === "miss") game.scores[owner] = Math.max(0, game.scores[owner] - 2);
    if (result === "victory") game.scores[owner] += 100 + game.timeLeft;

    if (owner === "player") {
        document.getElementById("score").textContent = `Счет: ${game.scores.player}`;
    }
}

function updateGameControls() {
    const isSetup = game.status === "setup";
    const isPlaying = game.status === "playing";
    document.body.dataset.gameStatus = game.status;
    document.getElementById("update-btn").disabled = !isSetup;

    const startButton = document.getElementById("start-btn");
    startButton.disabled = selectedShip !== null || game.status === "finished";
    startButton.classList.toggle("btn-primary", isSetup);
    startButton.classList.toggle("btn-outline-primary", !isSetup);
    startButton.querySelector("i").className = isPlaying ? "bi bi-pause-fill" : "bi bi-play-fill";
    startButton.title = isSetup ? "Начать игру" : (isPlaying ? "Пауза" : "Продолжить");

    const status = document.getElementById("game-status");
    if (isSetup) {
        status.textContent = "Расстановка кораблей";
    } else if (isPlaying) {
        status.textContent = game.currentTurn === "player" ? "Ваш ход" : "Ход компьютера";
    } else if (game.status === "paused") {
        status.textContent = "Пауза";
    } else {
        status.textContent = "Игра завершена";
        startButton.title = "Игра завершена";
    }
}

function startGame() {
    if (game.status !== "setup" || selectedShip) return;

    game.status = "playing";
    game.currentTurn = "player";
    startTimer();
    updateGameControls();
}

function togglePause() {
    if (game.status !== "playing" && game.status !== "paused") return;

    if (game.status === "playing") {
        updateTimer();
        if (game.status === "finished") return;
        clearTimeout(timerId);
        game.status = "paused";
        clearTimeout(computerTimeoutId);
    } else {
        game.status = "playing";
        startTimer();
        if (game.currentTurn === "enemy") scheduleComputerTurn();
    }
    updateGameControls();
}

function scheduleComputerTurn() {
    const t = randomInt(computerTurnTime.min, computerTurnTime.max);
    computerTimeoutId = setTimeout(computerTurn, t);
}

function isFleetDestroyed(ships) {
    return ships.every(ship => ship.hits === ship.length);
}

function countSunkShips(ships) {
    return ships.filter(ship => ship.hits === ship.length).length;
}

function finishGame(winner) {
    if (game.status === "finished") return;
    game.status = "finished";
    clearTimeout(timerId);
    clearTimeout(computerTimeoutId);
    updateGameControls();

    const playerWon = winner === "player";
    updateScore(winner, "victory");
    sessionStorage.setItem("winner_score", game.scores[winner]);
    const sunkByPlayer = countSunkShips(enemyShips);
    const sunkByComputer = countSunkShips(playerShips);
    sessionStorage.setItem("sunk_ships", `${sunkByPlayer}:${sunkByComputer}`);
    sessionStorage.setItem("play_time", formatTime(GAME_DURATION - game.timeLeft));
    const playerName = sessionStorage.getItem("player_name") || "Игрок";
    sessionStorage.setItem("winner", playerWon ? playerName : "Компьютер");

    document.getElementById("game-over-title").textContent = playerWon ? "Победа!" : "Поражение :(";
    const modal = new bootstrap.Modal(document.getElementById("game-over-modal"));
    setTimeout(() => modal.show(), 500);
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1) + min);
}

function createEmptyBoard() {
    return Array.from({ length: BOARD_SIZE }, () =>
        Array.from({ length: BOARD_SIZE }, () => ({ shipId: null, shot: false }))
    );
}

function clearBoard(board, ships) {
    ships.length = 0;
    for (const row of board) {
        for (const cell of row) {
            cell.shipId = null;
            cell.shot = false;
        }
    }
}

function isInsideBoard(row, col) {
    return Number.isInteger(row) && Number.isInteger(col) &&
        row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function getShipCells(row, col, shipLength, isVertical) {
    const cells = [];
    for (let i = 0; i < shipLength; i++) {
        const shipRow = row + (isVertical ? i : 0);
        const shipCol = col + (isVertical ? 0 : i);
        cells.push([shipRow, shipCol]);
    }
    return cells;
}

function canPlaceShip(board, cells) {
    for (const [row, col] of cells) {
        if (!isInsideBoard(row, col) || board[row][col].shipId !== null) return false;

        for (const [dr, dc] of NEIGHBOR_OFFSETS) {
            const neighborRow = row + dr;
            const neighborCol = col + dc;
            if (!isInsideBoard(neighborRow, neighborCol)) continue;
            if (board[neighborRow][neighborCol].shipId !== null) return false;
        }
    }
    return true;
}

function placeFleetRandomly(board, ships) {
    clearBoard(board, ships);

    for (const shipLength of FLEET_LENGTHS) {
        let cells;
        do {
            const row = randomInt(0, BOARD_SIZE - 1);
            const col = randomInt(0, BOARD_SIZE - 1);
            const isVertical = Boolean(randomInt(0, 1));
            cells = getShipCells(row, col, shipLength, isVertical);
        } while (!canPlaceShip(board, cells));

        const id = ships.length;
        ships.push({ id, length: shipLength, hits: 0, cells });

        for (const [row, col] of cells) {
            board[row][col].shipId = id;
        }
    }
}

function markCellsAroundShip(board, ship) {
    for (const [row, col] of ship.cells) {
        for (const [dr, dc] of NEIGHBOR_OFFSETS) {
            const neighborRow = row + dr;
            const neighborCol = col + dc;
            if (!isInsideBoard(neighborRow, neighborCol)) continue;

            const cell = board[neighborRow][neighborCol];
            if (cell.shipId === null) cell.shot = true;
        }
    }
}

function shoot(board, ships, row, col) {
    if (!isInsideBoard(row, col)) return "invalid";

    const cell = board[row][col];
    if (cell.shot) return "alreadyShot";

    cell.shot = true;
    if (cell.shipId === null) return "miss";

    const ship = ships[cell.shipId];
    ship.hits++;
    if (ship.hits === ship.length) {
        markCellsAroundShip(board, ship);
        return "sunk";
    }

    return "hit";
}

function renderBoard(board, owner, shotRow, shotCol) {
    const table = document.querySelector(`[data-owner="${owner}"]`);

    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = board[row][col];
            const td = table.querySelector(`[data-r="${row}"][data-c="${col}"]`);

            // Сохраняем значки открытых клеток, чтобы не перезапускать анимацию.
            if (cell.shot && td.firstElementChild) continue;

            td.classList.remove("ship", "shot", "miss");
            td.innerHTML = "";

            const hasShip = cell.shipId !== null;

            if (hasShip && (owner === "player" || cell.shot)) {
                td.classList.add("ship");
            }

            if (cell.shot) {
                if (hasShip) {
                    td.classList.add("shot");
                    td.innerHTML = '<i class="bi bi-x"></i>';
                } else {
                    td.classList.add("miss");
                    td.innerHTML = '<i class="bi bi-dot"></i>';
                }

                if (row === shotRow && col === shotCol) {
                    animateShot(td, hasShip);
                }
            }
        }
    }
}

function animateShot(td, hasShip) {
    const animationClass = hasShip ? "hit-animation" : "miss-animation";
    td.classList.add(animationClass);

    td.addEventListener("animationend", () => {
        td.classList.remove(animationClass);
    }, { once: true });
}

function randomizePlayerFleet() {
    if (game.status !== "setup") return;

    resetShipSelection();
    placeFleetRandomly(playerBoard, playerShips);
    renderBoard(playerBoard, "player");
}

function clearShipPreview() {
    document.querySelectorAll(".ship-preview, .ship-invalid").forEach(cell => {
        cell.classList.remove("ship-preview", "ship-invalid");
    });
}

function resetShipSelection() {
    selectedShip = null;
    clearShipPreview();
    updateGameControls();
}

function pickUpShip(ship) {
    const isVertical = ship.length > 1 && ship.cells[0][0] !== ship.cells[1][0];
    selectedShip = { ship, isVertical };
    updateGameControls();

    // Сохраняем старые координаты в ship.cells для отмены по Escape.
    for (const [row, col] of ship.cells) {
        playerBoard[row][col].shipId = null;
    }
    renderBoard(playerBoard, "player");
}

function getSelectedShipCells(cellElement) {
    const row = Number(cellElement.dataset.r);
    const col = Number(cellElement.dataset.c);
    return getShipCells(row, col, selectedShip.ship.length, selectedShip.isVertical);
}

function showShipPreview(event) {
    if (!selectedShip) return;

    clearShipPreview();
    const cells = getSelectedShipCells(event.currentTarget);
    const previewClass = canPlaceShip(playerBoard, cells) ? "ship-preview" : "ship-invalid";
    const table = document.querySelector('[data-owner="player"]');

    for (const [row, col] of cells) {
        if (!isInsideBoard(row, col)) continue;
        const td = table.querySelector(`[data-r="${row}"][data-c="${col}"]`);
        td.classList.add(previewClass);
    }
}

function handleShipRotation(event) {
    if (!selectedShip) return;
    event.preventDefault();
    selectedShip.isVertical = !selectedShip.isVertical;
    showShipPreview(event);
}

function placeSelectedShip(cells) {
    if (!canPlaceShip(playerBoard, cells)) return;

    const ship = selectedShip.ship;
    ship.cells = cells;
    for (const [row, col] of cells) {
        playerBoard[row][col].shipId = ship.id;
    }
    resetShipSelection();
    renderBoard(playerBoard, "player");
}

function handlePlayerCellClick(event) {
    if (game.status !== "setup") return;

    const cellElement = event.currentTarget;
    if (selectedShip) {
        placeSelectedShip(getSelectedShipCells(cellElement));
        return;
    }

    const { r, c } = cellElement.dataset;
    const shipId = playerBoard[r][c].shipId;
    if (shipId === null) return;

    pickUpShip(playerShips[shipId]);
    showShipPreview(event);
}

function handleEnemyCellClick(event) {
    if (game.status !== "playing" || game.currentTurn !== "player") return;
    updateTimer();
    if (game.status === "finished") return;
    const cellElement = event.currentTarget;
    const row = Number(cellElement.dataset.r);
    const col = Number(cellElement.dataset.c);
    const result = shoot(enemyBoard, enemyShips, row, col);

    if (result === "alreadyShot" || result === "invalid") return;
    updateScore("player", result);
    renderBoard(enemyBoard, "enemy", row, col);

    if (result === "sunk" && isFleetDestroyed(enemyShips)) {
        finishGame("player");
    } else if (result === "miss") {
        game.currentTurn = "enemy";
        updateGameControls();
        scheduleComputerTurn();
    }
}

function computerTurn() {
    if (game.status !== "playing" || game.currentTurn !== "enemy") return;
    updateTimer();
    if (game.status === "finished") return;

    let row, col;
    do {
        row = randomInt(0, BOARD_SIZE - 1);
        col = randomInt(0, BOARD_SIZE - 1);
    } while (playerBoard[row][col].shot);

    const result = shoot(playerBoard, playerShips, row, col);
    updateScore("enemy", result);
    renderBoard(playerBoard, "player", row, col);

    if (result === "sunk" && isFleetDestroyed(playerShips)) {
        finishGame("enemy");
    } else if (result === "miss") {
        game.currentTurn = "player";
        updateGameControls();
    } else {
        scheduleComputerTurn();
    }
}

window.addEventListener("load", () => {
    const playerName = sessionStorage.getItem("player_name")?.trim();
    if (!playerName) {
        window.location.replace("index.html");
        return;
    }

    document.querySelectorAll(".battle-field").forEach((table) => {
        const thead = table.querySelector("thead");
        const tbody = table.querySelector("tbody");
        const headerRow = document.createElement("tr");
        headerRow.append(document.createElement("th"));

        for (const label of COLUMN_LABELS) {
            const th = document.createElement("th");
            th.textContent = label;
            headerRow.append(th);
        }
        thead.append(headerRow);

        for (let row = 0; row < BOARD_SIZE; row++) {
            const rowElement = document.createElement("tr");
            const th = document.createElement("th");
            th.textContent = row + 1;
            rowElement.append(th);

            for (let col = 0; col < BOARD_SIZE; col++) {
                const cellElement = document.createElement("td");
                cellElement.dataset.r = row;
                cellElement.dataset.c = col;
                if (table.dataset.owner === "enemy") {
                    cellElement.addEventListener("click", handleEnemyCellClick);
                } else {
                    cellElement.addEventListener("click", handlePlayerCellClick);
                    cellElement.addEventListener("mouseenter", showShipPreview);
                    cellElement.addEventListener("mouseleave", clearShipPreview);
                    cellElement.addEventListener("contextmenu", handleShipRotation);
                }
                rowElement.append(cellElement);
            }
            tbody.append(rowElement);
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && selectedShip) {
            placeSelectedShip(selectedShip.ship.cells);
        }
    });
    document.getElementById("start-btn").addEventListener("click", () => {
        if (game.status === "setup") startGame();
        else togglePause();
    });
    document.getElementById("update-btn").addEventListener("click", randomizePlayerFleet);

    randomizePlayerFleet();
    placeFleetRandomly(enemyBoard, enemyShips);
    document.getElementById("player-name").textContent = playerName;
});
