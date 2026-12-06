const picker = document.getElementById("color");
const bgInput = document.getElementById('background');
const grid = document.querySelector('.grid');
const board = document.querySelector('.board');
const rowsInput = document.getElementById('rows');
const colsInput = document.getElementById('cols');
const link = document.getElementById('link');
let rows = Number(rowsInput.value);
let cols = Number(colsInput.value);

// Fill one scale with the numbers 1..count
function fillScale(id, count) {
  const scale = document.getElementById(id);
  scale.innerHTML = '';
  for (let i = 1; i <= count; i++) {
    const label = document.createElement('span');
    label.textContent = i;
    scale.appendChild(label);
  }
}

// Number all four sides of the grid
function drawScales() {
  fillScale('scale-top', cols);
  fillScale('scale-bottom', cols);
  fillScale('scale-left', rows);
  fillScale('scale-right', rows);
}
drawScales();

function getTiles() {
  return [...grid.querySelectorAll('.tile')];
}

function setColor(tile, color) {
  tile.dataset.color = color;
  tile.style.background = color;
}

// Paint a tile when clicked
grid.addEventListener('click', (e) => {
  if (e.target.classList.contains('tile')) setColor(e.target, picker.value);
});

// Rebuild the grid at the new size, keeping colors that still fit
function resize() {
  if (!rowsInput.checkValidity() || !colsInput.checkValidity()) {
    rowsInput.value = rows;
    colsInput.value = cols;
    return;
  }
  const newRows = Number(rowsInput.value);
  const newCols = Number(colsInput.value);
  const old = getTiles().map((t) => t.dataset.color);
  grid.innerHTML = '';
  for (let r = 0; r < newRows; r++) {
    for (let c = 0; c < newCols; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      setColor(tile, r < rows && c < cols ? old[r * cols + c] : '');
      grid.appendChild(tile);
    }
  }
  rows = newRows;
  cols = newCols;
  board.style.setProperty('--cols', cols);
  board.style.setProperty('--rows', rows);
  drawScales();
}
rowsInput.addEventListener('change', resize);
colsInput.addEventListener('change', resize);

// Recolor every unpainted tile as the background picker moves
bgInput.addEventListener('input', () => {
  grid.style.setProperty('--bg', bgInput.value);
});

// Reset every tile to unpainted
document.getElementById("clear").addEventListener("click", () => {
  getTiles().forEach((t) => setColor(t, ''));
});

// Send the size and colors to Python, show the returned link
document.getElementById('save').addEventListener('click', async () => {
  const tiles = getTiles().map((t) => t.dataset.color);
  const res = await fetch('/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows, cols, background: bgInput.value, tiles }),
  });
  if (!res.ok) { link.textContent = 'Save failed'; return; }
  const { url } = await res.json();
  link.href = link.textContent = url;
});