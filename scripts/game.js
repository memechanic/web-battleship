const abc = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К']

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1) + min);
}

const areArraysEqual = (a, b) =>
    a.length === b.length && a.every((item, index) => item === b[index]);

const playerBoard = Array.from({ length: 10 }, () =>
    Array.from({ length: 10 }, () => ({ ship: null, shot: false }))
);

const ships = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1]

const adjShift = [
    [-1, -1], [-1, 0], [-1, +1],
    [0, -1], [0, +1],
    [+1, -1], [+1, 0], [+1, +1],
]

function generateShip(board, row, col, ship, isVertical) {
    const shipCells = [];
    for (let i = 0; i < ship; i++) {
        const r = row + (isVertical ? i : 0);
        const c = col + (isVertical ? 0 : i);

        // Корабль не влез
        if (r < 0 || r > 9 || c < 0 || c > 9) return null;
        if (board[r][c].ship !== null) return null;

        shipCells.push([r, c]);
    }
    return shipCells;
}

function canPlace(board, row, col, ship, isVertical) {

    const shipCells = generateShip(board, row, col, ship, isVertical);
    if (shipCells === null) return false;

    const isAdjFree = shipCells.every(([sr, sc]) => {
        return adjShift.every(([dr, dc]) => {
            const r = sr + dr;
            const c = sc + dc;

            //Если в поле условие false
            if (r < 0 || r > 9 || c < 0 || c > 9) return true;

            return board[r][c].ship === null;
        });
    })

    return isAdjFree;
}

function generateRandShips(board) {
    ships.forEach(ship => {
        let success = false;

        while (!success) {
            let col = randomInt(0, 9);
            let row = randomInt(0, 9);
            const isVertical = Boolean(randomInt(0, 1));

            const fits = canPlace(board, row, col, ship, isVertical);

            if (!fits) continue;

            // Для проверки на этапе отображения
            const isDead = Math.random() < 0.3;

            for (let i = 0; i < ship; i++) {
                const r = row + (isVertical ? i : 0);
                const c = col + (isVertical ? 0 : i);

                board[r][c].ship = ship;

                // На этапе отображения
                board[r][c].shot = isDead;
            }

            success = true;
        }
    });
}

function clearBoard(board) {
    for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
            board[r][c] = { ship: null, shot: false };
        }
    }
}

function renderBoard(board, owner) {
    const table = document.querySelector(`[data-board="${owner}"]`);

    for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
            const cell = board[r][c];
            const td = table.querySelector(`[data-r="${r}"][data-c="${c}"]`);

            td.classList.remove("ship", "shot", "miss");
            td.innerHTML = "";

            const hasShip = cell.ship !== null;

            if (hasShip) td.classList.add("ship");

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

function updatePlayerBoard() {
    clearBoard(playerBoard);
    generateRandShips(playerBoard);

    randomHits(playerBoard);

    renderBoard(playerBoard, "player");
}


function randomHits(board) {
    const hits = Array.from({ length: 10 }, () => ([randomInt(0, 9), randomInt(0, 9)]));

    hits.forEach(([r, c]) => {
        board[r][c].shot = true;
    });
}


document.querySelectorAll(".battle-field").forEach((table) => {
    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");
    thead.append(document.createElement("th"));

    for (let i = 0; i < abc.length; i++) {
        const th = document.createElement("th");
        th.textContent = abc[i];
        thead.append(th);
    }

    for (let r = 0; r < 10; r++) {
        const row = document.createElement("tr");
        const th = document.createElement("th");
        th.textContent = r + 1;
        row.append(th);
        for (let c = 0; c < 10; c++) {
            const col = document.createElement("td");
            col.dataset["r"] = r;
            col.dataset["c"] = c;
            row.append(col);
        }
        tbody.append(row);
    }

});

document.getElementById("update-btn").addEventListener('click', updatePlayerBoard);

window.addEventListener("load", () => {
    updatePlayerBoard();

});