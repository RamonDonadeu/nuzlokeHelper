# Game catalog and data packs

- Date: 2026-12-28
- Status: accepted
- Area: architecture, data

## Context

A run has to follow the mechanics of the game being played, and some games (fangames, ROM hacks) are not in PokeAPI. The user is playing Pokémon Z, a fangame.

## Decision

- A run points to a game in the catalog (`src/lib/gameCatalog.ts`: official, ROM hack or fangame) or to a custom game with a manual generation, Pokémon scope, Fairy type and physical/special split.
- The game sets the mechanics automatically (`src/lib/gameMechanics.ts`): defaults per generation plus per-game overrides.
- Type charts: gen 1, gen 2-5 and gen 6+. Every place that computes effectiveness takes the rules as an explicit argument, read from the `useActiveGame` context.
- Games PokeAPI does not cover ship a data pack in `src/data/games/<id>/` (`routes.json`, `species.json`), loaded only when that game is open.
- First pack: Pokémon Z v2.19, a fangame by Eric Lostie. `scripts/convert-essentials.mjs` builds it from the user's local copy of the game and works for other Pokémon Essentials games too.
- `src/lib/gameSpecies.ts` holds the active pack outside React. `GameDataGate` renders the app only once the pack matches the run.
- Saved Pokémon carry `statsGameId`. When the run's game changes, `useGameDataSync` corrects their types and base stats.
- Packs hold facts only: no artwork, dialogue or descriptions. Made-up species show a Pokéball instead of a sprite.

## Rejected alternatives

- One generation number per game: hacks mix mechanics, for example a gen 4 hack with Fairy.
- Reading fangame data from a wiki: no usable data was found, and the game files are complete.
- Shipping the fangame's sprites: they are not ours to publish.

## Consequences

- Catalog ids and area ids are saved in runs. Never rename or reuse them.
- Pokémon Z uses plain map numbers as area ids (`map-23`), so the next game's area ids need a prefix.
- Unknown game ids in saved runs are kept, not replaced.
