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
let selectedShip = null;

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
    document.getElementById("start-btn").disabled = false;
}

function pickUpShip(ship) {
    const isVertical = ship.length > 1 && ship.cells[0][0] !== ship.cells[1][0];
    selectedShip = { ship, isVertical };
    document.getElementById("start-btn").disabled = true;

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
    if (selectedShip) return;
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
    document.getElementById("update-btn").addEventListener("click", randomizePlayerFleet);

    randomizePlayerFleet();
    placeFleetRandomly(enemyBoard, enemyShips);
    document.getElementById("player-name").textContent = sessionStorage.getItem("player_name");
});
