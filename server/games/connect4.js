// ============================================================================
// CONNECT 4 ENGINE - Server Authoritative & Minimax Bot
// ============================================================================

export const ROWS = 6;
export const COLS = 7;

export class Connect4Game {
  constructor(roomCode, p1Id, p2Id, isBot = false, botDifficulty = 'medium') {
    this.roomCode = roomCode;
    this.players = {
      1: p1Id,
      2: p2Id
    };
    this.isBot = isBot;
    this.botDifficulty = botDifficulty;
    this.board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0)); // 0: empty, 1: p1, 2: p2
    this.currentTurn = 1; // 1 or 2
    this.winner = null; // null, 1, 2, or 'draw'
    this.winningLine = null; // [{r, c}, ...]
    this.moveHistory = [];
    this.lastMove = null;
  }

  getValidColumns() {
    const valid = [];
    for (let c = 0; c < COLS; c++) {
      if (this.board[0][c] === 0) {
        valid.push(c);
      }
    }
    return valid;
  }

  getLowestEmptyRow(col) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (this.board[r][col] === 0) {
        return r;
      }
    }
    return -1;
  }

  playMove(col, playerId) {
    if (this.winner) return { success: false, error: 'Game has already ended' };

    const expectedPlayerId = this.players[this.currentTurn];
    if (expectedPlayerId !== playerId) {
      return { success: false, error: 'Not your turn' };
    }

    if (col < 0 || col >= COLS) {
      return { success: false, error: 'Invalid column' };
    }

    const row = this.getLowestEmptyRow(col);
    if (row === -1) {
      return { success: false, error: 'Column is full' };
    }

    const playerNum = this.currentTurn;
    this.board[row][col] = playerNum;
    this.lastMove = { row, col, playerNum };
    this.moveHistory.push({ row, col, playerNum, playerId });

    // Check Win
    const winResult = this.checkWin(row, col, playerNum);
    if (winResult) {
      this.winner = playerNum;
      this.winningLine = winResult;
    } else if (this.getValidColumns().length === 0) {
      this.winner = 'draw';
    } else {
      this.currentTurn = this.currentTurn === 1 ? 2 : 1;
    }

    return {
      success: true,
      row,
      col,
      playerNum,
      winner: this.winner,
      winningLine: this.winningLine,
      currentTurn: this.currentTurn
    };
  }

  checkWin(r, c, p) {
    const directions = [
      [[0, 1], [0, -1]], // Horizontal
      [[1, 0], [-1, 0]], // Vertical
      [[1, 1], [-1, -1]], // Diagonal \
      [[1, -1], [-1, 1]]  // Diagonal /
    ];

    for (const [d1, d2] of directions) {
      const line = [{ r, c }];
      // Forward
      let nr = r + d1[0];
      let nc = c + d1[1];
      while (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && this.board[nr][nc] === p) {
        line.push({ r: nr, c: nc });
        nr += d1[0];
        nc += d1[1];
      }
      // Backward
      nr = r + d2[0];
      nc = c + d2[1];
      while (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && this.board[nr][nc] === p) {
        line.push({ r: nr, c: nc });
        nr += d2[0];
        nc += d2[1];
      }

      if (line.length >= 4) {
        return line;
      }
    }
    return null;
  }

  // Smart Minimax Bot AI
  computeBotMove() {
    const validCols = this.getValidColumns();
    if (validCols.length === 0) return null;

    const botPlayer = 2;
    const humanPlayer = 1;

    // 1. Immediate win check
    for (const c of validCols) {
      const r = this.getLowestEmptyRow(c);
      this.board[r][c] = botPlayer;
      const win = this.checkWin(r, c, botPlayer);
      this.board[r][c] = 0;
      if (win) return c;
    }

    // 2. Immediate block human win check
    for (const c of validCols) {
      const r = this.getLowestEmptyRow(c);
      this.board[r][c] = humanPlayer;
      const win = this.checkWin(r, c, humanPlayer);
      this.board[r][c] = 0;
      if (win) return c;
    }

    // If easy difficulty: some random chance
    if (this.botDifficulty === 'easy' && Math.random() < 0.35) {
      return validCols[Math.floor(Math.random() * validCols.length)];
    }

    // 3. Minimax with depth evaluation
    let bestScore = -Infinity;
    let bestCol = validCols[0];

    // Prefer center column
    const colOrder = [3, 2, 4, 1, 5, 0, 6].filter(c => validCols.includes(c));

    for (const c of colOrder) {
      const r = this.getLowestEmptyRow(c);
      this.board[r][c] = botPlayer;
      const score = this.minimax(this.board, 4, -Infinity, Infinity, false, botPlayer, humanPlayer);
      this.board[r][c] = 0;

      if (score > bestScore) {
        bestScore = score;
        bestCol = c;
      }
    }

    return bestCol;
  }

  minimax(board, depth, alpha, beta, isMaximizing, botPlayer, humanPlayer) {
    if (depth === 0) {
      return this.evaluateBoard(board, botPlayer, humanPlayer);
    }

    const validCols = [];
    for (let c = 0; c < COLS; c++) {
      if (board[0][c] === 0) validCols.push(c);
    }
    if (validCols.length === 0) return 0;

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const c of validCols) {
        const r = this.getLowestEmptyRow(c);
        board[r][c] = botPlayer;
        if (this.checkWin(r, c, botPlayer)) {
          board[r][c] = 0;
          return 1000 + depth;
        }
        const evalScore = this.minimax(board, depth - 1, alpha, beta, false, botPlayer, humanPlayer);
        board[r][c] = 0;
        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const c of validCols) {
        const r = this.getLowestEmptyRow(c);
        board[r][c] = humanPlayer;
        if (this.checkWin(r, c, humanPlayer)) {
          board[r][c] = 0;
          return -1000 - depth;
        }
        const evalScore = this.minimax(board, depth - 1, alpha, beta, true, botPlayer, humanPlayer);
        board[r][c] = 0;
        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  evaluateBoard(board, botPlayer, humanPlayer) {
    let score = 0;
    // Score center column heavily
    for (let r = 0; r < ROWS; r++) {
      if (board[r][3] === botPlayer) score += 4;
      else if (board[r][3] === humanPlayer) score -= 4;
    }
    return score;
  }

  getState() {
    return {
      roomCode: this.roomCode,
      board: this.board,
      currentTurn: this.currentTurn,
      winner: this.winner,
      winningLine: this.winningLine,
      lastMove: this.lastMove,
      players: this.players,
      isBot: this.isBot
    };
  }
}

