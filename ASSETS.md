# Asset registry

Everything the game loads is listed here. The desktop feed, its illustrations and all text are original (`src/assets.ts`, `src/art.ts`).

## Made in code

Eyeballs, the anatomical hearts, vessels, flesh walls, reveal cracks, grime, printed labels, the street buildings, the phone, crumpled paper and clothes, and the character's face and stain variants (painted over the JashiPSX texture). See `src/world/things.ts`, `textures.ts` and `acts/`. Interface tones, footsteps, thuds and phone rings are synthesised in `src/audio/index.ts`. The eyeball and heart models named in `ASSET_MANIFEST.txt` need a Sketchfab sign-in and are not used.

## Third-party files in `public/assets/`

| Used for | Author and pack | Terms given by the author |
| --- | --- | --- |
| Wall, floor and surface textures | Black Star (390mazin), Free PSX Horror Textures | Free, commercial use allowed. Do not redistribute as a pack. |
| Textures, props, sound | LESED, Free Horror Jam Kit | Free in games. Do not share the files themselves. No AI training. |
| Street and late-night props | NehibikiLabo, Free PSX Late-Night Japan Horror Starter | Free, no attribution needed. No standalone resale. |
| Room furniture | Ghinem, PSX Free Pack: 90s TV room | Free download. |
| Props | Nickben12, PSX Horror Starter Pack | Free in games. No standalone redistribution. |
| Character | JashiPSX, Simple Character PSX | Free in games. Do not redistribute the files. Credit appreciated. |
| Music and effects | Pablo Alegría, Psx Horror Music & SFX | Credit requested. |

All of these come from itch.io.

**These files are not in the repository.** Several of these authors do not allow their raw files to be shared, so `public/assets/` is gitignored. Copy the folder into `public/assets/` before `npm run dev` or `npm run build`. Without it the game still runs, with plain surfaces, missing props and only synthesised sound. A deployment built from GitHub does not have the folder either: build locally and deploy the result.

## Freesound (MP3 previews)

| Sound | Author | Licence |
| --- | --- | --- |
| [386530](https://freesound.org/s/386530/) | GlennM | CC BY 3.0 |
| [777085](https://freesound.org/s/777085/) | RadskullC | CC BY 4.0 |
| [853703](https://freesound.org/s/853703/) | AleXZavesa | CC BY 4.0 |
| [273625](https://freesound.org/s/273625/) | sauron974 | CC0 |
| [338857](https://freesound.org/s/338857/) | martian | CC0 |
| [595050](https://freesound.org/s/595050/) | insaind | CC0 |
| [595482](https://freesound.org/s/595482/) | SavReese | CC0 |
| [718345](https://freesound.org/s/718345/) | rydra_wong | CC0 |
| [845391](https://freesound.org/s/845391/) | bassimat | CC0 |
| [881762](https://freesound.org/s/881762/) | Qvantor | CC0 |

Sounds are trimmed, pitched and mixed at run time. Credits also appear in the ending.

The title font (Gravewire) comes with the LESED kit.
