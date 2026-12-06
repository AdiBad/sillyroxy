# 🧶 Silly-Roxy, a tiny pattern making application!

Welcome to **Silly-Roxy**! 
It is a cozy little place for designing colorwork patterns, one tile at a time. Use it to plan knitting charts, cross-stitch motifs, bead work, or just to doodle with color. It's free, there's nothing to install, and you don't need an account. ✨

---

## 🎨 Painting your pattern

1. **Pick a Paint color** with the first color swatch.
2. **Click any tile** on the grid to color it in. Click again with a new color to change it.
3. **Recent** remembers the paint colors you've picked, newest first, each with a little color patch and its RGB value. Click one to paint with it again. No duplicates, ever: picking a color twice just moves it back to the top. 
4. **Pick a Background color** for every tile you haven't painted yet. Change it whenever you like: painted tiles stay put, and only the empty ones follow along.
5. The little **numbers around the edges** help you count rows and columns, just like a real chart.

> 💡 Oops? Switch on the **Eraser** (its little square always shows your background color) and click any tile to turn it back to background. Click the Eraser again, or pick a paint color, to go back to painting. Starting over? **Clear** wipes every tile at once.

## 📐 Changing the shape

- **Rows** and **Columns** set the size of your grid, anywhere from 1 to 100. Type a number and press Enter. Your painted tiles stay where they are, so you can grow or trim your design without losing it.
- **Rotate ↻** turns the whole pattern a quarter turn clockwise. Four turns bring it right back home. 🔄

## 👀 The preview

The panel on the right shows your pattern **repeating**, the way it would look across a scarf, a sweater or a sampler.

- It starts with **2 copies side by side**.
- Slide **Zoom out** to see lots of repeats at once (up to 20 × 10!). Tiny details become a big, beautiful fabric.
- **Reset** brings you back to 2 copies.
- Try a **Stitch** style to see your design as:
  - ⬛ **Square**: plain color blocks
  - 🧶 **Knit V**: cozy little V stitches
  - 🔼 **Arrow ^**: the V, flipped upside down
  - 〰️ **Purl bump**: soft round bumps
  - ✖️ **Cross-stitch X**: tiny Xs
  - 🔵 **Bead**: round, shiny beads

## 🔗 Saving and sharing

- **Save & share** keeps your pattern safe and gives you a link, like  
  `…/p/20261206/aB3xK9_q_20261206_143005`  
  The date and time are right there in the link, so it's easy to find again later. Copy it and send it to a friend!
- **Save SVG** saves your pattern *and* downloads a picture of the preview, with the same name as the link. SVG pictures stay crisp and sharp at any size, so they're perfect for printing, from tiny tags to big posters. 🖨️
- Anyone who opens your link sees your pattern and can play with it. If they save their own changes, they get a **brand-new link**, so your original is always safe.

> 🔒 Links are hidden (nobody can browse or guess them), but anyone *with* the link can look. Keep personal info out of your patterns.

---

## 🛠️ Running Silly-Roxy yourself

Silly-Roxy is a small [Flask](https://flask.palletsprojects.com/) app.

```
python -m venv .venv
.venv\Scripts\activate        (Windows)
source .venv/bin/activate     (Mac/Linux)
pip install -r requirements.txt
flask --app pattern_frame run --debug
```

Then open http://127.0.0.1:5000. Saved patterns live in the `patterns/` folder, sorted into one folder per day. To change the text in the About box, edit `about.txt`.

Happy making! 🌷