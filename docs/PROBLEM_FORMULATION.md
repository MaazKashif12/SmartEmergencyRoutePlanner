PROBLEM FORMULATION, STATE SPACE AND HEURISTIC
Ambulance Route Simulator: Karachi Emergency Ambulance Routing

Course     : Artificial Intelligence (Lab)
Instructor : [Sir's name]
Team       : [Member 1], [Member 2], [Member 3], [Member 4], [Member 5]
Date       : [Date]

==================================================================
1. PROBLEM STATEMENT
==================================================================
An ambulance starts at a hospital in Karachi. An accident has been
reported at another place in the city. The ambulance must reach the
accident site by the shortest road route.

We model the city as a small road network and solve the task with five
search algorithms: BFS, DFS, UCS, Greedy Best-First and A*. A web
simulator shows each algorithm step by step, so their behaviour can be
compared on exactly the same problem.

Roman Urdu: Hospital se accident ki jagah tak sabse kam km wala rasta
dhoondhna hai. Isay "search problem" bana kar 5 algorithms se solve
karte hain aur simulator mein dekhte hain ke kaun kaise sochta hai.

==================================================================
2. TASK ENVIRONMENT (PEAS)
==================================================================
Performance : Route cost in km (lower is better).
              Search effort = number of nodes expanded.
Environment : 12 places in Karachi (3 hospitals, 6 junctions, 3 accident
              sites) joined by 17 two-way roads.
Actuators   : Drive along a road to a neighbouring place.
Sensors     : Current location, the roads at that place with their km,
              and the coordinates of every place.

Agent type  : Goal-based (problem-solving) agent. It plans the whole
              route first, then follows it.

Environment properties:
  Fully observable : yes, the agent knows the whole map.
  Single agent     : yes, one ambulance.
  Deterministic    : yes, a move always reaches the intended place.
  Static           : yes, traffic and road closures are ignored.
  Discrete         : yes, a finite set of places and roads.
  Sequential       : yes, the route is a sequence of moves.

==================================================================
3. PROBLEM FORMULATION (the 5 components)
==================================================================
State         : The ambulance's current place, one of 12 (A to L).
Initial state : The hospital chosen by the user.   e.g. A (Civil Hospital)
Actions       : ACTIONS(s) = drive to any place joined to s by a road.
                e.g. ACTIONS(D Saddar) = {Go(A), Go(E), Go(L), Go(B)}
Transition    : RESULT(s, Go(x)) = x
                e.g. RESULT(D, Go(E)) = E
Goal test     : Is the current place the accident site chosen by the user?
                e.g. state == J (Sohrab Goth)
Path cost     : Sum of the km of the roads used.
Step cost     : c(s, Go(x), x) = km of road s-x.   e.g. c(D, Go(E), E) = 1.5

Solution : a sequence of places from the initial state to the goal.
Optimal  : the solution with the lowest path cost.

Roman Urdu: State = ambulance abhi kahan hai. Action = agle place par
jana. Goal = accident ki jagah. Cost = total km.

==================================================================
4. STATE SPACE REPRESENTATION
==================================================================
The state space is a graph.
  Node        = a state (a place)
  Edge        = an action (a road)
  Edge weight = the step cost (km)

4.1 States (12)
  ID  Place               Role               Latitude   Longitude
  A   Civil Hospital      hospital (start)   24.8600    67.0100
  B   JPMC                hospital (start)   24.8514    67.0476
  C   Aga Khan Hospital   hospital (start)   24.8917    67.0746
  D   Saddar              junction           24.8625    67.0308
  E   Numaish             junction           24.8725    67.0339
  F   Nursery             junction           24.8636    67.0615
  G   Karsaz              junction           24.8727    67.0861
  H   Nipa                junction           24.9022    67.0881
  I   Gulshan Chowrangi   junction           24.9189    67.0970
  J   Sohrab Goth         accident (goal)    24.9850    67.0820
  K   Malir Halt          accident (goal)    24.9330    67.1500
  L   Teen Talwar         accident (goal)    24.8346    67.0292
  (Coordinates are approximate.)

4.2 Roads (17 two-way roads, distance in km)
  A-D 2.9    A-E 3.9    D-E 1.5    D-L 3.9    D-B 2.8    B-F 2.4
  E-F 4.0    F-C 4.4    F-G 3.2    C-H 2.2    G-H 4.1    G-K 12.1
  H-I 2.5    C-I 4.9    I-J 9.4    I-K 7.5    H-J 13.8

4.3 Adjacency list (the form stored in the program)
  A -> D(2.9), E(3.9)
  B -> D(2.8), F(2.4)
  C -> F(4.4), H(2.2), I(4.9)
  D -> A(2.9), E(1.5), L(3.9), B(2.8)
  E -> A(3.9), D(1.5), F(4.0)
  F -> B(2.4), E(4.0), C(4.4), G(3.2)
  G -> F(3.2), H(4.1), K(12.1)
  H -> C(2.2), G(4.1), I(2.5), J(13.8)
  I -> H(2.5), C(4.9), J(9.4), K(7.5)
  J -> I(9.4), H(13.8)
  K -> G(12.1), I(7.5)
  L -> D(3.9)

4.4 Properties of the graph
  States: 12   Roads: 17   Actions (one per direction): 34
  Connected: yes, every place can be reached from every other place.
  Cycles: yes, so the search must remember explored places
          (graph search with an explored list).
  Branching factor: average 2.83, maximum 4 (D, F, H, I).
  Each road is 1.19 to 1.50 times its straight-line length
  (estimated distances, see Section 9).

==================================================================
5. HEURISTIC STATE SPACE
==================================================================
Heuristic h(n) = straight-line distance in km from place n to the goal.

Idea first: if there were no roads and the ambulance could fly in a
straight line, how far is the goal? Example: Civil Hospital to Sohrab Goth
is 15.7 km in a straight line, while the shortest road route is
26.4 km. The estimate is never more than the real cost.

Formula (Haversine, from latitude and longitude, in radians):
  a = sin^2((lat2 - lat1)/2) + cos(lat1) * cos(lat2) * sin^2((lng2 - lng1)/2)
  d = 2 * R * asin( sqrt(a) )        R = 6371 km (Earth radius)

Three values used by the algorithms:
  g(n) = real cost from the start to n (km of the roads used so far)
  h(n) = estimated cost from n to the goal (straight line)
  f(n) = g(n) + h(n)   (A* uses this)

Roman Urdu: h = "seedhi line mein goal kitna door hai" ka andaza.
g = ab tak asal kitne km chale. f = dono ka jod.

5.1 Heuristic values h(n) in km, for each possible goal
  ID  Place               to J     to K     to L
  A   Civil Hospital      15.7     16.3     3.4
  B   JPMC                15.3     13.7     2.6
  C   Aga Khan Hospital   10.4     8.9      7.8
  D   Saddar              14.6     14.4     3.1
  E   Numaish             13.4     13.5     4.2
  F   Nursery             13.7     11.8     4.6
  G   Karsaz              12.5     9.3      7.1
  H   Nipa                9.2      7.1      9.6
  I   Gulshan Chowrangi   7.5      5.6      11.6
  J   Sohrab Goth         0.0      9.0      17.6
  K   Malir Halt          9.0      0.0      16.4
  L   Teen Talwar         17.6     16.4     0.0

5.2 Admissible and consistent
Admissible: h(n) never overestimates the true cheapest cost to the goal.
  1. Every road is at least as long as the straight line between its two
     ends. The code checks this: validateGraph() passes for all 17 roads.
  2. Any route from n to the goal is a chain of roads. By the triangle
     inequality, the straight-line distance from n to the goal is never
     more than the total straight-line length of that chain.
  3. So every route costs at least h(n).
Consistent (stronger): h(n) <= c(n, n') + h(n') for every road n-n'.
  This also follows from the triangle inequality. It means f(n) never
  decreases along a path, so A* with an explored list stays optimal.
Rule for the team: if a road's km is ever edited, it must stay at least
the straight-line distance of its two ends.

Roman Urdu: Heuristic "optimistic" hai. Asal rasta hamesha andaze se
lamba ya barabar hota hai, is liye A* ko optimal route milta rehta hai.

==================================================================
6. SEARCH ALGORITHMS ON THIS FORMULATION
==================================================================
All five algorithms use the same loop. Only one decision differs:
which entry of the frontier is expanded next.

  Algorithm  Expands next            Uses g  Uses h  Shortest km?
  BFS        oldest entry (queue)    no      no      No (fewest roads)
  DFS        newest entry (stack)    no      no      No
  UCS        smallest g              yes     no      Yes
  Greedy     smallest h              no      yes     No
  A*         smallest f = g + h      yes     yes     Yes (h admissible)

General properties (b = branching factor, d = depth of the shallowest
goal, m = maximum depth, C* = optimal cost, e = smallest step cost):
  Algorithm  Complete   Optimal                      Time (worst)     Space (worst)
  BFS        Yes        Only if all costs are equal  O(b^d)           O(b^d)
  DFS        Yes*       No                           O(b^m)           O(b*m)
  UCS        Yes        Yes                          O(b^(1+C*/e))    O(b^(1+C*/e))
  Greedy     Yes*       No                           O(b^m)           O(b^m)
  A*         Yes        Yes (h admissible)           exponential      all nodes
  * Yes on a finite graph when an explored list is used, as in our program.
Our graph has only 12 places, so every run expands at most 12 nodes.

How the formulation maps to the code:
  1. State = place ID. A frontier entry = {node, parent, g, h}.
  2. One function runs all five algorithms. Only pickIndex() changes.
  3. Graph search: the explored list stops the search going in circles.
  4. The goal test runs when a node is expanded (taken out of the
     frontier), not when it is added. This keeps UCS and A* optimal.
  5. If a place is reached by two routes, both entries wait in the
     frontier. Once the place is expanded, the other entry is removed.
  6. Ties: the first entry in the frontier wins. Neighbours are added in
     the order of the adjacency list (4.3), so DFS results depend on it.

==================================================================
7. RESULTS (from running the simulator)
==================================================================
Case 1
Civil Hospital (A) to Sohrab Goth (J). Shortest possible: 26.4 km
  Algorithm  Route            Cost (km)   Nodes expanded   Shortest?
  BFS        A-E-F-C-H-J      28.3        12               No (+1.9)
  DFS        A-E-F-G-K-I-J    40.1        7                No (+13.7)
  UCS        A-E-F-C-H-I-J    26.4        12               Yes
  Greedy     A-E-F-C-I-J      26.6        6                No (+0.2)
  A*         A-E-F-C-H-I-J    26.4        11               Yes

Case 2
JPMC (B) to Malir Halt (K). Shortest possible: 17.7 km
  Algorithm  Route            Cost (km)   Nodes expanded   Shortest?
  BFS        B-F-G-K          17.7        11               Yes
  DFS        B-F-G-K          17.7        4                Yes
  UCS        B-F-G-K          17.7        11               Yes
  Greedy     B-F-C-I-K        19.2        5                No (+1.5)
  A*         B-F-G-K          17.7        8                Yes

All 9 trips (3 hospitals x 3 accident sites):
  Algorithm  Shortest route found    Avg nodes       Avg extra km
  BFS        5 of 9 trips            9.4             0.66
  DFS        2 of 9 trips            7.2             10.53
  UCS        9 of 9 trips            10.0            0.00
  Greedy     3 of 9 trips            4.3             0.42
  A*         9 of 9 trips            6.8             0.00

==================================================================
8. KEY FINDINGS
==================================================================
1. UCS and A* found the shortest route in all 9 trips.
2. A* expanded 6.8 nodes on average against 10.0 for UCS (32% fewer).
   The heuristic saves work without losing optimality.
3. Greedy is the cheapest to run (4.3 nodes on average) but found the
   shortest route in only 3 of 9 trips, because it ignores g.
4. BFS minimises the number of roads, not km. It was shortest in 5 of 9.
5. DFS is unreliable: shortest in 2 of 9, and 10.5 km longer on average.
   Its good result in Case 2 comes from the order of the roads, not skill.
6. For an ambulance the shortest route matters most, so A* is the best
   choice here: optimal like UCS, with less search.

Roman Urdu: A* sabse behtar hai. UCS jitna optimal, lekin kam nodes
dekhta hai. Greedy tez hai magar aksar lamba rasta deta hai.

==================================================================
9. ASSUMPTIONS AND LIMITATIONS
==================================================================
1. Cost is distance only. Traffic, signals and road closures are ignored.
2. Coordinates are approximate and road km are estimates, not measured
   values. They can be replaced with Google Maps values. After any
   change, re-check Section 5.2 and re-run the results in Section 7.
3. The map drawing is a simplified layout for readability. The
   heuristic uses the real latitude and longitude.
4. 12 places are a simplified model of Karachi, not the full network.
5. One ambulance and one accident site per trip.

==================================================================
10. CONCLUSION
==================================================================
Formulating the problem with a state, actions, transitions, a goal test
and a path cost turns "find the best route" into a graph search. The
heuristic (straight-line distance) is admissible and consistent, so A*
finds the shortest route in every trip we tested while expanding fewer
nodes than UCS. The simulator makes these differences visible step by step.