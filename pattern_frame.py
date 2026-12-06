import json
import re
import secrets
from datetime import datetime
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request, url_for

app = Flask(__name__)

ROWS, COLS = 53, 24
MAX_SIZE = 100
WHITE = '#ffffff'
PATTERNS = Path(__file__).parent / 'patterns'
PATTERNS.mkdir(exist_ok=True)
BACKGROUND = '#ffffff'
COLOR = re.compile(r'#[0-9a-fA-F]{6}')
ABOUT = Path(__file__).parent / 'about.txt'

@app.context_processor
def about_text():
    # Paragraphs of about.txt (split on blank lines), available to every page
    paragraphs = ABOUT.read_text(encoding='utf-8').split('\n')
    return {'about': [p for p in paragraphs]}

@app.route('/')
def index():
        return render_template(
        'index.html', rows=ROWS, cols=COLS, background=BACKGROUND,
        tiles=[''] * (ROWS * COLS), max_size=MAX_SIZE)

@app.route('/save', methods=['POST'])
def save():
    data = request.get_json(silent=True)
    background = data.get('background')
    if not isinstance(data, dict):
        abort(400)
    rows, cols, tiles = data.get('rows'), data.get('cols'), data.get('tiles')
    valid = (
        isinstance(background, str)
        and COLOR.fullmatch(background)
        and isinstance(rows, int)
        and isinstance(cols, int)
        and 1 <= rows <= MAX_SIZE
        and 1 <= cols <= MAX_SIZE
        and isinstance(tiles, list)
        and len(tiles) == rows * cols
        and all(c == '' or (isinstance(c, str) and COLOR.fullmatch(c)) for c in tiles)
    )
    if not valid:
        abort(400)
    pattern_id = secrets.token_urlsafe(6)
    pattern = {'rows': rows, 'cols': cols, 'background': background, 'tiles': tiles}
    # date stamp folder
    now = datetime.now()
    day = f'{now:%Y%m%d}'
    name = f'{pattern_id}_{now:%Y%m%d_%H%M%S}'
    folder = PATTERNS / day
    folder.mkdir(exist_ok=True)
    (folder / f'{name}.json').write_text(json.dumps(pattern))
    return jsonify(url=url_for('view', day=day, name=name, _external=True))

@app.route('/p/<day>/<name>')
def view(day, name):
    if not re.fullmatch(r'\d{8}', day) or not re.fullmatch(r'[\w-]+', name):
        abort(404)
    path = PATTERNS / day / f'{name}.json'
    if not path.exists():
        abort(404)
    pattern = json.loads(path.read_text())
    return render_template('index.html', **pattern, max_size=MAX_SIZE)