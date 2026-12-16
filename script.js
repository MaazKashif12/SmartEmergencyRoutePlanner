/*
 * Ambulance Route Simulator — Karachi Emergency Routing
 * Milestone 1: Graph data, Haversine heuristic, graph validation,
 * and the single shared search engine used by all five algorithms.
 */

// 1. All 12 places in Karachi (Section 4.1 of docs/PROBLEM_FORMULATION.md).
// Geographic lat/lng are kept exact for Haversine distance.
// x and y are readable SVG layout coordinates for the map drawing.
const PLACES = {
  A: { id: "A", name: "Civil Hospital",    role: "hospital", lat: 24.8600, lng: 67.0100, x: 90,  y: 395 },
  B: { id: "B", name: "JPMC",              role: "hospital", lat: 24.8514, lng: 67.0476, x: 300, y: 470 },
  C: { id: "C", name: "Aga Khan Hospital", role: "hospital", lat: 24.8917, lng: 67.0746, x: 385, y: 255 },
  D: { id: "D", name: "Saddar",            role: "junction", lat: 24.8625, lng: 67.0308, x: 210, y: 415 },
  E: { id: "E", name: "Numaish",           role: "junction", lat: 24.8725, lng: 67.0339, x: 245, y: 320 },
  F: { id: "F", name: "Nursery",           role: "junction", lat: 24.8636, lng: 67.0615, x: 390, y: 405 },
  G: { id: "G", name: "Karsaz",            role: "junction", lat: 24.8727, lng: 67.0861, x: 550, y: 395 },
  H: { id: "H", name: "Nipa",              role: "junction", lat: 24.9022, lng: 67.0881, x: 495, y: 280 },
  I: { id: "I", name: "Gulshan Chowrangi", role: "junction", lat: 24.9189, lng: 67.0970, x: 595, y: 170 },
  J: { id: "J", name: "Sohrab Goth",       role: "accident", lat: 24.9850, lng: 67.0820, x: 495, y: 65  },
  K: { id: "K", name: "Malir Halt",        role: "accident", lat: 24.9330, lng: 67.1500, x: 740, y: 215 },
  L: { id: "L", name: "Teen Talwar",       role: "accident", lat: 24.8346, lng: 67.0292, x: 185, y: 515 }
};

// 2. All 17 two-way roads in exact Section 4.2 order (distances in km).
const ROADS = [
  { from: "A", to: "D", km: 2.9 },
  { from: "A", to: "E", km: 3.9 },
  { from: "D", to: "E", km: 1.5 },
  { from: "D", to: "L", km: 3.9 },
  { from: "D", to: "B", km: 2.8 },
  { from: "B", to: "F", km: 2.4 },
  { from: "E", to: "F", km: 4.0 },
  { from: "F", to: "C", km: 4.4 },
  { from: "F", to: "G", km: 3.2 },
  { from: "C", to: "H", km: 2.2 },
  { from: "G", to: "H", km: 4.1 },
  { from: "G", to: "K", km: 12.1 },
  { from: "H", to: "I", km: 2.5 },
  { from: "C", to: "I", km: 4.9 },
  { from: "I", to: "J", km: 9.4 },
  { from: "I", to: "K", km: 7.5 },
  { from: "H", to: "J", km: 13.8 }
];

// Five supported search algorithms in comparison order.
const ALGORITHMS = ["BFS", "DFS", "UCS", "Greedy", "A*"];

// 3. Build the adjacency list in exact Section 4.3 neighbor order.
function buildAdjacencyList() {
  const adj = {};
  for (const id of Object.keys(PLACES)) {
    adj[id] = [];
  }
  for (const road of ROADS) {
    adj[road.from].push({ to: road.to, km: road.km });
    adj[road.to].push({ to: road.from, km: road.km });
  }
  return adj;
}

const ADJACENCY = buildAdjacencyList();

// 4. Straight-line distance in km between two places using the Haversine formula.
// Keeps full floating-point precision internally.
function haversineKm(id1, id2) {
  if (id1 === id2) return 0;

  const p1 = PLACES[id1];
  const p2 = PLACES[id2];
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(p2.lat - p1.lat);
  const dLng = toRad(p2.lng - p1.lng);
  const lat1 = toRad(p1.lat);
  const lat2 = toRad(p2.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * R * Math.asin(Math.sqrt(a));
}

// 5. Check that every road's km is at least its straight-line Haversine distance.
// Logs "Graph OK" if all pass, or logs every failing road.
function validateGraph() {
  let allValid = true;
  for (const road of ROADS) {
    const straightKm = haversineKm(road.from, road.to);
    if (road.km < straightKm) {
      allValid = false;
      console.error(
        `Failing road: ${road.from}-${road.to} has ${road.km} km < straight-line ${straightKm.toFixed(2)} km`
      );
    }
  }
  if (allValid) {
    console.log("Graph OK");
  }
  return allValid;
}

// Helper to get the priority score of a frontier entry for UCS, Greedy, or A*.
function getEntryScore(entry, algorithm) {
  if (algorithm === "UCS") return entry.g;
  if (algorithm === "Greedy") return entry.h;
  return entry.f; // A*
}

// 6. Pick which entry in the frontier to expand next.
// This is the ONLY difference between all five search algorithms.
function pickIndex(frontier, algorithm) {
  if (algorithm === "BFS") return 0; // Oldest entry (FIFO queue)
  if (algorithm === "DFS") return frontier.length - 1; // Newest entry (LIFO stack)

  let bestIndex = 0;
  let bestScore = getEntryScore(frontier[0], algorithm);
  for (let i = 1; i < frontier.length; i++) {
    const score = getEntryScore(frontier[i], algorithm);
    // Strict '<' ensures the earliest frontier entry wins any tie.
    if (score < bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }
  return bestIndex;
}

// 7. Create a fresh search state ready for Step 1.
// Places the start hospital in the frontier so the first Step expands it.
function createSearchState(start, goal, algorithm, options = {}) {
  const hStart = haversineKm(start, goal);
  const state = {
    start,
    goal,
    algorithm,
    frontier: [
      {
        node: start,
        parent: null,
        g: 0,
        h: hStart,
        f: hStart
      }
    ],
    explored: [],
    exploredSet: new Set(),
    parentMap: {},
    currentNode: null,
    currentCost: 0,
    route: [],
    totalCost: null,
    optimalCost: null,
    status: "ready",
    log: [
      `Ready: ${algorithm} from ${start} (${PLACES[start].name}) to ${goal} (${PLACES[goal].name}).`
    ]
  };

  // Compute the true shortest cost internally using UCS strictly for the verdict.
  if (options.includeOptimal !== false) {
    const optimalResult = runSearch(start, goal, "UCS", { includeOptimal: false });
    state.optimalCost = optimalResult.totalCost;
  }

  return state;
}

// Rebuild the route array from start to goal using recorded parents.
function buildRoute(parentMap, goal) {
  const route = [];
  let cursor = goal;
  while (cursor !== null && cursor !== undefined) {
    route.push(cursor);
    cursor = parentMap[cursor];
  }
  route.reverse();
  return route;
}

// 8. Perform ONE node expansion on the shared search state.
// Used both for interactive stepping and by runSearch().
function stepSearch(state) {
  if (state.status === "found" || state.status === "failed") {
    return state;
  }

  // Stop if no candidate nodes remain.
  if (state.frontier.length === 0) {
    state.status = "failed";
    state.log.push("Frontier is empty. No route found.");
    return state;
  }

  // Choose and remove the next entry using pickIndex().
  const index = pickIndex(state.frontier, state.algorithm);
  const entry = state.frontier.splice(index, 1)[0];

  // Expand this node: record it as current and move it into the explored list.
  state.currentNode = entry.node;
  state.currentCost = entry.g;
  state.explored.push(entry.node);
  state.exploredSet.add(entry.node);
  state.parentMap[entry.node] = entry.parent;

  // Remove any duplicate waiting entries for this place from the frontier.
  state.frontier = state.frontier.filter((item) => item.node !== entry.node);

  // Run the goal test when the node is expanded (not when it is added).
  if (entry.node === state.goal) {
    state.route = buildRoute(state.parentMap, state.goal);
    state.totalCost = entry.g;
    state.status = "found";
    state.log.push(
      `Step ${state.explored.length}: Expand ${entry.node} (${PLACES[entry.node].name}) — Goal reached! Route: ${state.route.join("-")} (${entry.g.toFixed(1)} km).`
    );
    return state;
  }

  // Add unexplored neighbors in exact adjacency-list order.
  const addedNotes = [];
  for (const edge of ADJACENCY[entry.node]) {
    if (state.exploredSet.has(edge.to)) {
      continue;
    }
    const g = entry.g + edge.km;
    const h = haversineKm(edge.to, state.goal);
    const f = g + h;
    state.frontier.push({
      node: edge.to,
      parent: entry.node,
      g,
      h,
      f
    });
    addedNotes.push(`${edge.to} (${g.toFixed(1)} km)`);
  }

  if (state.status === "ready") {
    state.status = "paused";
  }

  state.log.push(
    `Step ${state.explored.length}: Expand ${entry.node} (${PLACES[entry.node].name}, g=${entry.g.toFixed(1)} km) -> added ${addedNotes.length ? addedNotes.join(", ") : "none"}.`
  );

  return state;
}

// 9. Run a complete search from start to goal using the shared stepSearch() loop.
function runSearch(start, goal, algorithm, options = {}) {
  const state = createSearchState(start, goal, algorithm, options);
  while (state.status !== "found" && state.status !== "failed") {
    stepSearch(state);
  }
  return state;
}

// 10. Compare all five algorithms on the same trip using the single shared engine.
// Uses an isolated UCS run strictly as the shortest-cost reference.
function compareAllAlgorithms(start, goal) {
  const reference = runSearch(start, goal, "UCS", { includeOptimal: false });
  const optimalCost = reference.totalCost;

  const displayNames = {
    BFS: "BFS",
    DFS: "DFS",
    UCS: "UCS",
    Greedy: "Greedy Best-First Search",
    "A*": "A*"
  };

  const rows = ALGORITHMS.map((algo) => {
    const res = runSearch(start, goal, algo, { includeOptimal: false });
    const extraKm = res.totalCost - optimalCost;
    const isShortest = res.status === "found" && Math.abs(extraKm) < 1e-6;
    return {
      algorithm: algo,
      displayName: displayNames[algo],
      route: res.route.join("-"),
      cost: res.totalCost,
      expanded: res.explored.length,
      isShortest,
      extraKm
    };
  });

  return { start, goal, optimalCost, rows };
}

// Allow Node terminal tests in tests/verify_engine.js to import the engine directly.
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    PLACES,
    ROADS,
    ALGORITHMS,
    ADJACENCY,
    haversineKm,
    validateGraph,
    pickIndex,
    createSearchState,
    stepSearch,
    runSearch,
    compareAllAlgorithms
  };
}

/* ============================================================================
 * Milestone 2: SVG Map Renderer (created in JavaScript, no hardcoded SVG markup)
 * ============================================================================ */

const SVG_NS = "http://www.w3.org/2000/svg";

// Label offsets keep every place name clear of nearby road lines and badges.
const LABEL_OFFSETS = {
  A: { dx: 0, dy: 34, anchor: "middle" },
  B: { dx: 0, dy: 34, anchor: "middle" },
  C: { dx: -24, dy: -20, anchor: "end" },
  D: { dx: -22, dy: -18, anchor: "end" },
  E: { dx: 0, dy: -26, anchor: "middle" },
  F: { dx: 20, dy: 28, anchor: "start" },
  G: { dx: 0, dy: 32, anchor: "middle" },
  H: { dx: -16, dy: 28, anchor: "end" },
  I: { dx: 22, dy: -16, anchor: "start" },
  J: { dx: -28, dy: 4, anchor: "end" },
  K: { dx: 0, dy: 36, anchor: "middle" },
  L: { dx: 0, dy: 36, anchor: "middle" }
};

// Helper to create an SVG element with attributes.
function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

// Create a consistent edge key regardless of direction (e.g. "A-D").
function roadKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

// Compute path geometry and km-label coordinates for each road.
function getRoadGeometry(road) {
  const p1 = PLACES[road.from];
  const p2 = PLACES[road.to];
  const key = roadKey(road.from, road.to);

  // Curve the long H-J bypass slightly left so its label stays clear of C-I.
  if (key === "H-J") {
    const cx = 425;
    const cy = 155;
    return {
      d: `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`,
      lx: 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x,
      ly: 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y
    };
  }

  // Shift C-I label slightly toward I so it sits in open space.
  const t = key === "C-I" ? 0.62 : 0.5;
  return {
    d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`,
    lx: p1.x + (p2.x - p1.x) * t,
    ly: p1.y + (p2.y - p1.y) * t
  };
}

// Build the distinct shape silhouette for hospital, junction, or accident site.
function createRoleShape(place) {
  if (place.role === "hospital") {
    return createSvgEl("rect", {
      class: "node-shape",
      x: -17,
      y: -17,
      width: 34,
      height: 34,
      rx: 7
    });
  }
  if (place.role === "accident") {
    return createSvgEl("polygon", {
      class: "node-shape",
      points: "0,-22 22,0 0,22 -22,0"
    });
  }
  return createSvgEl("circle", {
    class: "node-shape",
    cx: 0,
    cy: 0,
    r: 16
  });
}

// Add a small shape-independent badge (+ for hospital, ! for accident) on the corner.
function createRoleBadge(place) {
  if (place.role === "hospital") {
    const g = createSvgEl("g", { class: "role-badge", transform: "translate(14, -14)" });
    g.appendChild(createSvgEl("circle", { cx: 0, cy: 0, r: 7, fill: "#dc2626", stroke: "#ffffff", "stroke-width": 1.5 }));
    g.appendChild(createSvgEl("path", { d: "M0 -3.5V3.5M-3.5 0H3.5", stroke: "#ffffff", "stroke-width": 1.8, "stroke-linecap": "round" }));
    return g;
  }
  if (place.role === "accident") {
    const g = createSvgEl("g", { class: "role-badge", transform: "translate(16, -15)" });
    g.appendChild(createSvgEl("circle", { cx: 0, cy: 0, r: 7, fill: "#b45309", stroke: "#ffffff", "stroke-width": 1.5 }));
    g.appendChild(createSvgEl("path", { d: "M0 -3.5V1", stroke: "#ffffff", "stroke-width": 1.8, "stroke-linecap": "round" }));
    g.appendChild(createSvgEl("circle", { cx: 0, cy: 3.4, r: 1, fill: "#ffffff" }));
    return g;
  }
  return null;
}

// Create the SVG map once inside #mapContainer and return element references for fast updates.
function initMap(container) {
  container.innerHTML = "";

  const svg = createSvgEl("svg", {
    class: "map-svg",
    viewBox: "0 0 830 570",
    role: "img",
    "aria-label": "Karachi road network with 12 places and 17 two-way roads"
  });

  const roadLayer = createSvgEl("g", { id: "roadLayer" });
  const labelLayer = createSvgEl("g", { id: "roadLabelLayer" });
  const nodeLayer = createSvgEl("g", { id: "nodeLayer" });

  const roadElements = {};
  const nodeElements = {};

  // Draw all 17 roads and their km distance pills.
  for (const road of ROADS) {
    const key = roadKey(road.from, road.to);
    const geom = getRoadGeometry(road);

    const line = createSvgEl("path", {
      class: "road-line",
      d: geom.d,
      "data-road": key
    });
    roadLayer.appendChild(line);

    const pillW = road.km >= 10 ? 38 : 32;
    const bg = createSvgEl("rect", {
      class: "road-km-bg",
      x: geom.lx - pillW / 2,
      y: geom.ly - 10,
      width: pillW,
      height: 20,
      rx: 6
    });
    const text = createSvgEl("text", {
      class: "road-km-text",
      x: geom.lx,
      y: geom.ly
    });
    text.textContent = road.km.toFixed(1);

    labelLayer.appendChild(bg);
    labelLayer.appendChild(text);
    // Keep references to each road line, km background pill, and km text so route highlights update together.
    roadElements[key] = { line, bg, text };
  }

  // Draw all 12 places with role-distinct shapes, IDs, and place names.
  for (const place of Object.values(PLACES)) {
    const g = createSvgEl("g", {
      class: `node-group role-${place.role}`,
      transform: `translate(${place.x}, ${place.y})`,
      "data-node": place.id
    });

    // Outer dashed ring shown only when this node is the current node.
    const ringRadius = place.role === "accident" ? 26 : 23;
    g.appendChild(
      createSvgEl("circle", {
        class: "node-current-ring",
        cx: 0,
        cy: 0,
        r: ringRadius
      })
    );

    g.appendChild(createRoleShape(place));

    const idText = createSvgEl("text", { class: "node-id", x: 0, y: 0 });
    idText.textContent = place.id;
    g.appendChild(idText);

    const badge = createRoleBadge(place);
    if (badge) {
      g.appendChild(badge);
    }

    const offset = LABEL_OFFSETS[place.id];
    const nameText = createSvgEl("text", {
      class: "node-name",
      x: offset.dx,
      y: offset.dy,
      "text-anchor": offset.anchor
    });
    nameText.textContent = place.name;
    g.appendChild(nameText);

    nodeLayer.appendChild(g);
    nodeElements[place.id] = g;
  }

  svg.appendChild(roadLayer);
  svg.appendChild(labelLayer);
  svg.appendChild(nodeLayer);
  container.appendChild(svg);

  return { svg, roadElements, nodeElements };
}

// Update SVG node and road classes to match the current search state.
function updateMap(mapRefs, state) {
  const frontierNodes = new Set(state.frontier.map((entry) => entry.node));
  const routeNodes = new Set(state.route);
  const routeEdges = new Set();

  for (let i = 0; i < state.route.length - 1; i++) {
    routeEdges.add(roadKey(state.route[i], state.route[i + 1]));
  }

  // Update road line and km badge classes for the final route.
  for (const [key, els] of Object.entries(mapRefs.roadElements)) {
    const inRoute = routeEdges.has(key);
    els.line.classList.toggle("in-route", inRoute);
    els.bg.classList.toggle("in-route", inRoute);
    els.text.classList.toggle("in-route", inRoute);
  }

  for (const [id, g] of Object.entries(mapRefs.nodeElements)) {
    g.classList.toggle("explored", state.exploredSet.has(id));
    g.classList.toggle("in-frontier", frontierNodes.has(id));
    g.classList.toggle("current", state.currentNode === id);
    g.classList.toggle("in-route", routeNodes.has(id));
  }
}

/* ============================================================================
 * Milestone 3: Controls, Playback, Live Panels, and UI State Sync
 * ============================================================================ */

// Format a number to one decimal place for display in the UI.
function formatKm(value) {
  return Number(value).toFixed(1);
}

// Fill the From (hospitals only) and To (accident sites only) dropdowns.
function populatePlaceSelectors(startSelect, goalSelect) {
  startSelect.innerHTML = "";
  goalSelect.innerHTML = "";

  for (const place of Object.values(PLACES)) {
    const option = document.createElement("option");
    option.value = place.id;
    option.textContent = `${place.id} — ${place.name}`;

    if (place.role === "hospital") {
      startSelect.appendChild(option);
    } else if (place.role === "accident") {
      goalSelect.appendChild(option);
    }
  }

  startSelect.value = "A"; // Civil Hospital
  goalSelect.value = "J"; // Sohrab Goth
}

// Update the status badge and control button states.
function renderControls(ui, state, isAutoRunning) {
  const finished = state.status === "found" || state.status === "failed";

  ui.stepBtn.disabled = isAutoRunning || finished;
  ui.runBtn.disabled = isAutoRunning || finished;
  ui.pauseBtn.disabled = !isAutoRunning;

  const badge = ui.statusBadge;
  badge.className = "status-badge";

  if (isAutoRunning) {
    badge.textContent = "Running";
    badge.classList.add("status-running");
  } else if (state.status === "found") {
    badge.textContent = "Goal reached";
    badge.classList.add("status-found");
  } else if (state.status === "failed") {
    badge.textContent = "No route";
    badge.classList.add("status-failed");
  } else if (state.status === "paused") {
    badge.textContent = "Paused";
    badge.classList.add("status-paused");
  } else {
    badge.textContent = "Ready";
    badge.classList.add("status-ready");
  }
}

// Update cost so far, nodes expanded, and frontier size.
function renderMetrics(ui, state) {
  const displayedCost = state.status === "found" ? state.totalCost : state.currentCost;
  ui.metricCost.textContent = `${formatKm(displayedCost)} km`;
  ui.metricExpanded.textContent = String(state.explored.length);
  ui.metricFrontier.textContent = String(state.frontier.length);
}

// Update the frontier table (Node, Parent, g, h, f) and highlight the next entry to expand.
function renderFrontierTable(ui, state) {
  ui.frontierTableBody.innerHTML = "";

  if (state.frontier.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.className = "empty-row";
    td.textContent = "Frontier is empty.";
    tr.appendChild(td);
    ui.frontierTableBody.appendChild(tr);
    return;
  }

  const nextIdx =
    state.status === "found" || state.status === "failed"
      ? -1
      : pickIndex(state.frontier, state.algorithm);

  state.frontier.forEach((entry, idx) => {
    const tr = document.createElement("tr");
    if (idx === nextIdx) {
      tr.className = "frontier-next";
    }

    const nodeTd = document.createElement("td");
    nodeTd.textContent = `${entry.node} (${PLACES[entry.node].name})`;
    if (idx === nextIdx) {
      const nextPill = document.createElement("span");
      nextPill.className = "next-pill";
      nextPill.textContent = "Next";
      nodeTd.appendChild(nextPill);
    }

    const parentTd = document.createElement("td");
    parentTd.textContent = entry.parent
      ? `${entry.parent} (${PLACES[entry.parent].name})`
      : "—";

    const gTd = document.createElement("td");
    gTd.className = "num";
    gTd.textContent = formatKm(entry.g);

    const hTd = document.createElement("td");
    hTd.className = "num";
    hTd.textContent = formatKm(entry.h);

    const fTd = document.createElement("td");
    fTd.className = "num";
    fTd.textContent = formatKm(entry.f);

    tr.append(nodeTd, parentTd, gTd, hTd, fTd);
    ui.frontierTableBody.appendChild(tr);
  });
}

// Update the explored-node chips in expansion order.
function renderExploredList(ui, state) {
  ui.exploredCountNote.textContent = `${state.explored.length} expanded`;
  ui.exploredList.innerHTML = "";

  if (state.explored.length === 0) {
    const empty = document.createElement("span");
    empty.className = "placeholder-note";
    empty.textContent = "None expanded yet. First Step expands the start hospital.";
    ui.exploredList.appendChild(empty);
    return;
  }

  state.explored.forEach((id, idx) => {
    const chip = document.createElement("span");
    chip.className = "explored-chip";
    if (id === state.currentNode) {
      chip.classList.add("is-current");
    }
    chip.textContent = `${idx + 1}. ${id} (${PLACES[id].name})`;
    ui.exploredList.appendChild(chip);
  });
}

// Update the step-by-step text log and keep the latest entry visible.
function renderStepLog(ui, state) {
  ui.stepLog.innerHTML = "";
  for (const line of state.log) {
    const li = document.createElement("li");
    li.textContent = line;
    ui.stepLog.appendChild(li);
  }
  ui.stepLog.scrollTop = ui.stepLog.scrollHeight;
}

// Update the final result panel and Shortest / Not the shortest verdict.
function renderResultPanel(ui, state) {
  const badge = ui.verdictBadge;
  badge.className = "verdict-badge";

  if (state.status === "found") {
    const extraKm = state.totalCost - state.optimalCost;
    const isShortest = Math.abs(extraKm) < 1e-6;

    badge.textContent = isShortest ? "Shortest" : "Not the shortest";
    badge.classList.add(isShortest ? "verdict-shortest" : "verdict-not-shortest");

    const routeNames = state.route
      .map((id) => `${id} (${PLACES[id].name})`)
      .join(" → ");

    const compareNote = isShortest
      ? `Matches the shortest route (${formatKm(state.optimalCost)} km).`
      : `Longer by +${formatKm(extraKm)} km compared to the ${formatKm(state.optimalCost)} km shortest route.`;

    ui.resultBody.innerHTML = `
      <div class="result-route">${state.route.join(" → ")} &middot; ${formatKm(state.totalCost)} km</div>
      <div class="result-meta">${routeNames}</div>
      <div class="result-meta">${compareNote}</div>
    `;
    return;
  }

  if (state.status === "failed") {
    badge.textContent = "Not found";
    badge.classList.add("verdict-not-shortest");
    ui.resultBody.textContent = "No route exists between the selected places.";
    return;
  }

  badge.textContent = "In progress";
  badge.classList.add("verdict-pending");
  ui.resultBody.textContent =
    state.explored.length === 0
      ? `Ready: click Step or Run to search from ${PLACES[state.start].name} (${state.start}) to ${PLACES[state.goal].name} (${state.goal}).`
      : `Searching with ${state.algorithm}... ${state.explored.length} node(s) expanded so far.`;
}

// Render the 5-algorithm comparison table for the currently selected trip.
function renderComparison(ui, start, goal) {
  const comparison = compareAllAlgorithms(start, goal);
  ui.compareTripSubtitle.textContent =
    `Trip: ${PLACES[start].name} (${start}) → ${PLACES[goal].name} (${goal}) · Shortest possible: ${formatKm(comparison.optimalCost)} km`;

  ui.compareTableBody.innerHTML = "";
  for (const row of comparison.rows) {
    const tr = document.createElement("tr");

    const algoTd = document.createElement("td");
    algoTd.textContent = row.displayName;

    const routeTd = document.createElement("td");
    routeTd.className = "compare-route-cell";
    routeTd.textContent = row.route;

    const costTd = document.createElement("td");
    costTd.className = "num";
    costTd.textContent = `${formatKm(row.cost)} km`;

    const expandedTd = document.createElement("td");
    expandedTd.className = "num";
    expandedTd.textContent = String(row.expanded);

    const shortestTd = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `verdict-badge ${row.isShortest ? "verdict-shortest" : "verdict-not-shortest"}`;
    badge.textContent = row.isShortest
      ? "Yes"
      : `No (+${formatKm(row.extraKm)} km)`;
    shortestTd.appendChild(badge);

    tr.append(algoTd, routeTd, costTd, expandedTd, shortestTd);
    ui.compareTableBody.appendChild(tr);
  }
}

// Clear stale comparison rows when the user changes start/goal manually.
function resetComparisonPrompt(ui, start, goal) {
  ui.compareTripSubtitle.textContent =
    `Selected trip: ${PLACES[start].name} (${start}) → ${PLACES[goal].name} (${goal}). Click Compare all 5 to run.`;
  ui.compareTableBody.innerHTML =
    '<tr><td colspan="5" class="empty-row">Click <strong>Compare all 5</strong> to compare every algorithm on the selected trip.</td></tr>';
}

// Browser startup (runs only when opened in a browser, skipped under Node tests).
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    validateGraph();

    const mapContainer = document.getElementById("mapContainer");
    if (!mapContainer) return;

    const mapRefs = initMap(mapContainer);

    const ui = {
      startSelect: document.getElementById("startSelect"),
      goalSelect: document.getElementById("goalSelect"),
      algorithmSelect: document.getElementById("algorithmSelect"),
      stepBtn: document.getElementById("stepBtn"),
      runBtn: document.getElementById("runBtn"),
      pauseBtn: document.getElementById("pauseBtn"),
      resetBtn: document.getElementById("resetBtn"),
      speedSlider: document.getElementById("speedSlider"),
      speedValue: document.getElementById("speedValue"),
      statusBadge: document.getElementById("statusBadge"),
      metricCost: document.getElementById("metricCost"),
      metricExpanded: document.getElementById("metricExpanded"),
      metricFrontier: document.getElementById("metricFrontier"),
      verdictBadge: document.getElementById("verdictBadge"),
      resultBody: document.getElementById("resultBody"),
      frontierTableBody: document.getElementById("frontierTableBody"),
      exploredCountNote: document.getElementById("exploredCountNote"),
      exploredList: document.getElementById("exploredList"),
      stepLog: document.getElementById("stepLog"),
      case1Btn: document.getElementById("case1Btn"),
      case2Btn: document.getElementById("case2Btn"),
      compareAllBtn: document.getElementById("compareAllBtn"),
      compareTripSubtitle: document.getElementById("compareTripSubtitle"),
      compareTableBody: document.getElementById("compareTableBody")
    };

    populatePlaceSelectors(ui.startSelect, ui.goalSelect);

    let simState = createSearchState(
      ui.startSelect.value,
      ui.goalSelect.value,
      ui.algorithmSelect.value
    );
    let runTimer = null;

    // Stop auto-play timer if active.
    function stopAutoRun() {
      if (runTimer !== null) {
        clearInterval(runTimer);
        runTimer = null;
      }
    }

    // Re-render map and all side panels from current simState.
    function renderAll() {
      updateMap(mapRefs, simState);
      renderControls(ui, simState, runTimer !== null);
      renderMetrics(ui, simState);
      renderFrontierTable(ui, simState);
      renderExploredList(ui, simState);
      renderStepLog(ui, simState);
      renderResultPanel(ui, simState);
    }

    // Reset simulation using the currently selected trip and algorithm.
    function resetSimulation() {
      stopAutoRun();
      simState = createSearchState(
        ui.startSelect.value,
        ui.goalSelect.value,
        ui.algorithmSelect.value
      );
      renderAll();
    }

    // Apply a quick-case trip, reset the step simulator, and refresh the comparison table.
    function applyQuickCase(startId, goalId) {
      ui.startSelect.value = startId;
      ui.goalSelect.value = goalId;
      resetSimulation();
      renderComparison(ui, startId, goalId);
    }

    // Advance by one node expansion.
    function handleStep() {
      stepSearch(simState);
      if (simState.status === "found" || simState.status === "failed") {
        stopAutoRun();
      }
      renderAll();
    }

    // Start automatic stepping at the selected speed.
    function startAutoRun() {
      if (simState.status === "found" || simState.status === "failed") return;
      stopAutoRun();
      const delayMs = Number(ui.speedSlider.value);
      runTimer = setInterval(handleStep, delayMs);
      renderAll();
    }

    // Wire control buttons: Step, Run, Pause, and Reset.
    ui.stepBtn.addEventListener("click", () => {
      stopAutoRun();
      handleStep();
    });

    ui.runBtn.addEventListener("click", startAutoRun);

    ui.pauseBtn.addEventListener("click", () => {
      stopAutoRun();
      if (simState.status !== "found" && simState.status !== "failed" && simState.explored.length > 0) {
        simState.status = "paused";
      }
      renderAll();
    });

    ui.resetBtn.addEventListener("click", resetSimulation);

    // Reset simulation when the user picks a different start, goal, or algorithm.
    ui.startSelect.addEventListener("change", () => {
      resetSimulation();
      resetComparisonPrompt(ui, ui.startSelect.value, ui.goalSelect.value);
    });
    ui.goalSelect.addEventListener("change", () => {
      resetSimulation();
      resetComparisonPrompt(ui, ui.startSelect.value, ui.goalSelect.value);
    });
    ui.algorithmSelect.addEventListener("change", resetSimulation);

    // Update speed label and restart auto-play interval live if running.
    ui.speedSlider.addEventListener("input", () => {
      ui.speedValue.textContent = `${ui.speedSlider.value} ms`;
      if (runTimer !== null) {
        startAutoRun();
      }
    });

    // Wire quick-case buttons and the Compare all 5 button.
    ui.case1Btn.addEventListener("click", () => applyQuickCase("A", "J"));
    ui.case2Btn.addEventListener("click", () => applyQuickCase("B", "K"));
    ui.compareAllBtn.addEventListener("click", () => {
      renderComparison(ui, ui.startSelect.value, ui.goalSelect.value);
    });

    // Initial render when the page loads.
    renderAll();
  });
}
