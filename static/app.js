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
const stitch = document.getElementById('stitch');
const one = document.createElement('canvas'); // one copy of the pattern
const S = 16; // pixels per tile in that copy

// Each stitch is a list of ovals: [x, y, width radius, height radius, tilt], sized for a 1 x 1 tile
const STITCHES = {
  knit: [[0.32, 0.5, 0.15, 0.45, -0.45], [0.68, 0.5, 0.15, 0.45, 0.45]],
  arrow: [[0.32, 0.5, 0.15, 0.45, 0.45], [0.68, 0.5, 0.15, 0.45, -0.45]],
  purl: [[0.5, 0.5, 0.47, 0.3, 0]],
  cross: [[0.5, 0.5, 0.1, 0.6, 0.785], [0.5, 0.5, 0.1, 0.6, -0.785]],
  bead: [[0.5, 0.5, 0.4, 0.4, 0]],
};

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

// Rebuild the grid at a new size; colorAt(r, c) gives each new tile's color from the old grid
function rebuild(newRows, newCols, colorAt) {
  const old = getTiles().map((t) => t.dataset.color);
  grid.innerHTML = '';
  for (let r = 0; r < newRows; r++) {
    for (let c = 0; c < newCols; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      setColor(tile, colorAt(old, r, c));
      grid.appendChild(tile);
    }
  }
  rows = rowsInput.value = newRows;
  cols = colsInput.value = newCols;
  board.style.setProperty('--cols', cols);
  board.style.setProperty('--rows', rows);
  drawScales();
}

// Resize, keeping colors that still fit
function resize() {
  if (!rowsInput.checkValidity() || !colsInput.checkValidity()) {
    rowsInput.value = rows;
    colsInput.value = cols;
    return;
  }
  rebuild(Number(rowsInput.value), Number(colsInput.value),
    (old, r, c) => (r < rows && c < cols ? old[r * cols + c] : ''));
}
rowsInput.addEventListener("change", resize);
colsInput.addEventListener("change", resize);

// Rotate 90 degrees clockwise: new tile (r, c) comes from old tile (rows - 1 - c, r)
document.getElementById('rotate').addEventListener('click', () => {
  rebuild(cols, rows, (old, r, c) => old[(rows - 1 - c) * cols + r]);
});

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
  one.width = cols * S;
  one.height = rows * S;
  const oneCtx = one.getContext('2d');
  oneCtx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  oneCtx.lineWidth = 0.05;
  getTiles().forEach((t, i) => {
    const color = t.dataset.color || bgInput.value;
    oneCtx.setTransform(S, 0, 0, S, (i % cols) * S, Math.floor(i / cols) * S); // draw in 1 x 1 tile units
    oneCtx.fillStyle = color;
    oneCtx.fillRect(0, 0, 1, 1);
    if (stitch.value === 'square') return;
    oneCtx.fillStyle = 'rgba(0, 0, 0, 0.3)'; // darker gaps between stitches
    oneCtx.fillRect(0, 0, 1, 1);
    oneCtx.fillStyle = color;
    STITCHES[stitch.value].forEach(([x, y, rx, ry, tilt]) => {
      oneCtx.beginPath();
      oneCtx.ellipse(x, y, rx, ry, tilt, 0, 2 * Math.PI);
      oneCtx.fill();
      oneCtx.stroke();
    });
  });
  const box = canvas.parentElement;
  const cell = Math.min(box.clientWidth / (2 * cols), box.clientHeight / rows);
  canvas.width = 2 * cols * cell;
  canvas.height = rows * cell;
  const pattern = ctx.createPattern(one, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(cell / S / zoom.value));
  ctx.imageSmoothingEnabled = stitch.value !== 'square';
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  zoomLevel.textContent = `${2 * zoom.value} x ${zoom.value} repeats`;
}

// Redraw whenever a tile, the grid size or the background changes
new MutationObserver(drawPreview).observe(grid, { subtree: true, childList: true, attributeFilter: ['data-color', 'style'] });
zoom.addEventListener('input', drawPreview);
stitch.addEventListener('change', drawPreview);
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