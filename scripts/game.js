const BOARD_SIZE = 10;
const COLUMN_LABELS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'];
const FLEET_LENGTHS = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
const NEIGHBOR_OFFSETS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1],
];

const playerBoard = createEmptyBoard();
const enemyBoard = createEmptyBoard();
const playerShips = [];
const enemyShips = [];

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

function shoot(board, ships, row, col) {
    if (!isInsideBoard(row, col)) return "invalid";

    const cell = board[row][col];
    if (cell.shot) return "alreadyShot";

    cell.shot = true;
    if (cell.shipId === null) return "miss";

    const ship = ships[cell.shipId];
    ship.hits++;
    return ship.hits === ship.length ? "sunk" : "hit";
}

function renderBoard(board, owner) {
    const table = document.querySelector(`[data-owner="${owner}"]`);

    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = board[row][col];
            const td = table.querySelector(`[data-r="${row}"][data-c="${col}"]`);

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
            }
        }
    }
}

function randomizePlayerFleet() {
    placeFleetRandomly(playerBoard, playerShips);
    renderBoard(playerBoard, "player");
}

function handleEnemyCellClick(event) {
    const cellElement = event.currentTarget;
    const row = Number(cellElement.dataset.r);
    const col = Number(cellElement.dataset.c);
    const result = shoot(enemyBoard, enemyShips, row, col);

    if (result === "alreadyShot" || result === "invalid") return;
    renderBoard(enemyBoard, "enemy");
}

window.addEventListener("load", () => {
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
                }
                rowElement.append(cellElement);
            }
            tbody.append(rowElement);
        }
    });

    document.getElementById("update-btn").addEventListener("click", randomizePlayerFleet);

    randomizePlayerFleet();
    placeFleetRandomly(enemyBoard, enemyShips);
    document.getElementById("player-name").textContent = sessionStorage.getItem("player_name");
});
