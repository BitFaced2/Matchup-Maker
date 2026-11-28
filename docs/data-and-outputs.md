# Data and outputs

## Planned model

School: stable ID, display name, aliases, shared logo, primary/secondary colors, city. Team: stable ID, school ID, sport, category, level, optional display-name/logo overrides. Season entry: team ID, season, optional record. Venue: stable ID, name, location. Game: stable ID, date/time/timezone, two team IDs, venue, neutral-site flag, event label, optional sponsor, production status.

Records belong to a team and season, never to a school globally. School aliases must resolve explicitly when ambiguous. Away/home roles are independent of a neutral venue. Graphics must not infer a girls mascot from a boys mascot or default basketball games to a football stadium.

## Template contract

Hardwood uses a 1920 × 1080 canvas and a 64-pixel horizontal / 54-pixel vertical safe margin. `MatchupTemplate.scene` returns named image and text layers. Preview, PNG/JPG, and GT packaging consume this same scene.

Backplate is the neutral arena/court image. Team panels are generated from selected colors. Logos preserve aspect ratio within a 276 × 276 replacement area. Text layers carry explicit bounds, fitted font size, color, alignment, and content. Arial is used to avoid shipping/installing fonts for the proof.

PNG/JPG are flattened opaque images. GT titles contain native TextBlocks plus independent image resources. Color panels are bitmap layers in the first proof; app-side color changes regenerate them. Native vMix color controls and title animation are not implemented.

## Naming and portability

Proof exports include date label, competition, and both schools. Production exports will add stable game IDs and level to avoid collisions, and prompt before replacing an existing file. Bundled assets use relative paths. Machine settings, credentials, caches, and local exports stay out of version control.

The public repository includes the supplied TMS/school logo library with explicit user authorization. Missing logos remain marked as missing; initials are a preview fallback, not an invented school logo.
