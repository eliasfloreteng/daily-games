# Daily Games

A 3D isometric portal for your favorite daily web games. Navigate between floating islands, each themed around a category, and click interactive cubes to launch a game.

Built with React, Three.js, and Vite.

## Games

Games marked 🧪 are experimental and hidden until you turn on **Experimental games** in the app (see [Experimental games](#experimental-games)).

### Music

| Game | Link |
|------|------|
| Spotle | https://spotle.io/ |
| Harmonies | https://harmonies.io/ |
| Crosstune | https://crosstune.io/ |
| Songless | https://lessgames.com/songless |
| Bandle | https://bandle.app/daily |
| Relatle | https://relatle.io/ |
| Popidle | https://popidle.the-sound.co.uk |
| Music Timeliner 🧪 | https://musictimeliner.com |

### Geography

| Game | Link |
|------|------|
| TimeGuessr | https://timeguessr.com/ |
| GeoGuessr | https://www.geoguessr.com/ |
| Globle | https://globle-game.com/ |
| Flagle | https://www.flagle.io/ |
| Worldle | https://worldle.teuteuf.fr/ |
| Flagle Daily | https://flagle-game.com/daily |
| travle 🧪 | https://travle.earth |

### Movies

| Game | Link |
|------|------|
| Spotle Movie | https://spotle.movie/ |
| Framed | https://framed.wtf/ |
| Flickle | https://flickle.app/ |
| Cinematrix 🧪 | https://www.vulture.com/article/daily-movie-grid-trivia-game-cinematrix.html |

### Answers

| Game | Link |
|------|------|
| Krillion | https://krillion.io/ |
| Noillirk | https://noillirk.com/ |
| Nubula | https://nubula.se/ |
| Thruline 🧪 | https://cyllibi.com/thruline |
| Kabloom 🧪 | https://everythingle.com/games/kabloom/#/play |

### Words

| Game | Link |
|------|------|
| Wordle | https://www.nytimes.com/games/wordle/index.html |
| Ordlig | https://ordlig.se/ |
| Connections | https://www.nytimes.com/games/connections |
| Strands 🧪 | https://www.nytimes.com/games/strands |
| Raddle 🧪 | https://raddle.quest/ |
| Redactle 🧪 | https://redactle.net |
| Ordjakten 🧪 | https://synonymer.se/spel/ordjakten |
| Bokstavskupan 🧪 | https://pusselportalen.se/bokstavskupan |
| Kopplingen 🧪 | https://pusselportalen.se/kopplingen |

### Deduction 🧪

| Game | Link |
|------|------|
| Clues by Sam 🧪 | https://cluesbysam.com/ |
| Murdle 🧪 | https://murdle.com/ |

### History 🧪

| Game | Link |
|------|------|
| Chronophoto 🧪 | https://www.chronophoto.app |
| Wikitrivia 🧪 | https://wikitrivia.tomjwatson.com/daily |

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000 to view the app. Use the arrow buttons (or click the island name to pick one, or click the ground of another island) to navigate between islands and click any cube to open its game.

## Adding Games

Games and islands live in `src/data/links.ts`. Each game needs its own cell in the island's `cubePositions`, at the same index as in `games`; a game without one is not rendered (the console warns about it).

Icons live in `src/assets/icons` and are looked up by the URL's hostname. Set `icon` to a file name without its extension when several games share a hostname.

### Experimental games

Set `experimental: true` on a game to try it out without showing it to everyone:

```ts
{ name: "Raddle", url: "https://raddle.quest/", experimental: true },
```

- Experimental games are hidden by default. The **Experimental games** switch in the app shows them, and the choice is remembered in the browser.
- An island where every game is experimental is hidden along with them.
- To promote a game, delete its `experimental` flag.
- To remove a game, delete it together with the `cubePositions` entry at the same index, so the other cubes stay where they are.

## Rendering

The **Paper mode** switch makes the world look like folded paper, without costing much. It is off by default, and the choice is remembered in the browser.

- Each island is a single mesh, shaped as if folded from one sheet, with tight creases for edges (`src/utils/terrain.ts`).
- Paper grain comes from one small texture generated at startup, and the soft shading in corners from one lookup in a blurred height map (`src/utils/paper.ts`).
- Frames are drawn on demand. Anything that animates must call `invalidate()` every frame, and set `gl.shadowMap.needsUpdate` if it moves something that casts a shadow.

## Tech Stack

- **React 19** + **TypeScript** — UI
- **Three.js** via `@react-three/fiber` and `@react-three/drei` — 3D rendering
- **Tailwind CSS** — Styling
- **Vite** — Build tool
