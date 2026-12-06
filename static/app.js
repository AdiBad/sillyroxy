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

// Paint a tile when clicked (or reset it to unpainted while erasing)
grid.addEventListener("click", (e) => {
  if (e.target.classList.contains("tile")) setColor(e.target, erasing ? '' : picker.value);
});

// Eraser: on/off button; erased tiles show the background color
const eraser = document.getElementById('eraser');
let erasing = false;
function setErasing(on) {
  erasing = on;
  eraser.setAttribute('aria-pressed', on);
}
eraser.addEventListener('click', () => setErasing(!erasing));

// Recently used paint colors: newest first, no duplicates
const recent = document.querySelector('.recent');
const recentList = document.getElementById('recent-list');
const used = [];
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `RGB ${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
}
function useColor(hex) {
  picker.value = hex;
  setErasing(false);
  if (used.includes(hex)) used.splice(used.indexOf(hex), 1);
  used.unshift(hex);
  recentList.innerHTML = used.map((c) =>
    `<button type='button' data-color='${c}'><span class='swatch' style='background: ${c}'></span>${rgb(c)}</button>`).join('');
}
picker.addEventListener('change', () => useColor(picker.value));
recentList.addEventListener('click', (e) => {
  const item = e.target.closest('button');
  if (!item) return;
  useColor(item.dataset.color);
  recent.open = false;
});
useColor(picker.value);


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
  document.getElementById('eraser-swatch').style.background = bgInput.value;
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
// Preview: the pattern tiled 2 across x 1 down; zooming out shows more repeats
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
  const cell = box.clientWidth / (2 * cols); // fit 2 copies across; scroll if taller than the box
  canvas.width = 2 * cols * cell;
  canvas.height = rows * cell;
  const pattern = ctx.createPattern(one, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(cell / S / zoom.value));
  ctx.imageSmoothingEnabled = stitch.value !== 'square';
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  zoomLevel.textContent = `${2 * zoom.value} × ${zoom.value} repeats`;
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

// Save the pattern, then download the preview as an SVG (shapes, not pixels: sharp at any size)
document.getElementById('save-svg').addEventListener('click', async () => {
  const url = await savePattern();
  if (!url) return;
  // One copy of the pattern, 1 unit per tile: a colored square, plus the stitch ovals if any
  const tiles = getTiles().map((t, i) => {
    const x = i % cols, y = Math.floor(i / cols), color = t.dataset.color || bgInput.value;
    if (stitch.value === 'square') return `<rect x='${x}' y='${y}' width='1' height='1' fill='${color}'/>`;
    return `<rect x='${x}' y='${y}' width='1' height='1' fill='${color}'/>` +
      `<rect x='${x}' y='${y}' width='1' height='1' fill-opacity='0.3'/>` +
      STITCHES[stitch.value].map(([ox, oy, rx, ry, tilt]) =>
        `<ellipse cx='${x + ox}' cy='${y + oy}' rx='${rx}' ry='${ry}' fill='${color}' stroke='black' stroke-opacity='0.35' stroke-width='0.05'` +
        ` transform='rotate(${tilt * 180 / Math.PI} ${x + ox} ${y + oy})'/>`).join('');
  }).join('');
  // Repeat that copy across the same area the preview shows
  const w = 2 * cols * zoom.value, h = rows * zoom.value;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${canvas.width}' height='${canvas.height}'>` +
    `<defs><style>rect { shape-rendering: crispEdges; }</style><pattern id='copy' width='${cols}' height='${rows}' patternUnits='userSpaceOnUse'>${tiles}</pattern></defs>` +
    `<rect width='${w}' height='${h}' fill='url(#copy)'/></svg>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  a.download = `${url.split('/').pop()}.svg`;
  a.click();
});