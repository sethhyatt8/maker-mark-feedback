# Maker's Mark Feedback

A static site for previewing maker's marks and three-colour Bambu Lab PLA Basic filament schemes on six 3D-printed designs — a parametric field case, a desk-edge cable clip, a sliding-lid box, Gridfinity bins, a battery and bit caddy, and a stackable crate — and collecting feedback on the pairings.

No build step is needed. Serve the folder with any static file server (opening `index.html` directly from disk won't work, because the page loads JSON, SVG and STL files):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in a browser. All paths are relative, so the site also works when hosted under a subpath, for example on GitHub Pages at `/maker-mark-feedback/`.

Without URL parameters, the page opens with the Gluon mark and the Gluon colour scheme.

You can pre-select a pairing with URL query parameters, which is handy when sharing a specific combination:

```text
?mark=scorpion&scheme=field-workshop
```

## Adding a new maker's mark

1. Add the SVG file to `assets/marks/`. A single `<path>` with `fill-rule="evenodd"` and a `viewBox` works best, so holes and separate islands extrude cleanly in 3D.
2. Add one entry to `marks.json`:

```json
{ "id": "my-mark", "name": "My Mark", "file": "./assets/marks/my-mark.svg" }
```

The picker, the feedback form and all 3D previews update automatically — no code changes needed.

## Adding a new colour scheme

Append one object to the `schemes` array in `colors.json`:

```json
{
  "id": "my-scheme",
  "name": "My Scheme",
  "vibe": "One-line description of the look",
  "main":      { "role": "Base / Clip body",        "filament": "Bambu Lab PLA Basic — Dark Gray", "color_name": "Dark Gray", "hex": "#545454" },
  "secondary": { "role": "Lid / Secondary trim",    "filament": "Bambu Lab PLA Basic — Black",     "color_name": "Black",     "hex": "#000000" },
  "accent":    { "role": "Latches & Maker's Mark",  "filament": "Bambu Lab PLA Basic — Orange",    "color_name": "Orange",    "hex": "#FF6A13" }
}
```

`main` colours the case base and the cable clip body, `secondary` colours the case lid, and `accent` colours the latches and the maker's mark on all designs.
