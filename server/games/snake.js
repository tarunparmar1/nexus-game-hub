// ============================================================================
// CYBER SNAKE ARENA - Real-Time Multiplayer Snake Duel with Smart Bot
// ============================================================================

export const GRID_COLS = 32;
export const GRID_ROWS = 24;
export const ROUNDS_TO_WIN = 3;

export class SnakeDuelGame {
  constructor(roomCode, p1Id, p2Id, isBot = false) {
    this.roomCode = roomCode;
    this.players = { 1: p1Id, 2: p2Id };
    this.isBot = isBot;

    this.roundScores = { 1: 0, 2: 0 };
    this.winner = null;
    this.roundWinner = null;
    this.isPaused = false;

    this.resetRound();
  }

  resetRound() {
    // Snake 1 starts on left moving right
    this.snake1 = [
      { x: 6, y: 12 },
      { x: 5, y: 12 },
      { x: 4, y: 12 }
    ];
    this.dir1 = { x: 1, y: 0 };
    this.nextDir1 = { x: 1, y: 0 };

    // Snake 2 starts on right moving left
    this.snake2 = [
      { x: 25, y: 12 },
      { x: 26, y: 12 },
      { x: 27, y: 12 }
    ];
    this.dir2 = { x: -1, y: 0 };
    this.nextDir2 = { x: -1, y: 0 };

    this.spawnFood();
    this.roundWinner = null;
    this.isPaused = false;
  }

  spawnFood() {
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 100) {
      attempts++;
      const fx = Math.floor(Math.random() * (GRID_COLS - 2)) + 1;
      const fy = Math.floor(Math.random() * (GRID_ROWS - 2)) + 1;

      // Check collision with snakes
      const onS1 = this.snake1.some(s => s.x === fx && s.y === fy);
      const onS2 = this.snake2.some(s => s.x === fx && s.y === fy);

      if (!onS1 && !onS2) {
        this.food = { x: fx, y: fy, type: Math.random() < 0.2 ? 'bonus' : 'normal' };
        placed = true;
      }
    }
  }

  handleDirection(playerNum, dir) {
    // Prevent 180-degree instant reversal
    if (playerNum === 1) {
      if (dir.x !== 0 && this.dir1.x === 0) this.nextDir1 = { x: dir.x, y: 0 };
      if (dir.y !== 0 && this.dir1.y === 0) this.nextDir1 = { x: 0, y: dir.y };
    } else if (playerNum === 2) {
      if (dir.x !== 0 && this.dir2.x === 0) this.nextDir2 = { x: dir.x, y: 0 };
      if (dir.y !== 0 && this.dir2.y === 0) this.nextDir2 = { x: 0, y: dir.y };
    }
  }

  // Update tick (12-14 ticks/second)
  tick() {
    if (this.winner || this.isPaused) return;

    // Bot decision for player 2
    if (this.isBot) {
      this.updateBot();
    }

    this.dir1 = { ...this.nextDir1 };
    this.dir2 = { ...this.nextDir2 };

    const head1 = { x: this.snake1[0].x + this.dir1.x, y: this.snake1[0].y + this.dir1.y };
    const head2 = { x: this.snake2[0].x + this.dir2.x, y: this.snake2[0].y + this.dir2.y };

    let crash1 = false;
    let crash2 = false;

    // Check Wall Collisions
    if (head1.x < 0 || head1.x >= GRID_COLS || head1.y < 0 || head1.y >= GRID_ROWS) crash1 = true;
    if (head2.x < 0 || head2.x >= GRID_COLS || head2.y < 0 || head2.y >= GRID_ROWS) crash2 = true;

    // Check Self Collisions
    if (!crash1 && this.snake1.some(s => s.x === head1.x && s.y === head1.y)) crash1 = true;
    if (!crash2 && this.snake2.some(s => s.x === head2.x && s.y === head2.y)) crash2 = true;

    // Check Cross Snake Collisions
    if (!crash1 && this.snake2.some(s => s.x === head1.x && s.y === head1.y)) crash1 = true;
    if (!crash2 && this.snake1.some(s => s.x === head2.x && s.y === head2.y)) crash2 = true;

    // Head-on collision
    if (head1.x === head2.x && head1.y === head2.y) {
      crash1 = true;
      crash2 = true;
    }

    if (crash1 || crash2) {
      this.handleRoundCrash(crash1, crash2);
      return;
    }

    // Move Snake 1
    this.snake1.unshift(head1);
    if (head1.x === this.food.x && head1.y === this.food.y) {
      this.spawnFood();
    } else {
      this.snake1.pop();
    }

    // Move Snake 2
    this.snake2.unshift(head2);
    if (head2.x === this.food.x && head2.y === this.food.y) {
      this.spawnFood();
    } else {
      this.snake2.pop();
    }
  }

  handleRoundCrash(crash1, crash2) {
    this.isPaused = true;
    if (crash1 && crash2) {
      this.roundWinner = 'draw';
    } else if (crash1) {
      this.roundWinner = 2;
      this.roundScores[2]++;
    } else {
      this.roundWinner = 1;
      this.roundScores[1]++;
    }

    // Check if match over
    if (this.roundScores[1] >= ROUNDS_TO_WIN) {
      this.winner = 1;
    } else if (this.roundScores[2] >= ROUNDS_TO_WIN) {
      this.winner = 2;
    } else {
      // Auto-restart next round after 1.5s
      setTimeout(() => {
        if (!this.winner) {
          this.resetRound();
        }
      }, 1500);
    }
  }

  // Smart Pathfinding Snake Bot
  updateBot() {
    const head = this.snake2[0];
    const food = this.food;

    // Candidates: up, down, left, right
    const possibleMoves = [
      { x: 0, y: -1 }, // Up
      { x: 0, y: 1 },  // Down
      { x: -1, y: 0 }, // Left
      { x: 1, y: 0 }   // Right
    ];

    // Filter out 180 reverse
    const validMoves = possibleMoves.filter(m => !(m.x === -this.dir2.x && m.y === -this.dir2.y));

    // Score safe moves
    const safeMoves = validMoves.filter(m => {
      const nx = head.x + m.x;
      const ny = head.y + m.y;
      if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) return false;
      if (this.snake2.some(s => s.x === nx && s.y === ny)) return false;
      if (this.snake1.some(s => s.x === nx && s.y === ny)) return false;
      return true;
    });

    if (safeMoves.length === 0) return; // trapped

    // Sort safe moves by distance to food
    safeMoves.sort((a, b) => {
      const distA = Math.abs(head.x + a.x - food.x) + Math.abs(head.y + a.y - food.y);
      const distB = Math.abs(head.x + b.x - food.x) + Math.abs(head.y + b.y - food.y);
      return distA - distB;
    });

    this.nextDir2 = safeMoves[0];
  }

  getState() {
    return {
      roomCode: this.roomCode,
      snake1: this.snake1,
      snake2: this.snake2,
      food: this.food,
      roundScores: this.roundScores,
      roundWinner: this.roundWinner,
      winner: this.winner,
      isPaused: this.isPaused,
      isBot: this.isBot,
      gridCols: GRID_COLS,
      gridRows: GRID_ROWS,
      roundsToWin: ROUNDS_TO_WIN
    };
  }
}

