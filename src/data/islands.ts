import { categories, type GameCategory, type GameLink } from './links';

export interface PlacedGame extends GameLink {
  cell: [number, number];
}

export interface Island extends Omit<GameCategory, 'games'> {
  offset: [number, number, number];
  /** Visible games only. `cubePositions` still covers the hidden ones. */
  games: PlacedGame[];
}

// Cells are assigned before filtering, so hiding a game never moves another.
const allIslands: Island[] = categories.map((category) => ({
  ...category,
  offset: category.offset ?? [0, 0, 0],
  games: category.games.flatMap((game, i) => {
    const cell = category.cubePositions[i];
    if (!cell) {
      console.warn(`"${game.name}" has no cubePositions entry on the ${category.name} island`);
      return [];
    }
    return [{ ...game, cell }];
  }),
}));

/** The islands to show; an island without any visible game is left out. */
export function getVisibleIslands(showExperimental: boolean): Island[] {
  if (showExperimental) return allIslands;
  return allIslands
    .map((island) => ({ ...island, games: island.games.filter((game) => !game.experimental) }))
    .filter((island) => island.games.length > 0);
}

/** `name` if it is visible, otherwise the closest visible island before it. */
export function resolveIslandName(name: string, visible: Island[]): string {
  const visibleNames = new Set(visible.map((island) => island.name));
  const index = allIslands.findIndex((island) => island.name === name);
  for (let i = index; i >= 0; i--) {
    if (visibleNames.has(allIslands[i].name)) return allIslands[i].name;
  }
  return visible[0].name;
}
