# Ambulance Route Simulator

## What this project is
A browser simulator that shows how BFS, DFS, UCS, Greedy Best-First and A*
find the shortest road route from a hospital to an accident site in Karachi.
It is an AI Lab group project.

## Stack and files (do not add anything else)
- Plain HTML, CSS and JavaScript. No frameworks, no build step, no npm
  packages, no external libraries (Google Fonts links are allowed).
- Exactly three files in the project root: index.html, style.css, script.js.
- A tests/ folder is allowed for terminal checks only.
- Must work by double-clicking index.html. No server.
- The map is drawn with SVG created from JavaScript.

## Source of truth
- docs/PROBLEM_FORMULATION.md holds the places, roads, coordinates, the
  heuristic and the expected results.
- Never change place data, road km or road order unless I ask.
  DFS results depend on the road order.

## Code rules
- ONE search function shared by all five algorithms. The only difference
  between them is a small function pickIndex() that chooses the next
  frontier entry.
- Graph search with an explored list. Goal test when a node is expanded,
  not when it is added.
- Heuristic h(n) = straight-line (Haversine) distance from lat/lng.
- validateGraph() must check every road km >= straight-line distance and
  log "Graph OK" or the failing road.
- Comments inside the code explain each step in simple English.
- UI text in simple English. The frontier table shows g, h and f.

## Working rules
- Plan first. Wait for my approval before writing code.
- Build one milestone at a time.
- After each milestone, run it and show proof (terminal output or a browser
  screenshot). Never say "it works" without running it.
- If the spec is unclear, ask. Do not guess.