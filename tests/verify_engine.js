/*
 * Terminal verification for Milestone 1 (Data and Search Engine)
 * Compares script.js directly against docs/PROBLEM_FORMULATION.md.
 */

const assert = require("assert");
const {
  PLACES,
  ROADS,
  ALGORITHMS,
  ADJACENCY,
  haversineKm,
  validateGraph,
  pickIndex,
  createSearchState,
  stepSearch,
  runSearch
} = require("../script.js");

let passed = 0;

function check(label, fn) {
  fn();
  passed++;
  console.log(`PASS: ${label}`);
}

// 1. Graph size, adjacency order (Section 4.3), and validateGraph()
check("12 places, 17 roads, and validateGraph() passes", () => {
  assert.strictEqual(Object.keys(PLACES).length, 12);
  assert.strictEqual(ROADS.length, 17);
  assert.strictEqual(validateGraph(), true);

  const expectedOrder = {
    A: ["D", "E"],
    B: ["D", "F"],
    C: ["F", "H", "I"],
    D: ["A", "E", "L", "B"],
    E: ["A", "D", "F"],
    F: ["B", "E", "C", "G"],
    G: ["F", "H", "K"],
    H: ["C", "G", "I", "J"],
    I: ["H", "C", "J", "K"],
    J: ["I", "H"],
    K: ["G", "I"],
    L: ["D"]
  };

  for (const [node, neighbors] of Object.entries(expectedOrder)) {
    const actual = ADJACENCY[node].map((e) => e.to);
    assert.deepStrictEqual(actual, neighbors, `Adjacency order mismatch for ${node}`);
  }
});

// 2. Heuristic table check (Section 5.1)
check("Haversine heuristic values match Section 5.1 to 1 decimal place", () => {
  const expectedH = {
    A: { J: "15.7", K: "16.3", L: "3.4" },
    B: { J: "15.3", K: "13.7", L: "2.6" },
    C: { J: "10.4", K: "8.9",  L: "7.8" },
    D: { J: "14.6", K: "14.4", L: "3.1" },
    E: { J: "13.4", K: "13.5", L: "4.2" },
    F: { J: "13.7", K: "11.8", L: "4.6" },
    G: { J: "12.5", K: "9.3",  L: "7.1" },
    H: { J: "9.2",  K: "7.1",  L: "9.6" },
    I: { J: "7.5",  K: "5.6",  L: "11.6" },
    J: { J: "0.0",  K: "9.0",  L: "17.6" },
    K: { J: "9.0",  K: "0.0",  L: "16.4" },
    L: { J: "17.6", K: "16.4", L: "0.0" }
  };

  for (const placeId of Object.keys(expectedH)) {
    for (const goalId of ["J", "K", "L"]) {
      const actual = haversineKm(placeId, goalId).toFixed(1);
      assert.strictEqual(
        actual,
        expectedH[placeId][goalId],
        `h(${placeId} -> ${goalId}) expected ${expectedH[placeId][goalId]}, got ${actual}`
      );
    }
  }
});

// 3. Initial frontier and first Step behavior
check("Initial state seeds start node and first Step expands it", () => {
  const state = createSearchState("A", "J", "A*");
  assert.strictEqual(state.currentCost, 0);
  assert.strictEqual(state.currentNode, null);
  assert.strictEqual(state.frontier.length, 1);
  assert.strictEqual(state.frontier[0].node, "A");
  assert.strictEqual(state.frontier[0].parent, null);
  assert.strictEqual(state.frontier[0].g, 0);
  assert.strictEqual(pickIndex(state.frontier, "A*"), 0);

  stepSearch(state);
  assert.strictEqual(state.currentNode, "A");
  assert.strictEqual(state.currentCost, 0);
  assert.deepStrictEqual(state.explored, ["A"]);
  assert.deepStrictEqual(
    state.frontier.map((e) => e.node),
    ["D", "E"]
  );
});

// 4. Case 1: Civil Hospital (A) to Sohrab Goth (J) — Section 7
check("Case 1 (A -> J) matches Section 7 for all 5 algorithms", () => {
  const expected = {
    BFS:    { route: "A-E-F-C-H-J",   cost: "28.3", expanded: 12 },
    DFS:    { route: "A-E-F-G-K-I-J", cost: "40.1", expanded: 7 },
    UCS:    { route: "A-E-F-C-H-I-J", cost: "26.4", expanded: 12 },
    Greedy: { route: "A-E-F-C-I-J",   cost: "26.6", expanded: 6 },
    "A*":   { route: "A-E-F-C-H-I-J", cost: "26.4", expanded: 11 }
  };

  for (const algo of ALGORITHMS) {
    const res = runSearch("A", "J", algo);
    assert.strictEqual(res.status, "found");
    assert.strictEqual(res.route.join("-"), expected[algo].route, `Case 1 route (${algo})`);
    assert.strictEqual(res.totalCost.toFixed(1), expected[algo].cost, `Case 1 cost (${algo})`);
    assert.strictEqual(res.explored.length, expected[algo].expanded, `Case 1 expanded (${algo})`);
    assert.strictEqual(res.optimalCost.toFixed(1), "26.4", `Case 1 optimalCost (${algo})`);
  }
});

// 5. Case 2: JPMC (B) to Malir Halt (K) — Section 7
check("Case 2 (B -> K) matches Section 7 for all 5 algorithms", () => {
  const expected = {
    BFS:    { route: "B-F-G-K",   cost: "17.7", expanded: 11 },
    DFS:    { route: "B-F-G-K",   cost: "17.7", expanded: 4 },
    UCS:    { route: "B-F-G-K",   cost: "17.7", expanded: 11 },
    Greedy: { route: "B-F-C-I-K", cost: "19.2", expanded: 5 },
    "A*":   { route: "B-F-G-K",   cost: "17.7", expanded: 8 }
  };

  for (const algo of ALGORITHMS) {
    const res = runSearch("B", "K", algo);
    assert.strictEqual(res.status, "found");
    assert.strictEqual(res.route.join("-"), expected[algo].route, `Case 2 route (${algo})`);
    assert.strictEqual(res.totalCost.toFixed(1), expected[algo].cost, `Case 2 cost (${algo})`);
    assert.strictEqual(res.explored.length, expected[algo].expanded, `Case 2 expanded (${algo})`);
    assert.strictEqual(res.optimalCost.toFixed(1), "17.7", `Case 2 optimalCost (${algo})`);
  }
});

// 6. All 9 trips summary (3 hospitals x 3 accident sites) — Section 7
check("All 9 trips summary matches Section 7", () => {
  const hospitals = ["A", "B", "C"];
  const accidents = ["J", "K", "L"];
  const expectedSummary = {
    BFS:    { shortestCount: 5, avgNodes: "9.4",  avgExtraKm: "0.66" },
    DFS:    { shortestCount: 2, avgNodes: "7.2",  avgExtraKm: "10.53" },
    UCS:    { shortestCount: 9, avgNodes: "10.0", avgExtraKm: "0.00" },
    Greedy: { shortestCount: 3, avgNodes: "4.3",  avgExtraKm: "0.42" },
    "A*":   { shortestCount: 9, avgNodes: "6.8",  avgExtraKm: "0.00" }
  };

  for (const algo of ALGORITHMS) {
    let shortestCount = 0;
    let totalNodes = 0;
    let totalExtra = 0;

    for (const h of hospitals) {
      for (const g of accidents) {
        const res = runSearch(h, g, algo);
        const extra = res.totalCost - res.optimalCost;
        if (Math.abs(extra) < 1e-6) {
          shortestCount++;
        }
        totalNodes += res.explored.length;
        totalExtra += extra;
      }
    }

    const avgNodes = (totalNodes / 9).toFixed(1);
    const avgExtraKm = (totalExtra / 9).toFixed(2);
    console.log(
      `  Summary ${algo.padEnd(6)} -> Shortest: ${shortestCount}/9, Avg nodes: ${avgNodes}, Avg extra km: ${avgExtraKm}`
    );

    assert.strictEqual(shortestCount, expectedSummary[algo].shortestCount, `Shortest count (${algo})`);
    assert.strictEqual(avgNodes, expectedSummary[algo].avgNodes, `Avg nodes (${algo})`);
    assert.strictEqual(avgExtraKm, expectedSummary[algo].avgExtraKm, `Avg extra km (${algo})`);
  }
});

console.log(`\nAll ${passed} Milestone 1 checks passed.`);
