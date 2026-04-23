import cytoscape from "cytoscape";
import dagre from "cytoscape-dagre";
import "./styles.css";
import { edges, lanes, nodes } from "./data.js";
import { referenceImages } from "./reference-images.js";

cytoscape.use(dagre);

const graphStage = document.getElementById("graph-stage");
const graphInner = document.getElementById("graph-inner");
const cyContainer = document.getElementById("cy");
const detailCard = document.getElementById("detail-card");
const searchInput = document.getElementById("search-input");
const searchOptions = document.getElementById("node-search-options");
const resetButton = document.getElementById("reset-focus");
const zoomInButton = document.getElementById("zoom-in");
const zoomOutButton = document.getElementById("zoom-out");

const layoutConfig = {
  sidePad: 120,
  topPad: 132,
  bottomPad: 140,
  minWidth: 1280,
  xStretchMax: 1.18,
  yStretch: 1.22,
};

const laneMap = new Map(lanes.map((lane) => [lane.id, lane]));
const nodeMap = new Map(nodes.map((node) => [node.id, node]));
const allEdges = edges.map((edge, index) => ({ id: `edge-${index}`, ...edge }));

const graphEdgeKeys = new Set([
  "pushing->carving",
  "pushing->foot-brake",
  "pushing->kickturn",
  "pushing->manual",
  "pushing->ride-fakie",
  "pushing->cruising",
  "pushing->ollie",
  "pushing->shuvit",
  "carving->cruising",
  "carving->powerslide",
  "foot-brake->cruising",
  "kickturn->bank-kickturn",
  "kickturn->pumping",
  "manual->nose-manual",
  "manual->boneless",
  "manual->railstand",
  "cruising->commuting",
  "cruising->hill-riding",
  "cruising->cross-step",
  "cross-step->dancing",
  "dancing->walk-the-dog",
  "powerslide->speed-check",
  "speed-check->coleman-slide",
  "speed-check->stand-up-slide",
  "stand-up-slide->shutdown-slide",
  "ride-fakie->fakie-ollie",
  "fakie-ollie->half-cab",
  "fakie-ollie->fakie-fs-180",
  "fakie-ollie->fakie-bs-180",
  "shuvit->pop-shuvit",
  "ollie->fs-180",
  "ollie->bs-180",
  "ollie->kickflip",
  "ollie->heelflip",
  "ollie->body-varial",
  "ollie->curb-ollie",
  "pop-shuvit->360-shuvit",
  "kickflip->varial-kickflip",
  "heelflip->varial-heelflip",
  "kickflip->tre-flip",
  "kickflip->hardflip",
  "heelflip->inward-heelflip",
  "360-shuvit->laser-flip",
  "curb-ollie->boardslide",
  "curb-ollie->fifty-fifty",
  "curb-ollie->noseslide",
  "boardslide->feeble-grind",
  "boardslide->lipslide",
  "fifty-fifty->five-o",
  "fifty-fifty->nosegrind",
  "five-o->smith-grind",
  "noseslide->nosebluntslide",
  "pumping->drop-in",
  "drop-in->tail-stall",
  "drop-in->axle-stall",
  "drop-in->rock-to-fakie",
  "drop-in->slash-grind",
  "drop-in->small-air",
  "tail-stall->footplant",
  "small-air->indy-grab",
  "small-air->melon-grab",
  "boneless->caveman",
  "railstand->casper",
]);

const graphEdges = allEdges.filter((edge) => graphEdgeKeys.has(edgeKey(edge)));
let visibleNodeIds = new Set();
let stageWidth = 0;
let stageHeight = 0;

const cy = cytoscape({
  container: cyContainer,
  elements: buildElements(),
  minZoom: 0.65,
  maxZoom: 1.8,
  zoom: 1,
  userZoomingEnabled: false,
  userPanningEnabled: false,
  boxSelectionEnabled: false,
  style: [
    {
      selector: "node",
      style: {
        width: 132,
        height: 46,
        shape: "round-rectangle",
        "background-color": "#ffffff",
        "background-opacity": 0.97,
        "border-color": "data(color)",
        "border-width": 2,
        label: "data(label)",
        color: "#111111",
        "font-size": 11,
        "font-weight": 700,
        "text-wrap": "wrap",
        "text-max-width": 108,
        "text-valign": "center",
        "text-halign": "center",
      },
    },
    {
      selector: "edge",
      style: {
        width: 1.9,
        "line-color": "data(edgeColor)",
        "target-arrow-color": "data(edgeColor)",
        "target-arrow-shape": "triangle",
        "curve-style": "bezier",
        "control-point-step-size": 30,
        "arrow-scale": 0.78,
        opacity: 0.9,
      },
    },
    {
      selector: 'edge[kind = "opens"]',
      style: {
        width: 2.4,
      },
    },
    {
      selector: ".is-hidden",
      style: {
        display: "none",
      },
    },
    {
      selector: ".is-muted",
      style: {
        opacity: 0.1,
      },
    },
    {
      selector: ".is-active",
      style: {
        opacity: 1,
      },
    },
    {
      selector: "node.is-active",
      style: {
        "border-width": 2.8,
      },
    },
  ],
});

cy.on("tap", "node", (event) => {
  focusNode(event.target);
});

cy.on("tap", (event) => {
  if (event.target === cy) resetFocus();
});

resetButton.addEventListener("click", resetFocus);
zoomInButton.addEventListener("click", () => adjustZoom(1.15));
zoomOutButton.addEventListener("click", () => adjustZoom(1 / 1.15));
searchInput.addEventListener("change", focusFromSearch);
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") focusFromSearch();
});
detailCard.addEventListener("click", handleDetailClick);
window.addEventListener("resize", updateScene);
window.addEventListener("hashchange", handleHashChange);

applyVisibility();
updateScene();
populateSearchOptions();
if (!focusFromHash()) renderEmptyState();

function buildElements() {
  return [
    ...nodes.map((node) => ({
      data: {
        ...node,
        color: laneMap.get(node.lane).color,
      },
    })),
    ...allEdges.map((edge) => ({
      data: {
        ...edge,
        edgeColor:
          edge.kind === "requires" ? "#374151" : edge.kind === "helps" ? "#9ca3af" : "#d97706",
      },
    })),
  ];
}

function applyVisibility() {
  visibleNodeIds = computeVisibleNodeIds();

  cy.nodes().forEach((node) => {
    node.toggleClass("is-hidden", !visibleNodeIds.has(node.id()));
  });

  cy.edges().forEach((edge) => {
    const isGraphEdge = graphEdgeKeys.has(edgeKey(edge.data()));
    const edgeVisible =
      isGraphEdge &&
      visibleNodeIds.has(edge.data("source")) &&
      visibleNodeIds.has(edge.data("target"));
    edge.toggleClass("is-hidden", !edgeVisible);
  });
}

function populateSearchOptions() {
  const items = [...visibleNodeIds]
    .map((id) => nodeMap.get(id))
    .filter(Boolean)
    .sort((a, b) => a.label.localeCompare(b.label));

  searchOptions.innerHTML = items.map((node) => `<option value="${node.label}"></option>`).join("");
}

function computeVisibleNodeIds() {
  const visible = new Set(["pushing"]);
  const queue = ["pushing"];

  while (queue.length) {
    const current = queue.shift();

    for (const edge of graphEdges) {
      if (edge.source !== current) continue;
      if (!visible.has(edge.target)) {
        visible.add(edge.target);
        queue.push(edge.target);
      }
    }
  }

  return visible;
}

function updateScene() {
  stageWidth = Math.max(graphStage.clientWidth || window.innerWidth, layoutConfig.minWidth);
  graphInner.style.width = `${stageWidth}px`;
  cyContainer.style.width = `${stageWidth}px`;
  runLayout();
}

function runLayout() {
  const visible = cy.elements().not(".is-hidden");
  if (!visible.length) return;

  visible
    .layout({
      name: "dagre",
      rankDir: "TB",
      rankSep: 134,
      nodeSep: 82,
      edgeSep: 52,
      fit: false,
      animate: false,
      padding: 0,
      ranker: "network-simplex",
      edgeWeight: (edge) => (edge.data("kind") === "requires" ? 5 : 3),
    })
    .run();

  normalizePositions(visible);
  cy.resize();
  centerStage();
}

function normalizePositions(visible) {
  const bounds = visible.nodes().boundingBox();
  const naturalWidth = Math.max(bounds.w, 1);
  const targetWidth = Math.max(naturalWidth + layoutConfig.sidePad * 2, stageWidth);
  const xScale =
    naturalWidth < stageWidth - layoutConfig.sidePad * 2
      ? Math.min(layoutConfig.xStretchMax, (stageWidth - layoutConfig.sidePad * 2) / naturalWidth)
      : 1;

  cy.batch(() => {
    visible.nodes().forEach((node) => {
      const lane = nodeMap.get(node.id())?.lane;
      const laneShift = ((lanes.findIndex((item) => item.id === lane) % 3 || 0) - 1) * 10;
      const x = layoutConfig.sidePad + (node.position("x") - bounds.x1) * xScale;
      const y =
        layoutConfig.topPad + (node.position("y") - bounds.y1) * layoutConfig.yStretch + laneShift;
      node.position({ x, y });
    });
  });

  const adjusted = visible.nodes().boundingBox();
  stageWidth = Math.max(targetWidth, adjusted.x2 + layoutConfig.sidePad);
  stageHeight = Math.ceil(adjusted.y2 + layoutConfig.bottomPad);
  graphInner.style.width = `${stageWidth}px`;
  graphInner.style.height = `${stageHeight}px`;
  cyContainer.style.width = `${stageWidth}px`;
  cyContainer.style.height = `${stageHeight}px`;
}

function focusNode(node, options = {}) {
  const { updateHash = true, scroll = true } = options;
  const lineage = cy
    .collection()
    .union(node)
    .union(node.predecessors().not(".is-hidden"))
    .union(node.successors().not(".is-hidden"));

  cy.elements()
    .not(".is-hidden")
    .forEach((element) => {
      const isActive = lineage.includes(element);
      element.toggleClass("is-active", isActive);
      element.toggleClass("is-muted", !isActive);
    });

  if (scroll) scrollNodeIntoView(node);
  if (updateHash) window.location.hash = node.id();
  searchInput.value = node.data("label");
  renderDetail(node.id());
}

function resetFocus() {
  cy.elements().removeClass("is-active");
  cy.elements().removeClass("is-muted");
  cy.zoom(1);
  centerStage();
  clearHash();
  searchInput.value = "";
  renderEmptyState();
}

function adjustZoom(factor) {
  const nextZoom = Math.max(cy.minZoom(), Math.min(cy.maxZoom(), cy.zoom() * factor));
  cy.zoom({
    level: nextZoom,
    renderedPosition: { x: graphStage.clientWidth / 2, y: graphStage.clientHeight / 2 },
  });
}

function centerStage() {
  graphStage.scrollLeft = Math.max(0, (stageWidth - graphStage.clientWidth) / 2);
}

function scrollNodeIntoView(node) {
  const x = node.position("x");
  const y = node.position("y");
  graphStage.scrollTo({
    left: Math.max(0, x - graphStage.clientWidth / 2),
    top: Math.max(0, y - graphStage.clientHeight / 2),
    behavior: "smooth",
  });
}

function renderEmptyState() {
  detailCard.innerHTML = `
    <section class="empty-state">
      <p class="empty-copy">Curated graph of strongest requires and branch-opening edges. Click a node to inspect its full ancestry and unlocks.</p>
    </section>
  `;
}

function renderDetail(nodeId) {
  const node = nodeMap.get(nodeId);
  const lane = laneMap.get(node.lane);
  const imageSrc = referenceImages[node.id];

  const needs = findRelated(nodeId, "target", "requires");
  const helpedBy = findRelated(nodeId, "target", "helps");
  const unlocks = findRelated(nodeId, "source", "requires");
  const opens = findRelated(nodeId, "source", "opens");

  detailCard.innerHTML = `
    ${imageSrc ? `<div class="detail-image-wrap"><img class="detail-image" src="${imageSrc}" alt="${node.label}" loading="lazy" /></div>` : ""}
    <section class="detail-head">
      <div class="meta-row">
        <span class="pill">${node.kind}</span>
        <span class="pill">${lane.label}</span>
      </div>
      <h2 class="detail-title">${node.label}</h2>
    </section>
    ${renderSection("needs", needs)}
    ${renderSection("helped by", helpedBy)}
    ${renderSection("unlocks", unlocks)}
    ${renderSection("opens", opens)}
  `;
}

function renderSection(label, items) {
  if (!items.length) return "";

  return `
    <section class="section">
      <div class="row-label">${label}</div>
      <div class="chip-row">
        ${items.map((item) => `<button class="chip" type="button" data-node-id="${item.id}">${item.label}</button>`).join("")}
      </div>
    </section>
  `;
}

function findRelated(nodeId, direction, kind) {
  return allEdges
    .filter((edge) => edge[direction] === nodeId && edge.kind === kind)
    .filter((edge) => visibleNodeIds.has(direction === "source" ? edge.target : edge.source))
    .map((edge) => nodeMap.get(direction === "source" ? edge.target : edge.source));
}

function edgeKey(edge) {
  return `${edge.source}->${edge.target}`;
}

function focusFromSearch() {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) return;

  const match = [...visibleNodeIds]
    .map((id) => nodeMap.get(id))
    .find(
      (node) =>
        node &&
        (node.label.toLowerCase() === query ||
          node.id === query ||
          node.label.toLowerCase().includes(query)),
    );

  if (!match) return;
  focusNode(cy.getElementById(match.id));
}

function handleDetailClick(event) {
  const button = event.target.closest("[data-node-id]");
  if (!button) return;
  const id = button.dataset.nodeId;
  const node = cy.getElementById(id);
  if (node && node.length) focusNode(node);
}

function handleHashChange() {
  if (!focusFromHash()) {
    cy.elements().removeClass("is-active");
    cy.elements().removeClass("is-muted");
    renderEmptyState();
  }
}

function focusFromHash() {
  const id = window.location.hash.replace(/^#/, "");
  if (!id || !visibleNodeIds.has(id)) return false;
  const node = cy.getElementById(id);
  if (!node || !node.length) return false;
  focusNode(node, { updateHash: false, scroll: false });
  scrollNodeIntoView(node);
  return true;
}

function clearHash() {
  if (!window.location.hash) return;
  history.replaceState(null, "", window.location.pathname + window.location.search);
}
