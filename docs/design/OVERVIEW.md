# Nuzlocke Helper design overview

Nuzlocke Helper is a browser app that helps play a Nuzlocke run: team and boxes, stat comparison, type analysis, battle prep and the routes of the game being played. It runs fully client-side and keeps every run in `localStorage`. This file describes the current design; the reasons behind each choice are in the decision log at the end.

## Current design

- A run (profile) points to a game in the catalog (official game, ROM hack or fangame) or to a custom game. A custom game sets its generation, Pokémon scope, Fairy type and physical/special split by hand.
- The game sets the run's mechanics: the type chart (gen 1, gen 2-5 or gen 6+), Fairy and the physical/special split.
- Games that PokeAPI does not cover ship a data pack with their areas, trainers and species. The first one is Pokémon Z v2.19, a fangame by Eric Lostie, which the user is playing.
- The Route tab lists the game's areas on the left, in story order, with wild Pokémon and trainers on the right. A Fight button loads a trainer's team as the enemy team in Battle.
- Battle prep opens on a matchups grid: your team against the rival team, with the best attack of each side (physical or special), the relevant stats and who wins the exchange. An optional damage estimate turns each cell into a small damage calculator. During a fight the team column becomes a ranked who-to-send-out list, and the center shows both active Pokémon, their stats and every move with its damage, all on one screen without scrolling.
- Each Pokémon can store where it was caught. Wild Pokémon are caught from the Route tab, and an area can be marked as lost. A second catch in the same area asks first but is not blocked.

## Architecture

- `src/lib/gameCatalog.ts`: the game catalog. Catalog ids are saved in runs.
- `src/lib/gameMechanics.ts`: defaults per generation plus per-game overrides.
- `src/shared/hooks/useActiveGame.tsx`: context with the active game and its rules. Every place that computes type effectiveness takes the rules as an explicit argument from this context.
- `src/data/games/<id>/`: data packs (`routes.json`, `species.json`), loaded only when that game is open.
- `scripts/convert-essentials.mjs`: builds a pack from a local copy of a Pokémon Essentials game.
- `src/lib/gameSpecies.ts`: holds the active pack outside React.
- `src/lib/generationRules.ts`: types, stats, moves and content of older generations, from `src/data/generationHistory.json`; applied on top of PokeAPI when the game has no pack.
- `src/app/components/GameDataGate.tsx`: renders the app only once the loaded pack matches the run.
- `src/features/profiles/hooks/useGameDataSync.ts`: saved Pokémon carry `statsGameId`; when the run's game changes, this hook corrects their types and base stats.
- `src/features/route/` and `src/lib/areaCatches.ts`: the Route tab and the catch rules per area.

## Out of scope

- A backend or user accounts. Everything stays in `localStorage`.

## Open questions

- ROM hacks and fangames other than Pokémon Z use official Pokémon data and have no routes yet.
- Which game gets route data next.

## Decision log

- [2026-12-28 Game catalog and data packs](log/2026-12-28-game-catalog-and-packs.md)
- [2026-12-28 Route tab and catches](log/2026-12-28-route-tab-and-catches.md)
