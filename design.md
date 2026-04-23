# Skate Trick Graph

## What it is

A **Civ-style tech graph for skateboarding**.

Not a street-only trick list. A map of the full sport:

- board control
- cruising / commuting
- flatground
- ledge / rail
- transition / bowl / vert
- freestyle / old school
- longboard / downhill

The graph shows:

- what a skill or trick depends on
- what it unlocks
- what new **domains** it opens
- multiple valid progression paths

## Why it matters

Skateboarding feels nonlinear because it is.

But it is not random. Some simple things unlock whole branches:

- `pushing` -> almost everything
- `foot-brake` -> safe cruising / hills / commuting
- `kickturn` -> ramps and bowls
- `pumping` -> transition flow
- `drop-in` -> meaningful access to transition
- `ollie` -> street obstacles
- `powerslide` -> speed control / downhill

Most existing resources are:

- flat trick lists
- beginner guides
- progression advice for one style

What is missing is a **big-picture map** of how the whole sport connects.

## Core idea

This is a **graph**, not a tree.

We are modeling:

- foundational skills
- named tricks
- major skating domains
- terrains / contexts
- relationships between them

Not every edge means "you must learn this first."
Some mean:

- required
- strongly helpful
- opens a new domain
- variant of another trick
- applies well to a certain terrain

## Design principles

1. **Whole sport, not street-only.**
2. **Skills matter as much as tricks.**
3. **Simple nodes can be major gates.**
4. **Hard and soft dependencies should be distinct.**
5. **Readable beats exhaustive.**
6. **No single canon.** This is a curated model, not objective truth.

## Main lanes

- Board Control
- Cruising / Commuting
- Flatground
- Ledge / Rail
- Transition / Bowl / Vert
- Freestyle / Old School
- Longboard / Downhill

Overlays, not main lanes:

- switch
- fakie
- nollie

## Node types

- `skill` — pushing, carving, kickturn, foot brake, pumping
- `trick` — ollie, kickflip, rock to fakie, boneless, coleman slide
- `domain` — cruising, flatground, transition, downhill, etc.
- `terrain` — flat, curb, bank, quarterpipe, bowl, ledge, rail, hill

## Edge types

- `requires` — hard prerequisite
- `helps` — soft prerequisite
- `opens` — unlocks a new domain or terrain
- `variant_of` — family / stance relationship
- `applies_to` — transfers well into a domain or terrain

## What the product should do

A user should be able to:

- start from zero and see viable entry points
- click a node and see prerequisites + unlocks
- understand different skating avenues without one being privileged
- discover adjacent branches
- see that "basic" skills often unlock the most territory

## Audience

- **new skaters** who need orientation
- **cross-discipline skaters** moving between styles
- **experienced skaters** who want a map / reference
- **non-skaters** who want the sport explained visually

## Questions it should answer

- What are the major branches of skateboarding?
- What can I learn before ollie?
- What does ollie actually unlock?
- If I do not care about flip tricks, what other paths exist?
- What matters for bowls?
- What matters for cruising safely?
- What are the bridge skills between disciplines?

## v1 scope

A curated graph of roughly **80–120 nodes**.

Include:

- core board-control skills
- representative flatground branch
- basic ledge / rail branch
- basic transition / bowl branch
- cruising / commuting branch
- intro downhill / longboard branch
- some freestyle / old-school branch

V1 goal: **good structure and broad coverage**, not encyclopedic completeness.

## Curation rules

- Use `requires` sparingly.
- Use `helps` when progression is style-dependent or debatable.
- Use `opens` for meaningful new domains.
- Prefer broadly accepted progression logic.
- Do not overfit to one skater's path.
- Do not include every named variation in v1.

## Example chains

- `pushing` -> `carving` -> `foot-brake` -> `cruising`
- `kickturn` + `carving` -> `pumping` -> `drop-in` -> `axle stall`
- `pushing` -> `ollie` -> `boardslide` / `50-50` / `kickflip`
- `manual` -> `nose manual` -> manual-combo branch
- `powerslide` -> `speed check` -> downhill branch

## Visualization goals

The viz should make clear:

- domain lanes
- cross-links between lanes
- milestone nodes that unlock whole areas
- soft vs hard dependencies
- breadth of the sport

It should **not** feel like:

- a random force-directed blob
- a flat checklist
- a street-skating-only map pretending to cover everything

## Source strategy

Use a hybrid approach:

- existing trick graphs for seed structure
- encyclopedias / glossaries for names and aliases
- manual curation for fundamentals, bowl, cruising, downhill

No existing source is canonical.

## Non-goals

- full skate encyclopedia
- perfect historical attribution
- objective difficulty truth
- one "correct" learning order
- every stance variant as a first-class node in v1

## Next phase

Before implementation, lock down:

- exact v1 lane coverage
- how broad downhill / longboard should be
- whether domains appear as nodes, containers, or both
- the right balance between realism and visual clarity
