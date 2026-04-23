# Skate Trick Graph

A curated, Civ-style tech tree for skateboarding.

It maps the strongest prerequisite and branch-opening relationships across:

- board control
- cruising / commuting
- flatground
- ledge / rail
- transition / bowl
- freestyle / old school
- longboard / downhill

The visible graph is intentionally opinionated: the canvas shows only the strongest progression edges, while richer related links still appear in node detail.

## Stack

- Plain JavaScript
- Vite
- Cytoscape.js + Dagre

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Reference images

Generate local reference images / placeholders:

```bash
npm run images
```

This tries Wikimedia Commons first for a curated set of key nodes and falls back to generated SVG reference cards.

## Screenshot

Take a local screenshot of the app:

```bash
npm run screenshot
```

The screenshot script auto-sizes the viewport to capture the whole graph.

## Publishing checklist

- sanity-check visible graph edges
- replace placeholder images for the most important nodes
- test search and deep-linking (`#ollie`, `#drop-in`, etc.)
- run a fresh screenshot before posting

## Launch copy

See:

- `launch/hn.md`
- `launch/README-blurb.md`
