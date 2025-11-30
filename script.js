const SIZE = 4;
const STORAGE_KEY = "apple2048-game";
const BEST_KEY = "apple2048-best-score";
const LEADERBOARD_KEY = "apple2048-leaderboard";

let grid = [];
let score = 0;
let bestScore = 0;
let previousGrid = null;
let previousScore = 0;
let canUndo = false;
let gameOver = false;

let boardElement;
let scoreElement;
let bestScoreElement;
let gameOverOverlay;
let finalScoreElement;
let saveRecordContainer;
let recordSavedMessage;
let playerNameInput;
let leaderboardBody;

let touchStartX = 0;
let touchStartY = 0;

function createEmptyGrid() {
  const g = [];
  for (let r = 0; r < SIZE; r++) {
    const row = [];
    for (let c = 0; c < SIZE; c++) {
      row.push(0);
    }
    g.push(row);
  }
  return g;
}

function createBoard() {
  boardElement.innerHTML = "";
  for (let i = 0; i < SIZE * SIZE; i++) {
    const cell = document.createElement("div");
    cell.className = "cell cell-empty";
    boardElement.appendChild(cell);
  }
}

function getEmptyCells() {
  const cells = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] === 0) {
        cells.push({ r, c });
      }
    }
  }
  return cells;
}

function addRandomTiles(count) {
  const empty = getEmptyCells();
  const newTiles = [];
  if (empty.length === 0) {
    return newTiles;
  }
  let tilesToAdd = count;
  if (tilesToAdd > empty.length) {
    tilesToAdd = empty.length;
  }
  for (let i = 0; i < tilesToAdd; i++) {
    const index = Math.floor(Math.random() * empty.length);
    const cell = empty.splice(index, 1)[0];
    const value = Math.random() < 0.9 ? 2 : 4;
    grid[cell.r][cell.c] = value;
    newTiles.push({ r: cell.r, c: cell.c });
  }
  return newTiles;
}

function arraysEqual(a, b) {
  if (!a || !b || a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function processLine(line) {
  const arr = [];
  for (let i = 0; i < line.length; i++) {
    if (line[i] !== 0) {
      arr.push(line[i]);
    }
  }
  let scoreDelta = 0;
  let changed;
  do {
    changed = false;
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] !== 0 && arr[i] === arr[i + 1]) {
        const merged = arr[i] * 2;
        arr[i] = merged;
        scoreDelta += merged;
        arr.splice(i + 1, 1);
        changed = true;
      }
    }
  } while (changed);
  while (arr.length < SIZE) {
    arr.push(0);
  }
  return { line: arr, scoreDelta };
}

function hasMoves() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] === 0) {
        return true;
      }
    }
  }
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const value = grid[r][c];
      if (r < SIZE - 1 && value === grid[r + 1][c]) {
        return true;
      }
      if (c < SIZE - 1 && value === grid[r][c + 1]) {
        return true;
      }
    }
  }
  return false;
}

function updateScoreUI() {
  scoreElement.textContent = String(score);
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_KEY, String(bestScore));
  }
  bestScoreElement.textContent = String(bestScore);
}

function updateBoard(newTiles, mergedTiles) {
  const cells = boardElement.children;
  const newSet = {};
  const mergedSet = {};
  if (newTiles) {
    for (let i = 0; i < newTiles.length; i++) {
      const key = newTiles[i].r + "-" + newTiles[i].c;
      newSet[key] = true;
    }
  }
  if (mergedTiles) {
    for (let i = 0; i < mergedTiles.length; i++) {
      const key = mergedTiles[i].r + "-" + mergedTiles[i].c;
      mergedSet[key] = true;
    }
  }
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const index = r * SIZE + c;
      const cell = cells[index];
      const value = grid[r][c];
      cell.className = "cell";
      if (value === 0) {
        cell.textContent = "";
        cell.classList.add("cell-empty");
      } else {
        cell.textContent = String(value);
        const valueClass = "cell-" + value;
        cell.classList.add(valueClass);
      }
      const key = r + "-" + c;
      if (newSet[key]) {
        cell.classList.add("cell-new");
      }
      if (mergedSet[key]) {
        cell.classList.add("cell-merged");
      }
    }
  }
}

function move(direction) {
  if (gameOver) {
    return;
  }
  const originalGrid = [];
  for (let r = 0; r < SIZE; r++) {
    originalGrid.push(grid[r].slice());
  }
  const originalScore = score;
  let moved = false;
  let totalDelta = 0;
  const newGrid = createEmptyGrid();
  if (direction === "left" || direction === "right") {
    for (let r = 0; r < SIZE; r++) {
      const row = grid[r].slice();
      if (direction === "right") {
        row.reverse();
      }
      const result = processLine(row);
      let newRow = result.line;
      if (direction === "right") {
        newRow = newRow.slice().reverse();
      }
      newGrid[r] = newRow;
      if (!arraysEqual(newRow, grid[r])) {
        moved = true;
      }
      totalDelta += result.scoreDelta;
    }
  } else {
    for (let c = 0; c < SIZE; c++) {
      const col = [];
      for (let r = 0; r < SIZE; r++) {
        col.push(grid[r][c]);
      }
      if (direction === "down") {
        col.reverse();
      }
      const result = processLine(col);
      let newCol = result.line;
      if (direction === "down") {
        newCol = newCol.slice().reverse();
      }
      for (let r = 0; r < SIZE; r++) {
        newGrid[r][c] = newCol[r];
      }
      for (let r = 0; r < SIZE; r++) {
        if (grid[r][c] !== newGrid[r][c]) {
          moved = true;
        }
      }
      totalDelta += result.scoreDelta;
    }
  }
  if (!moved) {
    return;
  }
  previousGrid = originalGrid;
  previousScore = originalScore;
  canUndo = true;
  grid = newGrid;
  score += totalDelta;
  const newTiles = addRandomTiles(Math.random() < 0.5 ? 1 : 2);
  const mergedTiles = [];
  const newSet = {};
  for (let i = 0; i < newTiles.length; i++) {
    const key = newTiles[i].r + "-" + newTiles[i].c;
    newSet[key] = true;
  }
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const key = r + "-" + c;
      if (newSet[key]) {
        continue;
      }
      const before = originalGrid[r][c];
      const after = grid[r][c];
      if (after !== 0 && after !== before) {
        mergedTiles.push({ r, c });
      }
    }
  }
  updateScoreUI();
  updateBoard(newTiles, mergedTiles);
  gameOver = !hasMoves();
  if (gameOver) {
    canUndo = false;
    showGameOverOverlay();
  }
  saveGameState();
}

function undoMove() {
  if (!canUndo || !previousGrid || gameOver) {
    return;
  }
  const restored = [];
  for (let r = 0; r < SIZE; r++) {
    restored.push(previousGrid[r].slice());
  }
  grid = restored;
  score = previousScore;
  canUndo = false;
  gameOver = false;
  updateScoreUI();
  updateBoard();
  saveGameState();
}

function showGameOverOverlay() {
  finalScoreElement.textContent = String(score);
  document.getElementById("game-over-message").textContent = "Игра окончена";
  recordSavedMessage.classList.add("hidden");
  saveRecordContainer.style.display = "flex";
  playerNameInput.value = "";
  gameOverOverlay.classList.remove("hidden");
}

function hideGameOverOverlay() {
  gameOverOverlay.classList.add("hidden");
}

function newGame() {
  grid = createEmptyGrid();
  score = 0;
  previousGrid = null;
  previousScore = 0;
  canUndo = false;
  gameOver = false;
  const initialTiles = Math.floor(Math.random() * 3) + 1;
  addRandomTiles(initialTiles);
  updateScoreUI();
  updateBoard();
  hideGameOverOverlay();
  saveGameState();
}

function loadLeaderboard() {
  const data = localStorage.getItem(LEADERBOARD_KEY);
  if (!data) {
    return [];
  }
  try {
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (e) {
  }
  return [];
}

function saveLeaderboard(records) {
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(records));
}

function formatDate(date) {
  const d = date.getDate().toString().padStart(2, "0");
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const y = date.getFullYear();
  const hh = date.getHours().toString().padStart(2, "0");
  const mm = date.getMinutes().toString().padStart(2, "0");
  return d + "." + m + "." + y + " " + hh + ":" + mm;
}

function saveScoreRecord() {
  const nameRaw = playerNameInput.value.trim();
  const name = nameRaw === "" ? "Без имени" : nameRaw;
  const record = {
    name,
    score,
    ts: Date.now(),
    date: formatDate(new Date())
  };
  const records = loadLeaderboard();
  records.push(record);
  records.sort(function (a, b) {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.ts - b.ts;
  });
  const trimmed = records.slice(0, 10);
  saveLeaderboard(trimmed);
  renderLeaderboard();
  saveRecordContainer.style.display = "none";
  recordSavedMessage.classList.remove("hidden");
}

function renderLeaderboard() {
  const records = loadLeaderboard();
  leaderboardBody.innerHTML = "";
  for (let i = 0; i < records.length; i++) {
    const tr = document.createElement("tr");
    const rankTd = document.createElement("td");
    const nameTd = document.createElement("td");
    const scoreTd = document.createElement("td");
    const dateTd = document.createElement("td");
    rankTd.textContent = String(i + 1);
    nameTd.textContent = records[i].name;
    scoreTd.textContent = String(records[i].score);
    dateTd.textContent = records[i].date;
    tr.appendChild(rankTd);
    tr.appendChild(nameTd);
    tr.appendChild(scoreTd);
    tr.appendChild(dateTd);
    leaderboardBody.appendChild(tr);
  }
}

function saveGameState() {
  const state = {
    grid,
    score,
    previousGrid,
    previousScore,
    canUndo,
    gameOver
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadGameState() {
  const bestFromStorage = localStorage.getItem(BEST_KEY);
  if (bestFromStorage) {
    const parsed = parseInt(bestFromStorage, 10);
    if (!isNaN(parsed)) {
      bestScore = parsed;
    }
  }
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) {
    newGame();
    return;
  }
  try {
    const state = JSON.parse(data);
    if (!state || !state.grid || state.grid.length !== SIZE) {
      newGame();
      return;
    }
    grid = state.grid;
    score = state.score || 0;
    previousGrid = state.previousGrid || null;
    previousScore = state.previousScore || 0;
    canUndo = !!state.canUndo;
    gameOver = !!state.gameOver;
  } catch (e) {
    newGame();
    return;
  }
  updateScoreUI();
  updateBoard();
  if (gameOver) {
    showGameOverOverlay();
  }
}

function handleKeyDown(event) {
  const key = event.key;
  if (key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown") {
    event.preventDefault();
  }
  if (key === "ArrowLeft") {
    move("left");
  } else if (key === "ArrowRight") {
    move("right");
  } else if (key === "ArrowUp") {
    move("up");
  } else if (key === "ArrowDown") {
    move("down");
  }
}

function handleTouchStart(event) {
  if (!event.touches || event.touches.length === 0) {
    return;
  }
  const touch = event.touches[0];
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
}

function handleTouchEnd(event) {
  if (!event.changedTouches || event.changedTouches.length === 0) {
    return;
  }
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const threshold = 30;
  if (absX < threshold && absY < threshold) {
    return;
  }
  if (absX > absY) {
    if (dx > 0) {
      move("right");
    } else {
      move("left");
    }
  } else {
    if (dy > 0) {
      move("down");
    } else {
      move("up");
    }
  }
}

function init() {
  boardElement = document.getElementById("game-board");
  scoreElement = document.getElementById("score");
  bestScoreElement = document.getElementById("best-score");
  gameOverOverlay = document.getElementById("game-over-overlay");
  finalScoreElement = document.getElementById("final-score-value");
  saveRecordContainer = document.getElementById("save-record-container");
  recordSavedMessage = document.getElementById("record-saved-message");
  playerNameInput = document.getElementById("player-name");
  leaderboardBody = document.getElementById("leaderboard-body");

  createBoard();
  renderLeaderboard();
  loadGameState();

  document.getElementById("new-game").addEventListener("click", function () {
    newGame();
  });

  document.getElementById("undo").addEventListener("click", function () {
    undoMove();
  });

  document.getElementById("show-leaderboard").addEventListener("click", function () {
    renderLeaderboard();
    document.getElementById("leaderboard-modal").classList.remove("hidden");
  });

  document.getElementById("close-leaderboard").addEventListener("click", function () {
    document.getElementById("leaderboard-modal").classList.add("hidden");
  });

  document.getElementById("save-score").addEventListener("click", function () {
    if (gameOver) {
      saveScoreRecord();
    }
  });

  document.getElementById("restart-from-overlay").addEventListener("click", function () {
    newGame();
  });

  document.getElementById("close-overlay").addEventListener("click", function () {
    hideGameOverOverlay();
  });

  document.addEventListener("keydown", handleKeyDown);

  boardElement.addEventListener("touchstart", handleTouchStart, { passive: true });
  boardElement.addEventListener("touchend", handleTouchEnd, { passive: true });

  const arrowButtons = document.querySelectorAll(".arrow-button");
  for (let i = 0; i < arrowButtons.length; i++) {
    arrowButtons[i].addEventListener("click", function () {
      const dir = arrowButtons[i].getAttribute("data-dir");
      if (dir) {
        move(dir);
      }
    });
  }
}

init();
