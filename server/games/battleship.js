// ============================================================================
// BATTLESHIP ENGINE - Tactical Fleet Combat with Fog-of-War & Hunt-Target AI
// ============================================================================

export const BOARD_SIZE = 10;
export const SHIP_TYPES = [
  { name: 'Carrier', size: 5, id: 'carrier' },
  { name: 'Battleship', size: 4, id: 'battleship' },
  { name: 'Cruiser', size: 3, id: 'cruiser' },
  { name: 'Submarine', size: 3, id: 'submarine' },
  { name: 'Destroyer', size: 2, id: 'destroyer' }
];

export class BattleshipGame {
  constructor(roomCode, p1Id, p2Id, isBot = false) {
    this.roomCode = roomCode;
    this.players = {
      1: p1Id,
      2: p2Id
    };
    this.isBot = isBot;
    this.phase = 'placement'; // 'placement' or 'battle' or 'ended'

    // Fleets & Boards
    this.fleet = {
      1: [], // [{ id, name, size, coords: [{r, c, hit: false}], sunk: false }]
      2: []
    };
    this.shots = {
      1: Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0)), // 0: unshot, 1: miss, 2: hit
      2: Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0))
    };
    this.ready = { 1: false, 2: false };
    this.currentTurn = 1;
    this.winner = null;
    this.lastShot = null;

    // Bot Hunt-and-Target Memory
    this.botTargetQueue = [];
    this.botHitsOnCurrentShip = [];

    if (this.isBot) {
      // Auto-place bot fleet immediately
      this.fleet[2] = this.generateRandomFleet();
      this.ready[2] = true;
    }
  }

  // Validate ship placement
  placeShips(playerNum, ships) {
    if (this.phase !== 'placement') {
      return { success: false, error: 'Cannot place ships after placement phase' };
    }

    if (!Array.isArray(ships) || ships.length !== SHIP_TYPES.length) {
      return { success: false, error: 'All 5 ships must be placed' };
    }

    const grid = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(false));
    const processedFleet = [];

    for (const shipDef of SHIP_TYPES) {
      const placed = ships.find(s => s.id === shipDef.id);
      if (!placed) return { success: false, error: `Missing ship ${shipDef.name}` };

      const { r, c, isHorizontal } = placed;
      const coords = [];

      for (let i = 0; i < shipDef.size; i++) {
        const cr = isHorizontal ? r : r + i;
        const cc = isHorizontal ? c + i : c;

        if (cr < 0 || cr >= BOARD_SIZE || cc < 0 || cc >= BOARD_SIZE) {
          return { success: false, error: `${shipDef.name} extends outside grid bounds` };
        }
        if (grid[cr][cc]) {
          return { success: false, error: 'Ships cannot overlap' };
        }
        grid[cr][cc] = true;
        coords.push({ r: cr, c: cc, hit: false });
      }

      processedFleet.push({
        id: shipDef.id,
        name: shipDef.name,
        size: shipDef.size,
        isHorizontal,
        r,
        c,
        coords,
        sunk: false
      });
    }

    this.fleet[playerNum] = processedFleet;
    this.ready[playerNum] = true;

    // Check if both ready
    if (this.ready[1] && this.ready[2]) {
      this.phase = 'battle';
    }

    return {
      success: true,
      ready: this.ready,
      phase: this.phase,
      fleet: processedFleet
    };
  }

  generateRandomFleet() {
    const grid = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(false));
    const fleet = [];

    for (const shipDef of SHIP_TYPES) {
      let placed = false;
      let attempts = 0;

      while (!placed && attempts < 200) {
        attempts++;
        const isHorizontal = Math.random() < 0.5;
        const maxR = isHorizontal ? BOARD_SIZE - 1 : BOARD_SIZE - shipDef.size;
        const maxC = isHorizontal ? BOARD_SIZE - shipDef.size : BOARD_SIZE - 1;
        const r = Math.floor(Math.random() * (maxR + 1));
        const c = Math.floor(Math.random() * (maxC + 1));

        // Check collision
        let collision = false;
        const coords = [];
        for (let i = 0; i < shipDef.size; i++) {
          const cr = isHorizontal ? r : r + i;
          const cc = isHorizontal ? c + i : c;
          if (grid[cr][cc]) {
            collision = true;
            break;
          }
          coords.push({ r: cr, c: cc, hit: false });
        }

        if (!collision) {
          for (const pt of coords) {
            grid[pt.r][pt.c] = true;
          }
          fleet.push({
            id: shipDef.id,
            name: shipDef.name,
            size: shipDef.size,
            isHorizontal,
            r,
            c,
            coords,
            sunk: false
          });
          placed = true;
        }
      }
    }

    return fleet;
  }

  // Fire a torpedo
  fireShot(playerNum, r, c) {
    if (this.phase !== 'battle') {
      return { success: false, error: 'Battle has not started or is over' };
    }

    if (this.currentTurn !== playerNum) {
      return { success: false, error: 'Not your turn' };
    }

    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
      return { success: false, error: 'Shot out of bounds' };
    }

    const opponentNum = playerNum === 1 ? 2 : 1;
    const opponentBoardShots = this.shots[playerNum]; // Shots player has taken on opponent

    if (opponentBoardShots[r][c] !== 0) {
      return { success: false, error: 'Cell has already been targeted' };
    }

    // Check hit
    let isHit = false;
    let sunkShip = null;
    const opponentFleet = this.fleet[opponentNum];

    for (const ship of opponentFleet) {
      const hitSegment = ship.coords.find(coord => coord.r === r && coord.c === c);
      if (hitSegment) {
        hitSegment.hit = true;
        isHit = true;
        // Check if full ship is sunk
        if (ship.coords.every(coord => coord.hit)) {
          ship.sunk = true;
          sunkShip = { id: ship.id, name: ship.name, size: ship.size, coords: ship.coords };
        }
        break;
      }
    }

    opponentBoardShots[r][c] = isHit ? 2 : 1;
    this.lastShot = { playerNum, r, c, isHit, sunkShip };

    // Check if all opponent ships are sunk
    const allSunk = opponentFleet.every(s => s.sunk);
    if (allSunk) {
      this.winner = playerNum;
      this.phase = 'ended';
    } else {
      // If player hits, they get another turn! (Battleship rule keeps turns dynamic, or alternate)
      // Standard: alternate turn unless you want hit streak
      this.currentTurn = opponentNum;
    }

    return {
      success: true,
      r,
      c,
      isHit,
      sunkShip,
      winner: this.winner,
      currentTurn: this.currentTurn,
      phase: this.phase
    };
  }

  // Smart Hunt-and-Target AI
  computeBotShot() {
    const shotsByBot = this.shots[2]; // shots taken by bot on player 1

    // 1. Process target queue if in Target mode
    while (this.botTargetQueue.length > 0) {
      const candidate = this.botTargetQueue.shift();
      if (shotsByBot[candidate.r][candidate.c] === 0) {
        return candidate;
      }
    }

    // 2. Parity / Checkerboard Hunt Mode (reduces search space by half)
    const untriedParity = [];
    const untriedOther = [];

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (shotsByBot[r][c] === 0) {
          if ((r + c) % 2 === 0) {
            untriedParity.push({ r, c });
          } else {
            untriedOther.push({ r, c });
          }
        }
      }
    }

    const pool = untriedParity.length > 0 ? untriedParity : untriedOther;
    if (pool.length === 0) return null;

    return pool[Math.floor(Math.random() * pool.length)];
  }

  updateBotMemory(r, c, isHit, sunkShip) {
    if (isHit && !sunkShip) {
      // Add orthogonal neighbors to target queue
      const neighbors = [
        { r: r - 1, c },
        { r: r + 1, c },
        { r, c: c - 1 },
        { r, c: c + 1 }
      ].filter(n => n.r >= 0 && n.r < BOARD_SIZE && n.c >= 0 && n.c < BOARD_SIZE && this.shots[2][n.r][n.c] === 0);

      this.botTargetQueue.push(...neighbors);
    } else if (sunkShip) {
      // Purge targets that belonged to the sunk ship cluster
      this.botTargetQueue = this.botTargetQueue.filter(
        pt => this.shots[2][pt.r][pt.c] === 0
      );
    }
  }

  // Fog-of-War view for client: each player only sees their fleet and their shots
  getClientState(playerNum) {
    const opponentNum = playerNum === 1 ? 2 : 1;
    return {
      roomCode: this.roomCode,
      phase: this.phase,
      currentTurn: this.currentTurn,
      winner: this.winner,
      myFleet: this.fleet[playerNum],
      myShots: this.shots[playerNum], // hits and misses I fired on opponent
      opponentShotsOnMe: this.shots[opponentNum], // shots fired by opponent at my grid
      ready: this.ready,
      lastShot: this.lastShot,
      isBot: this.isBot
    };
  }
}

