# Data and outputs

## Planned model

School: stable ID, display name, aliases, shared logo, primary/secondary colors, city. Team: stable ID, school ID, sport, category, level, optional display-name/logo overrides. Season entry: team ID, season, optional record. Venue: stable ID, name, location. Game: stable ID, date/time/timezone, two team IDs, venue, neutral-site flag, event label, optional sponsor, production status.

Records belong to a team and season, never to a school globally. School aliases must resolve explicitly when ambiguous. Away/home roles are independent of a neutral venue. Graphics must not infer a girls mascot from a boys mascot or default basketball games to a football stadium.

## Template contract

Classic, Baseline, Fastbreak, Hardwood, Pulse, Alloy, Orbit, Rivalry, Courtline, and Spotlight use a 1920 × 1080 canvas and a 64-pixel horizontal / 54-pixel vertical safe margin. `MatchupTemplate.templates` registers the designs; `MatchupTemplate.scene(state, templateId)` returns their named image and text layers. Preview, PNG/JPG, and GT packaging consume this same scene.

Backplates contain neutral artwork only. Team panels and accents are generated from selected colors. Logos preserve aspect ratio within the replacement area defined by their template: 276 × 276 in Classic, 220 × 220 in Baseline, 320 × 320 in Fastbreak, 304 × 304 in Hardwood, 340 × 340 in Pulse, and 300 × 300 in Alloy, Orbit, Rivalry, Courtline, and Spotlight. Image layers supply their crop/replacement rectangle as `box: [left, top, right, bottom]`; GT packaging validates it and uses those same coordinates. Text layers carry explicit bounds, fitted font size, color, alignment, and content. Arial is used to avoid shipping/installing fonts for the proof.

PNG/JPG are flattened opaque images. GT titles contain native TextBlocks plus independent image resources. Color panels are bitmap layers in the first proof; app-side color changes regenerate them. Native vMix color controls and title animation are not implemented.

PSD export uses the same scene with named pixel layers for the background, combined team artwork, and individual logos, plus native editable point-text layers. Text positions convert the browser's top baseline to Photoshop's alphabetic baseline; 900-weight Arial maps to Arial Black and 700-weight Arial to Arial Bold. The document uses RGB, 8 bits per channel, 1920 × 1080 pixels, and 72 PPI so pixel and point text sizes agree. Cached text pixels and the merged image retain the preview appearance; native Photoshop type may rasterize slightly differently. Empty text is omitted. Backplate-only PSDs contain one background layer. The preview border and safe-area guides are excluded.

## Naming and portability

Proof exports include template ID, date label, competition, and both schools. Production exports will add stable game IDs and level to avoid collisions, and prompt before replacing an existing file. Bundled assets use relative paths. Machine settings, credentials, caches, and local exports stay out of version control.

The public repository includes the supplied TMS/school logo library with explicit user authorization. Missing logos remain marked as missing; initials are a preview fallback, not an invented school logo.
