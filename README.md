🗺️ PathWise – Intelligent Mobility & Advanced Route Optimization Platform

Navigate Smarter. Optimize Better. Explore Without Limits.

PathWise is an advanced, interactive navigation and mobility optimization platform that integrates graph-based pathfinding algorithms, traffic-aware route computation, multi-modal transportation planning, and real-time geographical visualization. Designed with a focus on intelligent mobility, PathWise enables users to explore locations, compare alternative routes, customize navigation preferences, and analyze route optimization algorithms through an interactive mapping environment.

The platform combines Data Structures and Algorithms (DSA), geographical information systems (GIS), and modern web technologies to provide a comprehensive navigation experience.

---

Key Features

🗺️ 1. Advanced Interactive Map System
- Interactive geographical map powered by TomTom Maps SDK and MapLibre GL JS.
- Multiple map visualization styles:
  - Light Mode
  - Dark Mode
  - Satellite View
- Switchable 2D and 3D perspective.
- 3D building visualization where supported.
- Interactive geographical navigation and location markers.
- Zoom, rotation, bearing, and camera controls.

 🚦 2. Traffic-Aware Navigation
- Traffic flow and incident visualization using TomTom Traffic SDK modules when configured.
- Traffic congestion classification into low, moderate, heavy, and severe levels.
- Traffic-aware edge-weight calculation.
- Dynamic traffic penalties during route optimization.
- Bengaluru traffic hotspot modelling covering major corridors such as Silk Board, Outer Ring Road, Hebbal, Marathahalli, and Whitefield.
- Traffic overlay refresh and visualization.

🛣️ 3. Intelligent Route Optimization
Explore multiple route optimization profiles:
- Shortest Distance – minimizes geographical distance.
- Fastest Route – prioritizes estimated travel time.
- Less Traffic – penalizes congested corridors.
- Avoid Tolls – reduces toll-road usage.
- Fewer Turns – minimizes turning complexity.
- Balanced Routing – balances multiple routing parameters.
- Custom Optimization – allows users to configure individual cost weights.

🚶 4. Multi-Modal Mobility Support
PathWise supports four transportation modes:

- Driving – considers road conditions, traffic, tolls, and travel time.
- Walking – prioritizes pedestrian-friendly pathways and walking suitability.
- Cycling – evaluates cycle-friendly roads and cycling suitability.
- Public Transport – provides a simulated Bengaluru Metro and BMTC transportation network with stops, waiting times, and transfers.

 🔀 5. Alternative Route Generation
- Generates alternative navigation corridors.
- Applies edge-penalty-based route diversification.
- Evaluates path overlap to avoid duplicate alternatives.
- Reconstructs route geometry for geographical visualization.
- Integrates road-snapped route geometries through OSRM.

🧠 6. Algorithm Arena – Six Algorithm Benchmarking

PathWise includes an interactive algorithm comparison environment featuring:

1. Dijkstra's Algorithm
2. A* Search Algorithm
3. Bellman-Ford Algorithm
4. Greedy Best-First Search
5. Breadth-First Search (BFS)
6. Depth-First Search (DFS)

Compare algorithms using:
- Execution time.
- Nodes visited.
- Edges explored.
- Path distance.
- Number of path segments.
- Weighted route cost.
- Algorithm-specific performance metrics.

🔬 7. Interactive DSA Visualizer
- Step-by-step algorithm execution.
- Graph traversal visualization.
- Priority queue and heap operations.
- Queue and stack operations.
- Algorithm decision logs.
- Comparison of algorithm execution and performance.

📍 8. Location Search and Exploration
- Location autocomplete and destination selection.
- Curated Bengaluru geographical location database.
- TomTom Places Search integration.
- OpenStreetMap Photon geocoding fallback.
- Reverse geocoding for selected map coordinates.
- Location categories including colleges, hospitals, parks, shopping, food, landmarks, and transit stations.

 ❤️ 9. Personalized User Experience
- User registration and authentication.
- Personal profile management.
- Save and manage favourite locations.
- Save, rename, and delete navigation routes.
- Access previously saved destinations.
- Manage recently visited destinations.

---

🧠 Technical Architecture

PathWise follows a modular architecture consisting of:

| Layer | Responsibility |
|---|---|
| Presentation Layer | React-based user interface and navigation controls |
| Map Visualization Layer | TomTom Maps SDK and MapLibre GL JS |
| Graph Processing Layer | Graph representation and traversal |
| Optimization Engine | Shortest-path and weighted route computation |
| Traffic Evaluation Layer | Traffic severity and edge-cost adjustment |
| Geocoding Layer | Location search and reverse geocoding |
| Routing Integration Layer | OSRM and TomTom routing integration |
| Backend Layer | Express.js authentication and user data management |

⚙️ Route Optimization Methodology

The navigation network is represented using a weighted graph:

- Vertices (V): Geographical locations and intersections.
- Edges (E): Road segments and transportation connections.
- Edge Weights (W): Distance, travel time, turning complexity, and preference penalties.

The optimization engine calculates a composite edge cost using configurable parameters:

- Distance Weight
- Travel Time Weight
- Turn Penalty Weight
- Preference Weight

The system normalizes these parameters and evaluates each edge according to the selected mobility profile.

Dijkstra and A* are used for weighted route optimization, while BFS and DFS demonstrate unweighted traversal. Bellman-Ford supports negative-weight algorithm demonstrations, and Greedy Best-First Search provides heuristic-based traversal.

🛠️ Technology Stack

**Frontend**
- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- Lucide React
- Motion

Mapping and Geospatial Services
- TomTom Maps SDK
- MapLibre GL JS
- OSRM Routing API
- OpenStreetMap Photon API
- Esri Satellite Imagery fallback

Backend
- Node.js
- Express.js
- TypeScript

Algorithms and Data Structures
- Graphs
- Min-Heap
- Priority Queue
- BFS
- DFS
- Dijkstra
- A*
- Bellman-Ford
- Greedy Best-First Search

Development Tools
- Visual Studio Code
- Git
- GitHub
- npm / Bun

📂 Project Structure

```text
PathWise/
│
├── public/
│   ├── assets/
│   └── maplibre-gl-worker.mjs
│
├── server/
│   └── auth.ts
│
├── src/
│   ├── algorithms/
│   │   ├── AStar.ts
│   │   ├── AlternativeRoutes.ts
│   │   ├── BFS.ts
│   │   ├── BellmanFord.ts
│   │   ├── DFS.ts
│   │   ├── Dijkstra.ts
│   │   ├── Graph.ts
│   │   ├── GreedyBFS.ts
│   │   ├── MinHeap.ts
│   │   ├── Queue.ts
│   │   ├── PathReconstruction.ts
│   │   ├── algorithmBenchmark.ts
│   │   └── costFunction.ts
│   │
│   ├── components/
│   │   ├── auth/
│   │   ├── landing/
│   │   ├── MapView.tsx
│   │   ├── MapControls.tsx
│   │   ├── PreferencePanel.tsx
│   │   ├── RouteCard.tsx
│   │   └── TravelModeCards.tsx
│   │
│   ├── context/
│   ├── data/
│   ├── hooks/
│   ├── pages/
│   ├── services/
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
│
├── .env.example
├── package.json
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

 💻 Installation and Execution

Prerequisites
- Node.js
- npm
- Git
- Visual Studio Code

 1. Clone the Repository

```bash
git clone https://github.com/poojaannapureddy7-a11y/PathWise.git
```

2. Navigate to the Project

```bash
cd PathWise
```

3. Install Dependencies

```bash
npm install
```

 4. Configure Environment Variables

Create a `.env` file in the project root.

```env
SESSION_SECRET=your_secure_random_secret
VITE_TOMTOM_API_KEY=your_tomtom_api_key
GEMINI_API_KEY=your_gemini_api_key
```

Configure valid credentials for the services you intend to use. Keep `.env` private and never commit API keys to GitHub.

TomTom integration enables its configured map, traffic, search, and routing capabilities. The application also contains fallback map and location services.

5. Start the Application

```bash
npm run dev
```

6. Open in Browser

Open the local URL displayed in your terminal.

 🔮 Future Enhancements

- More extensive real-time traffic data integration.
- AI-assisted route recommendations.
- Advanced multi-objective optimization.
- Dynamic route recalculation.
- Improved accessibility-aware pathfinding.
- Expanded public transportation datasets.
- Live GPS-based navigation.
- Predictive traffic analysis using machine learning.
- Advanced geographical analytics.

🌍 Potential Applications

- Smart campus navigation.
- Urban mobility management.
- Intelligent transportation systems.
- Accessibility-oriented route planning.
- Multi-modal transportation planning.
- Smart city infrastructure.

👩‍💻 Developer

**Pooja Annapureddy**

GitHub: https://github.com/poojaannapureddy7-a11y

---

 PathWise

One Platform. Multiple Routes. Smarter Mobility.

An exploration of how graph algorithms, geospatial technologies, and intelligent optimization can transform modern navigation.
