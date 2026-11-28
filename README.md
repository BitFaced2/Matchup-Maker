# Matchup Maker

Sports graphics for Total Media Sports. One matchup template produces a finished thumbnail image and an editable vMix GT title.

![Hardwood basketball template example](design/hardwood-example.png)

## Current milestone

The first basketball template, **Hardwood**, includes an original neutral arena/court backplate, independently generated team-color panels, replaceable logos, fitted school names, and editable game details. A browser-based local preview lets staff try the design before the weekly schedule interface is built.

Run `python -m pip install -r requirements.txt`, then `python launch.py`. The local preview opens in your browser. Python 3.10 or newer is required. The Windows desktop shortcut uses `pythonw.exe` to open it without a console window. Run `powershell -ExecutionPolicy Bypass -File tools/create-shortcut.ps1` to create it on another Windows workstation.

Select teams or a sample matchup, change names/colors/logos/details, then export PNG, JPG, or vMix title. Turn on **Backplate only** to export the neutral background. Safe-area guides never appear in exports. Sample dates and times are placeholders, not verified fixtures.

## vMix output

The GT export uses native editable text blocks and separately named logo bitmaps, with a unique resource identity for each export. Team-color artwork is generated separately from the backplate; change colors in Matchup Maker and export again. Long text is fitted when exported. Replacing it with much longer text inside vMix may require a font-size adjustment.

PNG/JPG and GT output share one scene definition. Browser and GT text rasterization can differ. **GT rendering and editability must be checked in the installed vMix before broadcast; XML/archive validation alone does not establish visual parity.**

In vMix, use Add Input → Title → Browse to open the `.gtzip`. Check both logos, school names, competition, date, time, and venue. Confirm text/logo edits through Title Editor and compare with the PNG. See [vMix GT title documentation](https://www.vmix.com/help30/GTTitleDesigner.html).

## Project structure

- `web/template.js`: shared layout and original canvas backplate geometry.
- `web/app.js`: template preview and exports.
- `web/assets/`: TMS branding and available school logos.
- `web/catalog.js`: school catalog and review presets.
- `gt_export.py`: editable GT archive construction.
- `docs/`: product scope, data model, and implementation milestones.
- `design/`: exported neutral backplate and reference material.
- `exports/`: local review images and titles, excluded from Git.

The existing Matchup Generator and its data remain unchanged. This is a new project, not a migration or replacement installation yet.

## Asset ownership

School and TMS logos are included at TMS's request for its production workflow. Trademarks and supplied artwork remain the property of their respective owners; this repository does not grant a separate license to those marks. The catalog identifies missing local logos. No blanket open-source license is assigned yet.

## Development

`python -m unittest discover -s tests` runs GT export checks. Browser review is exercised with Playwright against the local server. Planned work and remaining acceptance checks are tracked in `docs/build-plan.md`.
