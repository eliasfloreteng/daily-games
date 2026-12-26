export interface GameLink {
  name: string;
  url: string;
  /** File name (without extension) in src/assets/icons. Defaults to the URL's hostname. */
  icon?: string;
  /** Only shown when the "Experimental games" setting is on. Delete to promote the game. */
  experimental?: boolean;
}

export interface GameCategory {
  name: string;
  games: GameLink[];
  gridSize: number;
  /** One distinct cell per game, in the same order as `games`. */
  cubePositions: [number, number][];
  offset?: [number, number, number];
}

export const categories: GameCategory[] = [
  {
    name: "Music",
    gridSize: 11,
    cubePositions: [
      [0, 0],
      [2, 2],
      [-2, -2],
      [2, -2],
      [-2, 2],
      [3, 0],
      [-3, 0],
      [0, 3],
    ],
    games: [
      { name: "Spotle", url: "https://spotle.io/" },
      { name: "Harmonies", url: "https://harmonies.io/" },
      { name: "Crosstune", url: "https://crosstune.io/" },
      { name: "Songless", url: "https://lessgames.com/songless" },
      { name: "Bandle", url: "https://bandle.app/daily" },
      { name: "Relatle", url: "https://relatle.io/" },
      { name: "Popidle", url: "https://popidle.the-sound.co.uk" },
      { name: "Music Timeliner", url: "https://musictimeliner.com", experimental: true },
    ],
  },
  {
    name: "Geography",
    gridSize: 9,
    offset: [9, 0, -7],
    cubePositions: [
      [0, 0],
      [1, -1],
      [-1, 1],
      [1, 1],
      [-1, -1],
      [2, 0],
      [0, 2],
    ],
    games: [
      { name: "TimeGuessr", url: "https://timeguessr.com/" },
      { name: "GeoGuessr", url: "https://www.geoguessr.com/" },
      { name: "Globle", url: "https://globle-game.com/" },
      { name: "Flagle", url: "https://www.flagle.io/" },
      { name: "Worldle", url: "https://worldle.teuteuf.fr/" },
      { name: "Flagle Daily", url: "https://flagle-game.com/daily" },
      { name: "travle", url: "https://travle.earth", experimental: true },
    ],
  },
  {
    name: "Movies",
    gridSize: 7,
    offset: [-9, 0, -7],
    cubePositions: [
      [0, 0],
      [1, 1],
      [-1, -1],
      [1, -1],
    ],
    games: [
      { name: "Spotle Movie", url: "https://spotle.movie/" },
      { name: "Framed", url: "https://framed.wtf/" },
      { name: "Flickle", url: "https://flickle.app/" },
      { name: "Cinematrix", url: "https://www.vulture.com/article/daily-movie-grid-trivia-game-cinematrix.html", experimental: true },
    ],
  },
  {
    name: "Answers",
    gridSize: 7,
    offset: [0, 0, -13],
    cubePositions: [
      [0, 0],
      [1, -1],
      [-1, 1],
      [2, 0],
      [0, 2],
    ],
    games: [
      { name: "Krillion", url: "https://krillion.io/" },
      { name: "Noillirk", url: "https://noillirk.com/" },
      { name: "Nubula", url: "https://nubula.se/" },
      { name: "Thruline", url: "https://cyllibi.com/thruline", experimental: true },
      { name: "Kabloom", url: "https://everythingle.com/games/kabloom/#/play", experimental: true },
    ],
  },
  {
    name: "Words",
    gridSize: 9,
    offset: [0, 0, 11],
    cubePositions: [
      [0, 0],
      [1, -1],
      [-1, 1],
      [2, 0],
      [0, 2],
      [2, 2],
      [3, -1],
      [-1, 3],
      [3, 1],
    ],
    games: [
      { name: "Wordle", url: "https://www.nytimes.com/games/wordle/index.html", icon: "nyt-wordle" },
      { name: "Ordlig", url: "https://ordlig.se/" },
      { name: "Connections", url: "https://www.nytimes.com/games/connections", icon: "nyt-connections" },
      { name: "Strands", url: "https://www.nytimes.com/games/strands", icon: "nyt-strands", experimental: true },
      { name: "Raddle", url: "https://raddle.quest/", experimental: true },
      { name: "Redactle", url: "https://redactle.net", experimental: true },
      { name: "Ordjakten", url: "https://synonymer.se/spel/ordjakten", experimental: true },
      { name: "Bokstavskupan", url: "https://pusselportalen.se/bokstavskupan", experimental: true },
      { name: "Kopplingen", url: "https://pusselportalen.se/kopplingen", experimental: true },
    ],
  },
  {
    name: "Deduction",
    gridSize: 7,
    offset: [-10, 0, 5],
    cubePositions: [
      [1, -1],
      [-1, 1],
    ],
    games: [
      { name: "Clues by Sam", url: "https://cluesbysam.com/", experimental: true },
      { name: "Murdle", url: "https://murdle.com/", experimental: true },
    ],
  },
  {
    name: "History",
    gridSize: 7,
    offset: [10, 0, 5],
    cubePositions: [
      [1, -1],
      [-1, 1],
    ],
    games: [
      { name: "Chronophoto", url: "https://www.chronophoto.app", experimental: true },
      { name: "Wikitrivia", url: "https://wikitrivia.tomjwatson.com/daily", experimental: true },
    ],
  },
];
