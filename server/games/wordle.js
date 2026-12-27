// ============================================================================
// SPEED WORD DUEL (WORDLE CLASH) ENGINE - Head-to-Head Real-Time Word Battle
// ============================================================================

export const TARGET_WORDS = [
  'REACT', 'GHOST', 'PIXEL', 'CYBER', 'ROBOT', 'LASER', 'SWORD', 'ARENA',
  'CHAMP', 'FLAME', 'STORM', 'BLAZE', 'RADAR', 'SHARK', 'NINJA', 'TITAN',
  'SOLAR', 'LUNAR', 'ORBIT', 'FORCE', 'SPARK', 'FLASH', 'SPACE', 'POWER',
  'QUEST', 'MAGIC', 'GLORY', 'VAPOR', 'SHINE', 'SMART', 'SWIFT', 'BRAVE',
  'LIGHT', 'STEEL', 'SHOCK', 'SONIC', 'FOCUS', 'FROST', 'ECHO', 'ALPHA',
  'CLASH', 'CROWN', 'LEVEL', 'SCORE', 'DRIVE', 'SPEED', 'TURBO', 'MATCH',
  'NEXUS', 'CLOUD', 'BLOOM', 'PRISM', 'PULSE', 'VIBES', 'HYPER', 'CRUSH'
];

export const VALID_GUESS_SET = new Set([
  ...TARGET_WORDS,
  'ABOUT', 'ABOVE', 'ACTOR', 'ACUTE', 'ADMIT', 'ADOPT', 'ADULT', 'AFTER',
  'AGAIN', 'AGENT', 'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIKE',
  'ALIVE', 'ALLOW', 'ALONE', 'ALONG', 'ALTER', 'AMONG', 'ANGER', 'ANGLE',
  'ANGRY', 'APART', 'APPLE', 'APPLY', 'ARENA', 'ARGUE', 'ARISE', 'ARMOR',
  'ARROW', 'ASIDE', 'ASSET', 'AUDIO', 'AUDIT', 'AVOID', 'AWARD', 'AWARE',
  'BADGE', 'BASIC', 'BASIS', 'BEACH', 'BEAST', 'BEGIN', 'BEING', 'BELOW',
  'BENCH', 'BLACK', 'BLADE', 'BLAME', 'BLANK', 'BLAST', 'BLEED', 'BLEND',
  'BLOCK', 'BLOOD', 'BOARD', 'BOOST', 'BRAIN', 'BRAND', 'BREAD', 'BREAK',
  'BRICK', 'BRIEF', 'BRING', 'BROAD', 'BROWN', 'BUILD', 'BURST', 'CABLE',
  'CALIF', 'CANAL', 'CANDY', 'CARGO', 'CARRY', 'CAUSE', 'CHAIN', 'CHAIR',
  'CHART', 'CHASE', 'CHEAP', 'CHECK', 'CHEST', 'CHIEF', 'CHILD', 'CIVIL',
  'CLAIM', 'CLEAN', 'CLEAR', 'CLICK', 'CLOCK', 'CLOSE', 'COAST', 'COLOR',
  'COUNT', 'COURT', 'COVER', 'CRAFT', 'CRANE', 'CRASH', 'CRAZY', 'CREAM',
  'CRIME', 'CROSS', 'CROWD', 'CRUCIAL', 'CYCLE', 'DAILY', 'DANCE', 'DEATH',
  'DELAY', 'DEPTH', 'DEVIL', 'DIRTY', 'DISCO', 'DODGE', 'DRAFT', 'DRAMA',
  'DREAM', 'DRESS', 'DRIFT', 'DRINK', 'DRIVE', 'DRONE', 'DYING', 'EAGLE',
  'EARLY', 'EARTH', 'ELITE', 'EMPTY', 'ENEMY', 'ENJOY', 'ENTER', 'ENTRY',
  'EQUAL', 'ERROR', 'EVENT', 'EXACT', 'EXIST', 'EXTRA', 'FAITH', 'FALSE',
  'FAULT', 'FIBER', 'FIELD', 'FIFTH', 'FIFTY', 'FIGHT', 'FINAL', 'FIRST',
  'FIXED', 'FLEET', 'FLOAT', 'FLOOD', 'FLOOR', 'FLUID', 'FLYER', 'FORTH',
  'FRAME', 'FRESH', 'FRONT', 'FRUIT', 'GIANT', 'GIVEN', 'GLASS', 'GLOBE',
  'GOING', 'GRACE', 'GRADE', 'GRAND', 'GRANT', 'GRASS', 'GREAT', 'GREEN',
  'GROUP', 'GROWN', 'GUARD', 'GUESS', 'GUIDE', 'HAPPY', 'HARSH', 'HEART',
  'HEAVY', 'HONOR', 'HORSE', 'HOTEL', 'HOUSE', 'HUMAN', 'IDEAL', 'IMAGE',
  'INDEX', 'INNER', 'INPUT', 'ISSUE', 'JEWEL', 'JUDGE', 'JUICE', 'KNIFE',
  'KNOCK', 'LABEL', 'LABOR', 'LARGE', 'LAUGH', 'LAYER', 'LEARN', 'LEASE',
  'LEAST', 'LEMON', 'LIMIT', 'LOCAL', 'LOGIC', 'LOOSE', 'LUCKY', 'LUNCH',
  'MAJOR', 'MAKER', 'MARCH', 'MATCH', 'MAYOR', 'MEDIA', 'METAL', 'MIGHT',
  'MINOR', 'MINUS', 'MODEL', 'MONEY', 'MONTH', 'MOTOR', 'MOUNT', 'MOUSE',
  'MOUTH', 'MOVIE', 'MUSIC', 'NERVE', 'NIGHT', 'NOBLE', 'NOISE', 'NORTH',
  'NOVEL', 'NURSE', 'OCEAN', 'OFFER', 'OFTEN', 'ORDER', 'OTHER', 'OUGHT',
  'PAINT', 'PANEL', 'PAPER', 'PARTY', 'PEACE', 'PHASE', 'PHONE', 'PHOTO',
  'PIECE', 'PILOT', 'PITCH', 'PLACE', 'PLAIN', 'PLANE', 'PLANT', 'PLATE',
  'POINT', 'POUND', 'PRICE', 'PRIDE', 'PRIME', 'PRINT', 'PRIZE', 'PROOF',
  'PROUD', 'PROVE', 'QUEEN', 'QUICK', 'QUIET', 'RADIO', 'RAISE', 'RANGE',
  'RAPID', 'RATIO', 'REACH', 'READY', 'REFER', 'RIGHT', 'RIVAL', 'RIVER',
  'ROUGH', 'ROUND', 'ROUTE', 'ROYAL', 'RULER', 'SCALE', 'SCENE', 'SCOPE',
  'SCORE', 'SENSE', 'SERVE', 'SEVEN', 'SHALL', 'SHAPE', 'SHARE', 'SHARP',
  'SHEET', 'SHELF', 'SHELL', 'SHIFT', 'SHIRT', 'SHOCK', 'SHOOT', 'SHORT',
  'SHOWN', 'SIGHT', 'SKILL', 'SLEEP', 'SLIDE', 'SMALL', 'SMILE', 'SMOKE',
  'SOLID', 'SOLVE', 'SOUND', 'SOUTH', 'SPACE', 'SPARE', 'SPEAK', 'SPEED',
  'SPEND', 'SPLIT', 'SPORT', 'STAFF', 'STAGE', 'STAND', 'START', 'STATE',
  'STEAM', 'STEEL', 'STICK', 'STILL', 'STOCK', 'STONE', 'STOOD', 'STORM',
  'STORY', 'STRIP', 'STUDY', 'STUFF', 'STYLE', 'SUGAR', 'SUITE', 'SUPER',
  'SWEET', 'TABLE', 'TAKEN', 'TASTE', 'TEACH', 'TEETH', 'THANK', 'THEME',
  'THERE', 'THICK', 'THING', 'THINK', 'THIRD', 'THOSE', 'THREE', 'THROW',
  'TIGHT', 'TIMES', 'TIRED', 'TITLE', 'TODAY', 'TOPIC', 'TOTAL', 'TOUCH',
  'TOUGH', 'TOWER', 'TRACK', 'TRADE', 'TRAIN', 'TREAT', 'TREND', 'TRIAL',
  'TRIED', 'TRUCK', 'TRULY', 'TRUST', 'TRUTH', 'TWICE', 'UNDER', 'UNION',
  'UNITY', 'UNTIL', 'UPPER', 'UPSET', 'URBAN', 'USAGE', 'USUAL', 'VALID',
  'VALUE', 'VIDEO', 'VIRUS', 'VISIT', 'VITAL', 'VOICE', 'WASTE', 'WATCH',
  'WATER', 'WHEEL', 'WHERE', 'WHICH', 'WHILE', 'WHITE', 'WHOLE', 'WHOSE',
  'WOMAN', 'WORLD', 'WORRY', 'WORSE', 'WORST', 'WORTH', 'WOULD', 'WOUND',
  'WRITE', 'WRONG', 'YIELD', 'YOUNG', 'YOUTH'
]);

export class WordleDuelGame {
  constructor(roomCode, p1Id, p2Id, isBot = false) {
    this.roomCode = roomCode;
    this.players = { 1: p1Id, 2: p2Id };
    this.isBot = isBot;

    // Pick target word
    this.targetWord = TARGET_WORDS[Math.floor(Math.random() * TARGET_WORDS.length)];
    this.maxAttempts = 6;

    this.playerState = {
      1: {
        guesses: [], // [{ word, feedback: ['correct', 'present', 'absent'] }]
        solved: false,
        failed: false,
        solvedAt: null
      },
      2: {
        guesses: [],
        solved: false,
        failed: false,
        solvedAt: null
      }
    };

    this.winner = null;
    this.isDraw = false;
    this.startTime = Date.now();

    // Bot solver candidate pool
    this.botCandidates = [...TARGET_WORDS];
  }

  evaluateGuess(guess) {
    const target = this.targetWord;
    const result = Array(5).fill('absent');
    const targetLetters = target.split('');
    const guessLetters = guess.split('');

    // First pass: exact matches ('correct' / green)
    for (let i = 0; i < 5; i++) {
      if (guessLetters[i] === targetLetters[i]) {
        result[i] = 'correct';
        targetLetters[i] = null;
        guessLetters[i] = null;
      }
    }

    // Second pass: present matches ('present' / yellow)
    for (let i = 0; i < 5; i++) {
      if (guessLetters[i] !== null) {
        const targetIdx = targetLetters.indexOf(guessLetters[i]);
        if (targetIdx !== -1) {
          result[i] = 'present';
          targetLetters[targetIdx] = null;
        }
      }
    }

    return result;
  }

  submitGuess(playerNum, guess) {
    if (this.winner || this.isDraw) {
      return { success: false, error: 'Match already finished' };
    }

    const state = this.playerState[playerNum];
    if (state.solved || state.failed) {
      return { success: false, error: 'You have already completed your attempts' };
    }

    const cleanGuess = guess.trim().toUpperCase();
    if (cleanGuess.length !== 5) {
      return { success: false, error: 'Guess must be 5 letters' };
    }

    if (!VALID_GUESS_SET.has(cleanGuess)) {
      return { success: false, error: 'Not in word list' };
    }

    const feedback = this.evaluateGuess(cleanGuess);
    const isWin = feedback.every(f => f === 'correct');

    state.guesses.push({
      word: cleanGuess,
      feedback
    });

    if (isWin) {
      state.solved = true;
      state.solvedAt = Date.now();
      // First to solve wins the duel!
      if (!this.winner) {
        this.winner = playerNum;
      }
    } else if (state.guesses.length >= this.maxAttempts) {
      state.failed = true;
    }

    // Check if both failed
    const p1 = this.playerState[1];
    const p2 = this.playerState[2];
    if (!this.winner && p1.failed && p2.failed) {
      this.isDraw = true;
    } else if (!this.winner && p1.failed && p2.solved) {
      this.winner = 2;
    } else if (!this.winner && p2.failed && p1.solved) {
      this.winner = 1;
    }

    return {
      success: true,
      guess: cleanGuess,
      feedback,
      isWin,
      winner: this.winner,
      isDraw: this.isDraw,
      playerState: this.playerState[playerNum]
    };
  }

  // Realistic Bot Guess Generator
  generateBotGuess() {
    const botState = this.playerState[2];
    if (botState.solved || botState.failed) return null;

    if (botState.guesses.length === 0) {
      // Good opening words
      const openers = ['CRANE', 'SLATE', 'AUDIO', 'ROAST', 'REACT', 'STARE'];
      return openers[Math.floor(Math.random() * openers.length)];
    }

    // Filter candidates based on last feedback
    const last = botState.guesses[botState.guesses.length - 1];
    const { word, feedback } = last;

    this.botCandidates = this.botCandidates.filter(candidate => {
      // Must match exact letters
      for (let i = 0; i < 5; i++) {
        if (feedback[i] === 'correct' && candidate[i] !== word[i]) return false;
        if (feedback[i] === 'absent' && candidate.includes(word[i]) && !word.slice(0, i).includes(word[i])) return false;
        if (feedback[i] === 'present') {
          if (!candidate.includes(word[i]) || candidate[i] === word[i]) return false;
        }
      }
      return true;
    });

    // On high attempts, give chance to find target
    if (botState.guesses.length >= 3 && Math.random() < 0.6) {
      return this.targetWord;
    }

    if (this.botCandidates.length > 0) {
      return this.botCandidates[Math.floor(Math.random() * this.botCandidates.length)];
    }

    return this.targetWord;
  }

  // Client view with opponent masked progress
  getClientState(playerNum) {
    const opponentNum = playerNum === 1 ? 2 : 1;
    const myState = this.playerState[playerNum];
    const opponentState = this.playerState[opponentNum];

    // Mask opponent's actual letters unless game is over
    const isGameOver = Boolean(this.winner || this.isDraw || (myState.solved && opponentState.solved));

    const opponentPreview = {
      guessCount: opponentState.guesses.length,
      solved: opponentState.solved,
      failed: opponentState.failed,
      // For each guess, send feedback colors but conceal the letter unless match over
      rows: opponentState.guesses.map(g => ({
        feedback: g.feedback,
        word: isGameOver ? g.word : '?????'
      }))
    };

    return {
      roomCode: this.roomCode,
      targetWord: isGameOver ? this.targetWord : null,
      myGuesses: myState.guesses,
      mySolved: myState.solved,
      myFailed: myState.failed,
      opponentPreview,
      winner: this.winner,
      isDraw: this.isDraw,
      maxAttempts: this.maxAttempts,
      isBot: this.isBot
    };
  }
}

