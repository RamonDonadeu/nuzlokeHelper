# Route tab and catches

- Date: 2026-12-28
- Status: accepted
- Area: ui-ux, product

## Context

With route data for Pokémon Z, the app can show each area's wild Pokémon and trainers and track the run's catches. The user needed a way to use this while playing.

## Decision

- A new Route tab. The user chose its layout from three mockups: the area list on the left, wild Pokémon and trainers on the right, and a Fight button per trainer that fills the enemy team in Battle.
- Areas follow the game's own map tree, which follows the story. Maps that share a name form one area, since Nuzlocke rules count one catch per area name. Each map keeps its own encounter odds, shown as "part 1", "part 2".
- Each Pokémon can store where it was caught (`caughtAt`). Wild Pokémon are caught from the Route tab, and an area can be marked as lost.
- A second catch in an area asks for confirmation and is not blocked, because house rules differ.

## Rejected alternatives

- Selectors inside Battle: wild Pokémon would become secondary.
- One long page for the whole game: the most work, and better for planning than for playing.

## Consequences

- `caughtAt` and the run's lost areas (`lostAreaIds`) save area ids, so area ids are never renamed or reused (see the catalog decision). A place typed by hand saves only its name.
- The Route tab only has content for games with a data pack, which today means Pokémon Z.
