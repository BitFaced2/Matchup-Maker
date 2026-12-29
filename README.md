# Matchup Maker

Sports graphics for Total Media Sports. Choose a matchup template and produce a finished thumbnail image, an editable vMix GT title, or a layered Photoshop document from the same game details.

![Basketball template comparison](design/template-comparison.png)

## Windows app

Run the **Matchup Maker Setup** installer, then open **Matchup Maker** from the desktop or Start menu. It runs in its own window, with no browser tab or console. Python, Node.js, the eleven templates, TMS branding, and all available school logos are bundled. Windows 10/11 x64 and the Microsoft Edge WebView2 Runtime are required; the installer checks for the runtime before proceeding. No sign-in or network connection is needed once installed.

The portable ZIP is an alternative: extract the entire folder and run `Matchup Maker.exe`. Keep `_internal` beside the executable. The installer uses `%LOCALAPPDATA%\Programs\Matchup Maker` and does not need administrator access. The unsigned development build is not a Microsoft-signed Store app.

Exports use Windows Save As dialogs. Save matchups to a batch to keep game details between sessions. The selected template, batches and team library live under `%LOCALAPPDATA%\Matchup Maker`. Closing the window stops its local server. Opening a second copy brings the existing window forward.

### Updates

For versions through 0.2.7 and preview builds without an updater, save your work, close the app and run the [latest Windows installer](https://github.com/BitFaced2/Matchup-Maker/releases/latest) once. Use the regular Matchup Maker shortcut afterward.

Starting with 0.3.0, save your work and click **Check for updates** in the desktop header. Choose **Download update**, then **Install and close** and follow Setup. Checks are manual and require internet access. The app verifies the installer size and SHA-256 against GitHub before launching Setup. Setup updates the installed copy. Separate portable and preview copies remain unchanged.

For maintainers, keep the version in `desktop.py`, `packaging/version.txt` and `packaging/installer.iss` in sync. Publish a stable GitHub release tagged `vX.Y.Z` with the asset `Matchup-Maker-Setup-X.Y.Z.exe` and mark it latest.

## Templates

Eleven templates include original backplates, independently generated team-color artwork, replaceable logos, fitted school names, and editable game details. The desktop app and browser development preview share the same scene and export code. Choose **Sport** above the template selector for basketball, football, baseball, volleyball, soccer or wrestling. Competition options and start time labels follow the selected sport. Classic, Courtline, Hardwood and Audio Only also adapt the playing surface. Hardwood keeps its date-only basketball footer and includes the time for other sports. Saved matchups remember their sport, so a batch can mix sports. Older entries open as basketball.

Use **+ Add team to library** to enter a unique name, accent color and PNG, JPEG or WebP logo. Select the new team from either school list. Logos are stored as PNGs up to 1024 pixels on the longest edge. Desktop teams live under `%LOCALAPPDATA%/Matchup Maker/teams`. Browser preview teams stay in the current browser's IndexedDB. Saved games keep their embedded artwork.

| Template | Design |
| --- | --- |
| Classic | The original two-panel layout, formerly called Hardwood. |
| Baseline | Light editorial layout with stacked teams and large left-aligned names. |
| Fastbreak | Bold diagonal split, large logos, and a light information strip. |
| Hardwood | Lit maple court with glossy reflections, condensed sports typography, prominent pink GIRLS / blue BOYS badges, and logos centered on the free-throw circles. The centered footer shows the date and location, plus start time for sports other than basketball. |
| Audio Only | Uses the same playing surface and team layout as Hardwood for each sport. A headphones badge sits between the date and start time. The venue stays saved and reappears when you switch templates. |
| Pulse | Bold broadcast panels, oversized typography, and crisp monochrome framing. |
| Alloy | Metallic bevels, angular team plates, and a recessed central seam. |
| Orbit | Illuminated team rings, a perspective grid, and a futuristic arena halo. |
| Rivalry | Torn-paper collage, printed team colors, and bold poster typography. |
| Courtline | Pale architectural court drawing, measured corner brackets, and clean white panels. |
| Spotlight | Dramatic stage lighting, shield-shaped logo panels, and restrained metallic accents. |

Choose a template from the dropdown in the left panel. A small preview underneath shows your current matchup in the selected design. Switching templates keeps the entered game details and logos. The selected template is remembered between sessions; game details are not yet persisted. Export filenames include the template name.

For the browser development preview, run `python -m pip install -r requirements.txt`, then `python launch.py`. Python 3.10 or newer is required only for development. `tools/create-shortcut.ps1` points the desktop shortcut to the installed app, or to the packaged build if the app is not installed.

Select each school, change names/colors/logos/details, then export PNG, JPG, GTZIP, or PSD. Logo contrast backdrops are off by default so transparent school logos sit directly on the template. Turn on **Show logo backdrops** when extra contrast is needed; this never edits the source logo or removes white details inside it. An uploaded image with a baked-in background still needs a transparent source file. Turn on **Backplate only** to export the neutral background. Safe-area guides and the preview border never appear in exports. Sample dates and times are placeholders, not verified fixtures.

## Photoshop output

**Export PSD** creates a 1920 × 1080 RGB document with separate named background, team artwork, TMS logo, school logos, and editable text layers. Text uses Impact for Hardwood headlines, with Arial Bold or Arial Black elsewhere and preserves the fitted size and alignment from the selected template. Artwork and logos are pixel layers, not vector shapes or smart objects. Team-color artwork remains one combined layer; change team colors in Matchup Maker and export again for the most predictable result. Empty optional text is omitted. **Backplate only** exports a single-layer PSD.

The file includes a composite matching the image export and cached pixels for each text layer. Photoshop may offer to update text layers when opening a generated PSD. Native text rendering can differ slightly from the browser, and replacement text may need resizing to fit. PSD export runs locally in the browser using the bundled [ag-psd library](https://github.com/Agamnentzar/ag-psd); Photoshop and Node.js are not required to create an export.

## vMix output

The GT export uses native editable text blocks and separately named logo bitmaps, with a unique resource identity for each export. Team-color artwork is generated separately from the backplate; change colors in Matchup Maker and export again. Long text is fitted when exported. Replacing it with much longer text inside vMix may require a font-size adjustment.

PNG/JPG and GT output share one scene definition. Browser and GT text rasterization can differ. **GT rendering and editability must be checked in the installed vMix before broadcast; XML/archive validation alone does not establish visual parity.**

In vMix, use Add Input → Title → Browse to open the `.gtzip`. Check both logos, school names, competition, date, time, and venue. Confirm text/logo edits through Title Editor and compare with the PNG. See [vMix GT title documentation](https://www.vmix.com/help30/GTTitleDesigner.html).

## Project structure

- `web/template.js`: shared layout and original canvas backplate geometry.
- `web/app.js`: template preview and exports.
- `web/psd-export.js`: Photoshop layer and editable type construction.
- `web/vendor/`: pinned PSD browser library and dependency licenses.
- `web/assets/`: TMS branding and available school logos.
- `web/catalog.js`: school catalog and branding asset reference.
- `gt_export.py`: editable GT archive construction.
- `desktop.py`: native Windows window, application lifecycle, and template preferences.
- `MatchupMaker.spec` and `packaging/`: Windows executable and per-user installer configuration.
- `docs/`: product scope, data model, and implementation milestones.
- `design/`: exported neutral backplate and reference material.
- `exports/`: local review images and titles, excluded from Git.

The existing Matchup Generator and its data remain unchanged. This is a separate application, not a migration of that software.

## Asset ownership

School and TMS logos are included at TMS's request for its production workflow. Trademarks and supplied artwork remain the property of their respective owners; this repository does not grant a separate license to those marks. All 80 catalog schools currently have a logo. [Logo sources](docs/logo-sources.json) records web-sourced additions and corrections, exact asset URLs, school verification, and practical accent colors. Wellington currently uses its official W school seal: a transparent copy of the new 2026 Jaguar head remains a future asset upgrade. No blanket open-source license is assigned yet.

## Development

`python -m unittest discover -s tests` runs GT export checks. With the local server running and development dependencies installed, `python tools/review_templates.py` exercises all eleven templates in PNG/JPG/GTZIP, checks text and logo placement, and builds the comparison sheet. `tools/review_template.py` covers the original layout and school controls. Planned work and remaining acceptance checks are tracked in `docs/build-plan.md`.

`python tools/review_psd.py` validates PSD downloads for all templates, independent merged-image decoding, native type data, layer order, guides, backplates, long names, and missing logos. With Photoshop installed, run `tools/review_photoshop.jsx` via `DoJavaScriptFile` to open those files, regenerate their text, verify layer order, and write comparison PNGs under `exports/psd`. It closes only its own test documents and restores Photoshop's dialog/unit settings. Then run `python tools/review_psd.py --compare-photoshop` to compare the regenerated images.

The browser bundle is committed for offline workstation use. To reproduce it, run `npm ci --ignore-scripts` and `npm run vendor:psd`. Versions are pinned in `package-lock.json`; bundled dependency licenses are preserved in `web/vendor/`.

Build the Windows app with `powershell -ExecutionPolicy Bypass -File tools/build-desktop.ps1`. The script creates an isolated `.venv-desktop`, installs `requirements-desktop-lock.txt`, collects dependency notices, and packages the app with PyInstaller. Pass `-InnoCompiler "path\to\ISCC.exe"` to also compile `packaging/installer.iss`. Output is under `dist/`; it is excluded from Git. The installer was built with Inno Setup 6.7.3. Native window hosting uses [pywebview](https://pywebview.flowrl.com/), [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/), and [PyInstaller](https://pyinstaller.org/). Installer tooling is [Inno Setup](https://jrsoftware.org/).

For packaged-window testing, set `MATCHUP_MAKER_DEBUG_PORT` before launching the executable and connect Playwright over CDP. Reset `Browser.setDownloadBehavior` to `default` before testing native Save As dialogs; Playwright otherwise intercepts those downloads. Do not enable the debugging port for ordinary use. Native testing covered all ten template previews, all four export formats, save cancellation, single-instance behavior, and server shutdown.

Jackson uses a derived red logo on Baseline and Courtline and its supplied white logo on other templates. This automatic alternate applies only to the Jackson library logo; uploaded logos remain unchanged. The recoloring source and method are recorded in `docs/logo-sources.json`.

Hardwood supports per-school optical logo framing through catalog logo_placement metadata. Montgomery County centers its M while letting its feather extend beyond the ring. Placement follows the library logo when teams are swapped; uploaded logos use normal framing. PNG, JPG, GTZIP and PSD retain the complete artwork bounds.

## Fine-tuning the layout

Turn on **Adjust layout** beneath the preview. Click and drag any text, the TMS logo, or a team logo. Only the selected element shows its dashed movement area and gold outline. Faint horizontal and vertical guides mark the center of its panel or logo anchor and brighten near alignment. Click empty space to clear the selection and all adjustment guides; click an element to select it again. These guides do not snap movement or appear in exports. Text remains inside its panel, and each logo has a separate area between surrounding panels. The court, rings, panels and decorative artwork stay fixed.

Use the element dropdown in the left settings panel to select small items. Horizontal and vertical offsets are measured in the original 1920 x 1080 canvas pixels. Hold Shift while dragging to lock movement to the first dominant horizontal or vertical direction from the drag start. Release Shift to resume free movement. With the preview focused, arrow keys nudge one pixel and Shift + arrow nudges ten. Reset selected element restores that item; Reset layout to default beneath the preview clears all position adjustments for that template, keeping the selected teams and game details. Ctrl+Z or the Undo button reverses layout moves and resets. A complete drag is one undo step; history is kept per template for the current session (up to 100 changes). Text fields retain their normal text-editing undo. Escape exits adjustment mode.

Text and TMS adjustments are saved per template. School-logo adjustments are saved per school and template and follow the school when teams swap sides. Switching schools does not transfer one school's correction to another. Both instances share a correction if the same school is selected on both sides. Original library optical framing (such as Montgomery County) is the reset position. Uploads have separate adjustment identities; uploaded files themselves are not saved across sessions.

The desktop app stores offsets in its local application-data layouts.json, independently of its local server port. Browser development uses localStorage. Text changes automatically clamp existing offsets to the new text bounds. All four export formats use the adjusted layers; editor outlines never export. Backplate-only mode disables the layout overlay.

Run `python tools/review_layout.py` against the development server to check scaled mouse dragging, keyboard nudges, all eleven templates' boundaries, reload persistence, swaps, resets and adjusted PNG/JPG/GTZIP/PSD outputs.


## Saved batches

Choose **Sport** first, then **Template**. The Saved Matchups panel is below the template preview. Give the batch a name, set up a game, and click Save matchup beneath the preview. The game stays open. Choose New matchup for the next one. New matchup retains the template and competition but clears teams, date/time, venue and current-template layout offsets. Click a queue thumbnail to reopen a game, then Save matchup to update that saved game. Duplicate adds an independent copy to the queue. Remove removes that saved entry. Unsaved editor changes prompt before opening another game or batch.

Click **Delete batch** and choose a saved batch in the dialog. The list marks the current batch and shows matchup counts and last saved times. Check the name and count before confirming permanent deletion. Deleting another batch leaves your open matchup and unsaved edits intact. Deleting the last batch opens a new, unsaved batch. Exported files and your team library stay intact.

Each saved matchup embeds both logos, the TMS image, Jackson's alternate if applicable, optical framing metadata, colors, text, template choice and layout offsets. Later edits do not change saved snapshots until Save matchup is clicked for that game. Named batches save automatically when saving/updating a matchup, renaming, duplicating or removing. Saved batches reopen through the Batch dropdown and survive app restarts. Desktop saves reuse unchanged games by ID and atomically replace the self-contained JSON file under `%LOCALAPPDATA%/Matchup Maker/batches`; browser development uses IndexedDB. A batch holds up to 200 games. Templates/fonts come from the installed app; future template design updates apply when saved games are rendered again.

Export all exports saved snapshots, excluding unsaved editor changes and all adjustment/safe-area guides. Select any combination of PNG, JPG, GTZIP and PSD and choose a folder. Each export creates a folder named for the batch, with separate PNG, JPG, GTZIP and PSD subfolders for the selected formats. Repeat exports add (2), (3), and so on without overwriting existing files. Names follow saved batch order: `01 - Girls - Huntington vs Jackson.png`. The same base filename is used in every format folder; numbering grows to three digits for batches of 100 or more. The current editor is not changed. Cancel stops after the current file; completed files remain available. Errors identify which files failed and other files continue exporting. In desktop mode, a single native folder picker replaces individual Save As dialogs. Browser mode requires a browser with the File System Access directory picker (such as desktop Chrome).

`python tools/review_batches.py` checks independent layout snapshots, save/update/duplicate/remove, named batches, reload persistence, four-format export and preservation of the open editor. `python -m unittest discover -s tests` also covers atomic batch storage and export-folder restrictions.

### Applying a design to a batch

**Apply to batch**, beside **Save matchup**, copies selected design settings from the open preview to every saved game in the active batch. Template and styling (template plus logo backdrops) and text positions are selected by default. Logo positions are optional and copy the TMS logo offset and the left/right team offsets using each target game?s own artwork. Positions are bounded to the target template; team-specific optical framing still applies. Changing templates preserves unselected position offsets where those elements exist.

Each game keeps its team names, colors, logos, competition, date, time and venue. Unsaved changes to those fields are not copied or saved by this action; use **Save matchup** for those edits. All thumbnails are prepared before the batch is saved. **Undo batch changes** restores the prior design and thumbnails, survives reopening, and is available until the next saved batch edit (save, rename, duplicate or remove). Applying again replaces the undo point. Exports use the updated saved snapshots.
