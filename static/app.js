const picker = document.getElementById('color');
const bgInput = document.getElementById('background');
const grid = document.querySelector('.grid');
const board = document.querySelector('.board');
const rowsInput = document.getElementById('rows');
const colsInput = document.getElementById('cols');
const link = document.getElementById('link');
const canvas = document.getElementById('preview');
const ctx = canvas.getContext('2d');
const zoom = document.getElementById('zoom');
const zoomLevel = document.getElementById('zoom-level');

// the pattern at 1 pixel per tile
const one = document.createElement('canvas'); 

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
document.getElementById('clear').addEventListener('click', () => {
  getTiles().forEach((t) => setColor(t, ''));
});

// Send the size and colors to Python, show the returned link
async function savePattern() {
  const tiles = getTiles().map((t) => t.dataset.color);
  const res = await fetch('/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows, cols, background: bgInput.value, tiles }),
  });
    if (!res.ok) { link.textContent = "Save failed"; return null; }
  const { url } = await res.json();
  link.href = link.textContent = url;
  return url;
}
document.getElementById('save').addEventListener('click', savePattern);

// Preview: the pattern tiled 2x2; zooming out shows more repeats
function drawPreview() {
  one.width = cols;
  one.height = rows;
  const oneCtx = one.getContext('2d');
  getTiles().forEach((t, i) => {
    oneCtx.fillStyle = t.dataset.color || bgInput.value;
    oneCtx.fillRect(i % cols, Math.floor(i / cols), 1, 1);
  });
  const box = canvas.parentElement;
  const cell = Math.min(box.clientWidth / (2 * cols), box.clientHeight / rows);
  canvas.width = 2 * cols * cell;
  canvas.height = rows * cell;
  const pattern = ctx.createPattern(one, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(cell / zoom.value));
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  zoomLevel.textContent = `${2 * zoom.value} × ${zoom.value} repeats`;
}

// Redraw whenever a tile, the grid size or the background changes
new MutationObserver(drawPreview).observe(grid, { subtree: true, childList: true, attributeFilter: ['data-color', 'style'] });
zoom.addEventListener('input', drawPreview);
window.addEventListener('resize', drawPreview);
document.getElementById('reset-zoom').addEventListener('click', () => {
  zoom.value = 1;
  drawPreview();
});
drawPreview();

// Download the preview exactly as shown
// Save the pattern, then download the preview with the same name
document.getElementById('save-png').addEventListener('click', async () => {
  const url = await savePattern();
  if (!url) return;
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `${url.split('/').pop()}.png`;
  a.click();
});