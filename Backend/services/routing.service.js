/**
 * A* safe routing engine — elevation-aware pathfinding that avoids
 * flood zones and seeks high-ground shelters.
 *
 * Uses a navigation grid built from DEM elevation tiles + active hazard zones.
 */

const fs = require("fs");
const path = require("path");
const ElevationTile = require("../models/ElevationTile");
const HazardZone = require("../models/HazardZone");
const Shelter = require("../models/Shelter");
const { haversineKm, estimateWalkingMin } = require("../utils/geoUtils");
const { ROUTING, DEMO_REGION } = require("../config/constants");
const { isMongoConnected } = require("../config/db");

/**
 * Ray-casting point-in-polygon test.
 * pt: [lng, lat], vs: array of [lng, lat]
 */
function pointInPolygon(pt, vs) {
  const x = pt[0];
  const y = pt[1];
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i][0];
    const yi = vs[i][1];
    const xj = vs[j][0];
    const yj = vs[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Priority queue (min-heap) for A*.
 */
class MinHeap {
  constructor() {
    this.data = [];
  }

  push(item) {
    this.data.push(item);
    this._bubbleUp(this.data.length - 1);
  }

  pop() {
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0) {
      this.data[0] = last;
      this._sinkDown(0);
    }
    return top;
  }

  get size() {
    return this.data.length;
  }

  _bubbleUp(i) {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.data[i].f >= this.data[parent].f) break;
      [this.data[i], this.data[parent]] = [this.data[parent], this.data[i]];
      i = parent;
    }
  }

  _sinkDown(i) {
    const n = this.data.length;
    while (true) {
      let smallest = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && this.data[left].f < this.data[smallest].f) smallest = left;
      if (right < n && this.data[right].f < this.data[smallest].f) smallest = right;
      if (smallest === i) break;
      [this.data[i], this.data[smallest]] = [this.data[smallest], this.data[i]];
      i = smallest;
    }
  }
}

/**
 * Build a navigation grid from elevation data and hazard zones.
 */
function buildGrid(elevationGrid, gridSize, hazardCells) {
  const grid = [];
  for (let r = 0; r < gridSize.rows; r++) {
    grid[r] = [];
    for (let c = 0; c < gridSize.cols; c++) {
      const elev = elevationGrid[r]?.[c] ?? 220;
      const isFlooded = hazardCells.has(`${r},${c}`);
      grid[r][c] = {
        elevation: elev,
        isFlooded,
        walkable: true,
      };
    }
  }
  return grid;
}

/**
 * Convert lat/lng to grid row/col.
 */
function latLngToCell(lat, lng, bounds, gridSize) {
  const { minLat, maxLat, minLng, maxLng } = bounds;
  const row = Math.floor(
    ((maxLat - lat) / (maxLat - minLat)) * (gridSize.rows - 1)
  );
  const col = Math.floor(
    ((lng - minLng) / (maxLng - minLng)) * (gridSize.cols - 1)
  );
  return {
    row: Math.max(0, Math.min(gridSize.rows - 1, row)),
    col: Math.max(0, Math.min(gridSize.cols - 1, col)),
  };
}

/**
 * Convert grid row/col back to lat/lng.
 */
function cellToLatLng(row, col, bounds, gridSize) {
  const { minLat, maxLat, minLng, maxLng } = bounds;
  const lat = maxLat - (row / (gridSize.rows - 1)) * (maxLat - minLat);
  const lng = minLng + (col / (gridSize.cols - 1)) * (maxLng - minLng);
  return { lat, lng };
}

/**
 * A* pathfinding with elevation-aware cost function.
 */
function astar(grid, start, end, gridSize, bounds) {
  const { rows, cols } = gridSize;
  const openSet = new MinHeap();
  const cameFrom = new Map();
  const gScore = new Map();
  const key = (r, c) => `${r},${c}`;

  gScore.set(key(start.row, start.col), 0);
  openSet.push({
    row: start.row,
    col: start.col,
    f: heuristic(start, end),
  });

  // 8-directional movement
  const dirs = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 1], [1, -1], [1, 1],
  ];

  while (openSet.size > 0) {
    const current = openSet.pop();
    const { row: cr, col: cc } = current;

    if (cr === end.row && cc === end.col) {
      return reconstructPath(cameFrom, end, bounds, gridSize, grid);
    }

    for (const [dr, dc] of dirs) {
      const nr = cr + dr;
      const nc = cc + dc;

      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (!grid[nr][nc].walkable) continue;

      const isDiagonal = dr !== 0 && dc !== 0;
      let moveCost = isDiagonal ? 1.414 : 1.0;

      // Heavy penalty for flooded cells so A* seeks dry high ground
      if (grid[nr][nc].isFlooded) {
        moveCost += 50.0;
      }

      // Elevation cost: penalize going downhill, reward going uphill
      const elevDiff = grid[nr][nc].elevation - grid[cr][cc].elevation;
      if (elevDiff > 0) {
        moveCost -= ROUTING.HIGH_GROUND_BONUS; // reward uphill
      } else if (grid[nr][nc].elevation < 215) {
        // Low-elevation penalty
        moveCost += ROUTING.LOW_ELEVATION_PENALTY;
      }

      const tentativeG = (gScore.get(key(cr, cc)) ?? Infinity) + moveCost;
      const nKey = key(nr, nc);

      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, { row: cr, col: cc });
        gScore.set(nKey, tentativeG);
        openSet.push({
          row: nr,
          col: nc,
          f: tentativeG + heuristic({ row: nr, col: nc }, end),
        });
      }
    }
  }

  return null; // No path found
}

function heuristic(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function reconstructPath(cameFrom, end, bounds, gridSize, grid) {
  const path = [];
  const elevationProfile = [];
  let current = end;
  const key = (r, c) => `${r},${c}`;

  while (current) {
    const { lat, lng } = cellToLatLng(current.row, current.col, bounds, gridSize);
    path.unshift([lng, lat]); // GeoJSON coordinate order
    elevationProfile.unshift(grid[current.row][current.col].elevation);
    current = cameFrom.get(key(current.row, current.col));
  }

  // Calculate total distance
  let totalDistanceM = 0;
  for (let i = 1; i < path.length; i++) {
    totalDistanceM +=
      haversineKm(path[i - 1][1], path[i - 1][0], path[i][1], path[i][0]) * 1000;
  }

  return {
    route: {
      type: "LineString",
      coordinates: path,
      distanceM: Math.round(totalDistanceM),
      estimatedWalkingMin: estimateWalkingMin(totalDistanceM),
      minElevationM: Math.min(...elevationProfile),
      maxElevationM: Math.max(...elevationProfile),
    },
    elevationProfile,
  };
}

/**
 * Compute a safe route from origin to destination (or nearest shelter).
 *
 * @param {Object} origin { lat, lng }
 * @param {Object|string} destination { lat, lng } or "nearest_shelter"
 * @param {Object} options { avoidFloodZones, preferHighGround }
 */
async function computeSafeRoute(origin, destination, options = {}) {
  const bounds = DEMO_REGION.bbox;

  // Load elevation grid
  let tile = null;
  if (isMongoConnected()) {
    try {
      tile = await ElevationTile.findOne({});
    } catch {
      // ignore
    }
  }

  if (!tile) {
    try {
      tile = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "../data/delhi-ncr/elevation-grid.json"),
          "utf-8"
        )
      );
    } catch {
      // ignore
    }
  }

  if (!tile) {
    throw new Error("No elevation data available. Run the seed script first.");
  }

  const gridSize = tile.gridSize;

  // Load hazard zones and mark flooded cells
  const hazardCells = new Set();
  if (options.avoidFloodZones !== false) {
    let hazards = [];
    if (isMongoConnected()) {
      try {
        hazards = await HazardZone.find({ isActive: true });
      } catch {
        // ignore
      }
    }

    if (!hazards || hazards.length === 0) {
      try {
        hazards = JSON.parse(
          fs.readFileSync(
            path.join(__dirname, "../data/delhi-ncr/hazard-zones.json"),
            "utf-8"
          )
        );
      } catch {
        hazards = [];
      }
    }

    for (const hz of hazards) {
      if (hz.geometry && hz.geometry.coordinates) {
        const coords = hz.geometry.coordinates[0]; // outer ring
        if (coords) {
          for (let r = 0; r < gridSize.rows; r++) {
            for (let c = 0; c < gridSize.cols; c++) {
              const pt = cellToLatLng(r, c, bounds, gridSize);
              if (pointInPolygon([pt.lng, pt.lat], coords)) {
                hazardCells.add(`${r},${c}`);
              }
            }
          }
        }
      }
    }
  }

  const grid = buildGrid(tile.elevationGrid, gridSize, hazardCells);

  // Resolve destination
  let destCoords;
  let destShelter = null;

  if (destination === "nearest_shelter") {
    let shelter = null;
    if (isMongoConnected()) {
      try {
        shelter = await Shelter.findOne({
          isActive: true,
          location: {
            $near: {
              $geometry: {
                type: "Point",
                coordinates: [origin.lng, origin.lat],
              },
              $maxDistance: 15000, // 15km
            },
          },
        });
      } catch {
        // ignore
      }
    }

    if (!shelter) {
      // Fallback: find closest from shelters.json
      try {
        const shelters = JSON.parse(
          fs.readFileSync(
            path.join(__dirname, "../data/delhi-ncr/shelters.json"),
            "utf-8"
          )
        );
        let closest = null;
        let minDist = Infinity;
        for (const s of shelters) {
          const dist = haversineKm(
            origin.lat,
            origin.lng,
            s.location.lat,
            s.location.lng
          );
          if (dist < minDist) {
            minDist = dist;
            closest = s;
          }
        }
        if (closest) {
          shelter = {
            _id: closest.id,
            name: closest.name,
            elevationM: closest.elevationM,
            capacity: closest.capacity,
            type: closest.type,
            location: {
              coordinates: [closest.location.lng, closest.location.lat],
            },
          };
        }
      } catch {
        // ignore
      }
    }

    if (!shelter) {
      throw new Error("No active shelters found nearby");
    }

    destCoords = {
      lat: shelter.location.coordinates[1],
      lng: shelter.location.coordinates[0],
    };
    destShelter = {
      shelterId: shelter._id,
      name: shelter.name,
      elevationM: shelter.elevationM,
      capacity: shelter.capacity,
      type: shelter.type,
    };
  } else {
    destCoords = destination;
  }

  const startCell = latLngToCell(origin.lat, origin.lng, bounds, gridSize);
  const endCell = latLngToCell(destCoords.lat, destCoords.lng, bounds, gridSize);

  const result = astar(grid, startCell, endCell, gridSize, bounds);

  if (!result) {
    throw new Error(
      "No safe route found — all paths are blocked by hazard zones"
    );
  }

  return {
    ...result,
    destination: destShelter || destCoords,
    avoidsFloodZones: hazardCells.size > 0,
    gridCellsUsed: result.route.coordinates.length,
  };
}

module.exports = { computeSafeRoute };
