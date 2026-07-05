class Game {
  constructor() {
    this.state = 'menu'; // 'menu', 'countdown', 'playing', 'paused', 'gameover'
    this.isPaused = false;
    
    // Grid settings (will be set on reset)
    this.gridSize = 50;
    this.cellSize = 10;
    this.grid = [];
    this.nextGrid = [];
    
    // Core states
    this.playerCoreX = 0;
    this.playerCoreY = 0;
    this.playerAimAngle = -Math.PI / 4; // default points towards top-right
    this.isDraggingCore = false;
    this.keysPressed = {};
    
    this.playerBurstCooldown = 0;
    this.botBurstCooldown = 0;
    this.burstMaxCooldown = 6000; // 6 seconds in milliseconds
    
    // Active burst projectiles flying across the screen
    this.projectiles = [];
    
    // Match timer
    this.timer = 0; // seconds remaining
    this.timerInterval = null;
    this.matchSpeed = 'fast';
    this.totalDuration = 45;
    
    // Settings configuration
    this.difficulty = 'medium';
    this.botStyle = 'aggressive';
    this.skin = 'blue';
    this.theme = 'void';
    
    // Color bindings
    this.playerColor = '#00d2ff';
    this.playerColorRGB = '0, 210, 255';
    this.botColor = '#ff0055';
    this.botColorRGB = '255, 0, 85';

    // Stats
    this.playerPct = 0;
    this.botPct = 0;
    this.neutralPct = 100;
    
    // Animation frame handle
    this.lastTime = 0;
    this.frameId = null;
    
    // Sound setting
    this.soundMuted = false;
    
    // Bot agent
    this.bot = new BotAI(this);
    
    // Dynamic Power-Up Systems
    this.powerUps = []; // array of { x, y, type, rotAngle, bounceOffset }
    this.playerEffects = { speed: 0, overload: 0, freeze: 0, shield: 0 };
    this.botEffects = { speed: 0, overload: 0, freeze: 0, shield: 0 };
    this.powerUpSpawnTimer = 0; // ms tracker
    this.floatingTexts = []; // array of { x, y, text, life, maxLife, color }

    // Viewport resizing
    this.boardWidth = 0;
    this.boardHeight = 0;
  }

  init() {
    // Canvas bindings
    this.bgCanvas = document.getElementById('bg-canvas');
    this.inkCanvas = document.getElementById('ink-canvas');
    this.obstacleCanvas = document.getElementById('obstacle-canvas');
    this.uiCanvas = document.getElementById('ui-canvas');

    this.bgCtx = this.bgCanvas.getContext('2d');
    this.inkCtx = this.inkCanvas.getContext('2d');
    this.obsCtx = this.obstacleCanvas.getContext('2d');
    this.uiCtx = this.uiCanvas.getContext('2d');
    
    // Bind Event Listeners
    this.bindEvents();
    
    // Initial resize to center board
    this.resizeBoard();
    window.addEventListener('resize', () => this.resizeBoard());
    
    // Load UI Defaults
    this.loadSettingsFromDOM();
  }

  loadSettingsFromDOM() {
    // Read option row buttons
    const optionRows = document.querySelectorAll('.option-row');
    optionRows.forEach(row => {
      const setting = row.dataset.setting;
      const activeBtn = row.querySelector('.opt-btn.active');
      if (activeBtn) {
        this[setting] = activeBtn.dataset.value;
      }
      
      // Bind click handlers to settings buttons
      row.addEventListener('click', (e) => {
        const btn = e.target.closest('.opt-btn');
        if (!btn) return;
        
        row.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this[setting] = btn.dataset.value;
        
        audio.playHover();
        
        if (setting === 'skin') {
          this.applySkinColors();
        }
      });
    });

    this.applySkinColors();
  }

  applySkinColors() {
    const root = document.documentElement;
    
    // Skin matching logic
    switch (this.skin) {
      case 'blue':
        this.playerColor = '#00f0ff';
        this.playerColorRGB = '0, 240, 255';
        this.botColor = '#ff0055';
        this.botColorRGB = '255, 0, 85';
        break;
      case 'lava':
        this.playerColor = '#ff6a00';
        this.playerColorRGB = '255, 106, 0';
        this.botColor = '#00f0ff';
        this.botColorRGB = '0, 240, 255';
        break;
      case 'green':
        this.playerColor = '#adff2f';
        this.playerColorRGB = '173, 255, 47';
        this.botColor = '#ea00d9';
        this.botColorRGB = '234, 0, 217';
        break;
      case 'purple':
        this.playerColor = '#ea00d9';
        this.playerColorRGB = '234, 0, 217';
        this.botColor = '#ffb300';
        this.botColorRGB = '255, 179, 0';
        break;
    }

    // Set CSS variable updates
    root.style.setProperty('--player-color', this.playerColor);
    root.style.setProperty('--player-color-rgb', this.playerColorRGB);
    root.style.setProperty('--bot-color', this.botColor);
    root.style.setProperty('--bot-color-rgb', this.botColorRGB);
  }

  bindEvents() {
    // Play Match button
    document.getElementById('btn-play').addEventListener('click', (e) => {
      audio.playClick();
      // Add visual splash wipe transition
      document.body.classList.add('splash-wipe-active');
      setTimeout(() => {
        this.startCountdown();
      }, 400);
    });

    // Sound toggle
    const soundBtn = document.getElementById('btn-sound');
    soundBtn.addEventListener('click', () => {
      this.soundMuted = audio.toggleMute();
      document.getElementById('svg-sound-on').classList.toggle('hidden', this.soundMuted);
      document.getElementById('svg-sound-off').classList.toggle('hidden', !this.soundMuted);
      audio.playClick();
    });

    // Pause toggle
    document.getElementById('btn-pause').addEventListener('click', () => {
      this.togglePause();
    });

    // Pause screen options
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.togglePause();
    });
    
    document.getElementById('btn-quit').addEventListener('click', () => {
      this.isPaused = false;
      document.getElementById('pause-screen').classList.add('hidden');
      this.endMatch(true); // quit matches
    });

    // End screen options
    document.getElementById('btn-replay').addEventListener('click', () => {
      audio.playClick();
      document.body.classList.add('splash-wipe-active');
      setTimeout(() => {
        this.startCountdown();
      }, 400);
    });
    
    document.getElementById('btn-settings').addEventListener('click', () => {
      audio.playClick();
      this.state = 'menu';
      document.getElementById('end-screen').classList.add('hidden');
      document.getElementById('home-screen').classList.remove('hidden');
    });

    // Burst click
    document.getElementById('btn-burst').addEventListener('click', () => {
      if (this.playerBurstCooldown <= 0 && this.state === 'playing') {
        this.firePlayerBurst();
      }
    });

    // Keyboard inputs
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(e.code)) {
        if (this.state === 'playing') {
          e.preventDefault();
        }
      }
      this.keysPressed[e.code] = true;

      if (e.code === 'Space' && this.state === 'playing') {
        if (this.playerBurstCooldown <= 0) {
          this.firePlayerBurst();
        }
      }
      if (e.code === 'Escape' && this.state === 'playing') {
        this.togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysPressed[e.code] = false;
    });

    // Canvas Mouse/Touch handlers
    const board = document.getElementById('game-board');
    
    const handleStart = (clientX, clientY) => {
      if (this.state !== 'playing' || this.isPaused) return;
      if (this.playerEffects && this.playerEffects.freeze > 0) return;
      const rect = board.getBoundingClientRect();
      const clickX = ((clientX - rect.left) / rect.width) * this.boardWidth;
      const clickY = ((clientY - rect.top) / rect.height) * this.boardHeight;
      
      const gridX = clickX / this.cellSize;
      const gridY = clickY / this.cellSize;
      
      // Check if clicking within player core radius
      const d = Math.hypot(gridX - this.playerCoreX, gridY - this.playerCoreY);
      if (d < 3.5) {
        this.isDraggingCore = true;
      } else {
        // Tap to direct flow vector
        this.isDraggingCore = false;
        this.updateAimAngle(clickX, clickY);
      }
    };

    const handleMove = (clientX, clientY) => {
      if (this.state !== 'playing' || this.isPaused) return;
      if (this.playerEffects && this.playerEffects.freeze > 0) return;
      const rect = board.getBoundingClientRect();
      const clickX = ((clientX - rect.left) / rect.width) * this.boardWidth;
      const clickY = ((clientY - rect.top) / rect.height) * this.boardHeight;
      
      const gridX = Math.max(0, Math.min(this.gridSize - 1, clickX / this.cellSize));
      const gridY = Math.max(0, Math.min(this.gridSize - 1, clickY / this.cellSize));
      
      if (this.isDraggingCore) {
        // Trace path from current playerCore position to the drag target (gridX, gridY)
        // only moving as far as player-owned healthy tiles go
        const cx = this.playerCoreX;
        const cy = this.playerCoreY;
        const dx = gridX - cx;
        const dy = gridY - cy;
        const dist = Math.hypot(dx, dy);

        if (dist < 0.1) {
          // If movement is tiny, verify target cell directly
          const rx = Math.round(gridX);
          const ry = Math.round(gridY);
          const cell = this.grid[ry]?.[rx];
          if (cell && !cell.isObstacle && cell.owner === 'player' && cell.val > 0.15) {
            this.playerCoreX = gridX;
            this.playerCoreY = gridY;
          }
        } else {
          // Step along the line from current position to drag target
          const stepSize = 0.4; // grid cells per check step
          const stepsCount = Math.ceil(dist / stepSize);
          
          let lastValidX = cx;
          let lastValidY = cy;

          for (let i = 1; i <= stepsCount; i++) {
            const t = i / stepsCount;
            const ix = cx + dx * t;
            const iy = cy + dy * t;
            
            const rx = Math.round(ix);
            const ry = Math.round(iy);
            
            // Check grid bounds
            if (rx < 0 || rx >= this.gridSize || ry < 0 || ry >= this.gridSize) {
              break;
            }
            
            const cell = this.grid[ry][rx];
            // Must be owned by player, not a wall, and saturated enough to hold the core
            if (cell.isObstacle || cell.owner !== 'player' || cell.val <= 0.15) {
              break;
            }
            
            lastValidX = ix;
            lastValidY = iy;
          }

          this.playerCoreX = lastValidX;
          this.playerCoreY = lastValidY;
        }
      } else {
        this.updateAimAngle(clickX, clickY);
      }
    };

    const handleEnd = () => {
      this.isDraggingCore = false;
    };

    board.addEventListener('mousedown', (e) => handleStart(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => {
      if (e.buttons === 1) handleMove(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', handleEnd);

    // Touch event binders
    board.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (e.touches.length > 0) handleStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    board.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (e.touches.length > 0) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    board.addEventListener('touchend', (e) => {
      e.preventDefault();
      handleEnd();
    }, { passive: false });
  }

  resizeBoard() {
    const board = document.getElementById('game-board');
    const w = board.clientWidth;
    const h = board.clientHeight;
    
    this.boardWidth = w;
    this.boardHeight = h;

    // Sync all canvas dimensional resolutions to board size
    const canvases = [this.bgCanvas, this.inkCanvas, this.obstacleCanvas, this.uiCanvas];
    canvases.forEach(canvas => {
      canvas.width = w;
      canvas.height = h;
    });

    this.cellSize = w / this.gridSize;
    
    // Force redraw layout if playing
    if (this.state === 'playing') {
      this.drawBg();
      this.drawObstacles();
    }
  }

  updateAimAngle(clickX, clickY) {
    const corePX = (this.playerCoreX + 0.5) * this.cellSize;
    const corePY = (this.playerCoreY + 0.5) * this.cellSize;
    this.playerAimAngle = Math.atan2(clickY - corePY, clickX - corePX);
  }

  startCountdown() {
    this.state = 'countdown';
    this.isPaused = false;
    
    // UI elements update
    document.getElementById('home-screen').classList.add('hidden');
    document.getElementById('end-screen').classList.add('hidden');
    document.getElementById('pause-screen').classList.add('hidden');
    document.getElementById('gameplay-hud').classList.add('hidden');
    document.getElementById('viewport-container').classList.remove('hidden');
    
    document.getElementById('countdown-screen').classList.remove('hidden');
    document.body.classList.remove('splash-wipe-active');
    
    let cnt = 3;
    document.getElementById('countdown-number').innerText = cnt;
    audio.playCountdown(false);

    const interval = setInterval(() => {
      cnt--;
      if (cnt > 0) {
        document.getElementById('countdown-number').innerText = cnt;
        audio.playCountdown(false);
      } else if (cnt === 0) {
        document.getElementById('countdown-number').innerText = 'GO!';
        audio.playCountdown(true);
      } else {
        clearInterval(interval);
        document.getElementById('countdown-screen').classList.add('hidden');
        this.startMatch();
      }
    }, 1000);
  }

  startMatch() {
    this.state = 'playing';
    
    // HUD setup
    document.getElementById('gameplay-hud').classList.remove('hidden');
    
    // Set grid sizes depending on setting
    switch (this.size) {
      case 'small':
        this.gridSize = 40;
        this.totalDuration = 30;
        break;
      case 'medium':
        this.gridSize = 60;
        this.totalDuration = 45;
        break;
      case 'large':
        this.gridSize = 80;
        this.totalDuration = 60;
        break;
      case 'chaos':
        this.gridSize = 100;
        this.totalDuration = 75;
        break;
    }

    if (this.speed === 'fast') {
      this.totalDuration = Math.round(this.totalDuration * 0.7);
    } else if (this.speed === 'turbo') {
      this.totalDuration = Math.round(this.totalDuration * 0.45);
    }

    this.timer = this.totalDuration;
    this.timeElapsed = 0;
    this.playerBurstCooldown = 0;
    this.botBurstCooldown = 0;
    this.projectiles = [];
    this.keysPressed = {};
    
    // Reset powerups and active effects
    this.powerUps = [];
    this.playerEffects = { speed: 0, overload: 0, freeze: 0, shield: 0 };
    this.botEffects = { speed: 0, overload: 0, freeze: 0, shield: 0 };
    this.powerUpSpawnTimer = 4000; // first spawn 4 seconds in
    this.floatingTexts = [];
    
    fx.clear();
    
    // Setup HUD countdown clock
    this.updateClockHUD();

    this.initGrid();
    this.resizeBoard();
    
    // Launch audio synth loop
    audio.startMusic();
    audio.setMusicBPM(1.0);
    
    // Trigger tick-based timer
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      if (this.state === 'playing' && !this.isPaused) {
        this.timer--;
        this.updateClockHUD();
        
        // Dynamic music BPM pacing
        audio.setMusicBPM(this.timer / this.totalDuration);
        
        if (this.timer <= 0) {
          clearInterval(this.timerInterval);
          this.endMatch(false);
        } else if (this.timer <= 10) {
          audio.playCountdown(false); // Tick tone
        }
      }
    }, 1000);

    this.lastTime = performance.now();
    if (this.frameId) cancelAnimationFrame(this.frameId);
    this.frameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  initGrid() {
    this.grid = [];
    this.nextGrid = [];
    const size = this.gridSize;

    // Allocate 2D grid buffers
    for (let y = 0; y < size; y++) {
      this.grid.push([]);
      this.nextGrid.push([]);
      for (let x = 0; x < size; x++) {
        const cell = {
          owner: 'neutral',
          val: 0.0,
          isObstacle: false
        };
        this.grid[y].push(cell);
        this.nextGrid[y].push({ ...cell });
      }
    }

    // Set default core start positions
    this.playerCoreX = 3;
    this.playerCoreY = size - 4;
    
    this.botCoreX = size - 4;
    this.botCoreY = 3;

    // Seed default starter zones
    this.paintCellArea(this.playerCoreX, this.playerCoreY, 4, 'player', 1.0);
    this.paintCellArea(this.botCoreX, this.botCoreY, 4, 'bot', 1.0);

    // Initialize bot AI position
    this.bot.reset(this.botCoreX, this.botCoreY, this.difficulty, this.botStyle);

    // Generate static maps obstacles
    this.generateObstaclesConfig();
    
    // Render static backgrounds
    this.drawBg();
    this.drawObstacles();
  }

  paintCellArea(cx, cy, r, owner, val) {
    const size = this.gridSize;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) {
          const d = Math.hypot(dx, dy);
          if (d <= r) {
            this.grid[y][x].owner = owner;
            this.grid[y][x].val = Math.max(this.grid[y][x].val, val * (1 - d / (r + 1)));
          }
        }
      }
    }
  }

  generateObstaclesConfig() {
    const size = this.gridSize;
    const type = this.theme;

    // Keep safe core spawning circles free from obstacles
    const isSafe = (x, y) => {
      const dp = Math.hypot(x - this.playerCoreX, y - this.playerCoreY);
      const db = Math.hypot(x - this.botCoreX, y - this.botCoreY);
      return dp < 8 || db < 8;
    };

    if (type === 'void') {
      // 1. Minimal: One large circle island center
      const cx = size / 2;
      const cy = size / 2;
      const r = Math.round(size * 0.14);
      
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (isSafe(x, y)) continue;
          if (Math.hypot(x - cx, y - cy) <= r) {
            this.grid[y][x].isObstacle = true;
          }
        }
      }
    } 
    else if (type === 'grid') {
      // 2. Structured: Grid bars forming tactical blocks
      const step = Math.round(size * 0.22);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (isSafe(x, y)) continue;
          
          if ((x % step === 0 && y % step === 0) || 
              (x === Math.round(size / 2) && y > step && y < size - step) ||
              (y === Math.round(size / 2) && x > step && x < size - step)) {
            
            // Build block structures
            this.paintWallBlock(x, y, 2);
          }
        }
      }
    } 
    else if (type === 'paper') {
      // 3. Sketchy: Diagonal wavy lines
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (isSafe(x, y)) continue;
          
          // Draw thin diagonal walls
          if (Math.abs(x + y - size) < 2.5 && (x < size * 0.35 || x > size * 0.65)) {
            this.grid[y][x].isObstacle = true;
          }
          if (Math.abs(x - y) < 2 && x > size * 0.25 && x < size * 0.75) {
            this.grid[y][x].isObstacle = true;
          }
        }
      }
    } 
    else if (type === 'cyber') {
      // 4. Cyber layout: Chamber outlines
      const innerSize = Math.round(size * 0.2);
      const cx = size / 2;
      const cy = size / 2;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (isSafe(x, y)) continue;

          // Double box structure outline
          const dx = Math.abs(x - cx);
          const dy = Math.abs(y - cy);
          if ((dx === innerSize && dy <= innerSize) || (dy === innerSize && dx <= innerSize)) {
            // Leave gaps for corridors
            if (dx > 2 && dy > 2) {
              this.grid[y][x].isObstacle = true;
            }
          }
        }
      }
    }
  }

  paintWallBlock(cx, cy, r) {
    const size = this.gridSize;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) {
          this.grid[y][x].isObstacle = true;
        }
      }
    }
  }

  // --- BURST EVENTS ---
  firePlayerBurst() {
    this.playerBurstCooldown = this.burstMaxCooldown;
    audio.playBurstLaunch();

    // Spawn flying projectile target coordinates (aim direction)
    const angle = this.playerAimAngle;
    const spawnX = (this.playerCoreX + 0.5) * this.cellSize;
    const spawnY = (this.playerCoreY + 0.5) * this.cellSize;
    
    // Projectile speed parameters
    const targetLength = this.cellSize * 18; 
    const tx = spawnX + Math.cos(angle) * targetLength;
    const ty = spawnY + Math.sin(angle) * targetLength;

    this.projectiles.push({
      x: spawnX,
      y: spawnY,
      targetX: Math.max(0, Math.min(this.boardWidth, tx)),
      targetY: Math.max(0, Math.min(this.boardHeight, ty)),
      vx: Math.cos(angle) * 12,
      vy: Math.sin(angle) * 12,
      owner: 'player',
      color: this.playerColor
    });

    // Animate visual ripple on click trigger
    fx.spawnRipple(spawnX, spawnY, this.playerColor, 10);
    
    // Update cooldown buttons UI
    this.updateBurstCooldownUI();
  }

  fireBotBurst(tx, ty) {
    this.botBurstCooldown = this.burstMaxCooldown;
    audio.playBurstLaunch();

    const spawnX = (this.bot.gridX + 0.5) * this.cellSize;
    const spawnY = (this.bot.gridY + 0.5) * this.cellSize;
    const angle = Math.atan2(ty - spawnY, tx - spawnX);

    this.projectiles.push({
      x: spawnX,
      y: spawnY,
      targetX: tx,
      targetY: ty,
      vx: Math.cos(angle) * 12,
      vy: Math.sin(angle) * 12,
      owner: 'bot',
      color: this.botColor
    });

    fx.spawnRipple(spawnX, spawnY, this.botColor, 10);
  }

  triggerExplodeBurst(px, py, owner) {
    // Shaking action
    const board = document.getElementById('game-board');
    board.classList.remove('shake-screen');
    void board.offsetWidth; // Trigger reflow to restart animation
    board.classList.add('shake-screen');
    setTimeout(() => board.classList.remove('shake-screen'), 350);

    audio.playBurstExplosion();
    
    const color = owner === 'player' ? this.playerColor : this.botColor;
    
    // Spawn gorgeous sparks and ink splash drops
    fx.spawnRipple(px, py, color, 12);
    fx.spawnInkSplash(px, py, color, 30, 9);
    
    // Convert cells within blast radius on the grid
    const blastRadiusGrid = 6;
    const gridX = Math.round(px / this.cellSize);
    const gridY = Math.round(py / this.cellSize);
    const size = this.gridSize;

    for (let dy = -blastRadiusGrid; dy <= blastRadiusGrid; dy++) {
      for (let dx = -blastRadiusGrid; dx <= blastRadiusGrid; dx++) {
        const x = gridX + dx;
        const y = gridY + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) {
          const d = Math.hypot(dx, dy);
          if (d <= blastRadiusGrid) {
            const cell = this.grid[y][x];
            if (!cell.isObstacle) {
              const intensity = 1.0 * (1 - (d / (blastRadiusGrid + 1)) * 0.3);
              cell.owner = owner;
              cell.val = Math.max(cell.val, intensity);
            }
          }
        }
      }
    }

    // Call bot AI reactions
    if (owner === 'player') {
      this.bot.onPlayerBurst(px, py);
    }
  }

  // --- CORE GAME LOOP & CELL SPREAD ENGINE ---
  gameLoop(currentTime) {
    if (this.state !== 'playing') return;
    
    let dt = currentTime - this.lastTime;
    if (dt > 100) dt = 16.67; // Cap delta on window focus loss
    this.lastTime = currentTime;

    if (!this.isPaused) {
      this.timeElapsed += dt;
      this.updateGridState(dt);
      this.updateProjectiles(dt);
      this.updatePowerUps(dt);
      this.updateFloatingTexts(dt);
      this.bot.update(dt, this.timeElapsed);
      fx.update(dt);
      this.updateCooldowns(dt);
    }

    // Draw operations
    this.renderAll();

    this.frameId = requestAnimationFrame((t) => this.gameLoop(t));
  }

  updateCooldowns(dt) {
    if (this.playerBurstCooldown > 0) {
      const tick = (this.playerEffects && this.playerEffects.overload > 0) ? dt * 2.5 : dt;
      this.playerBurstCooldown -= tick;
      this.updateBurstCooldownUI();
    }
    if (this.botBurstCooldown > 0) {
      const tick = (this.botEffects && this.botEffects.overload > 0) ? dt * 2.5 : dt;
      this.botBurstCooldown -= tick;
    }
  }

  updateBurstCooldownUI() {
    const btn = document.getElementById('btn-burst');
    const wheel = btn.querySelector('.cooldown-wheel');
    
    if (this.playerBurstCooldown > 0) {
      btn.classList.add('disabled');
      btn.classList.add('cooldown');
      const pct = (this.playerBurstCooldown / this.burstMaxCooldown) * 360;
      wheel.style.background = `conic-gradient(rgba(0,0,0,0.6) ${pct}deg, rgba(0,0,0,0) ${pct}deg)`;
    } else {
      btn.classList.remove('disabled');
      btn.classList.remove('cooldown');
      wheel.style.background = `rgba(0,0,0,0)`;
    }
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * (dt / 16.67);
      p.y += p.vy * (dt / 16.67);

      // Spark/bubble path trail
      if (Math.random() < 0.3) {
        fx.addParticle(new Particle(p.x, p.y, (Math.random()-0.5)*2, (Math.random()-0.5)*2, p.color, 'bubble', 0.45));
      }

      // Check distance to target
      const distToTarget = Math.hypot(p.targetX - p.x, p.targetY - p.y);
      if (distToTarget < 12 || (p.vx > 0 && p.x >= p.targetX) || (p.vx < 0 && p.x <= p.targetX)) {
        // Projectile reached target coordinate: explode!
        this.triggerExplodeBurst(p.targetX, p.targetY, p.owner);
        this.projectiles.splice(i, 1);
      }
    }
  }

  updateGridState(dt) {
    const size = this.gridSize;
    
    // Choose spread velocity multiplier based on settings
    let spreadSpeed = 0.012; // Normal speed
    if (this.speed === 'fast') spreadSpeed = 0.024;
    if (this.speed === 'turbo') spreadSpeed = 0.042;
    
    const decayMultiplier = 0.018; // drying coefficient

    // Active power-up modifiers
    const playerSpeedMult = (this.playerEffects && this.playerEffects.speed > 0) ? 2.2 : 1.0;
    const botSpeedMult = (this.botEffects && this.botEffects.speed > 0) ? 2.2 : 1.0;
    const playerShieldMult = (this.playerEffects && this.playerEffects.shield > 0) ? 0.1 : 1.0;
    const botShieldMult = (this.botEffects && this.botEffects.shield > 0) ? 0.1 : 1.0;

    // Keyboard Core Movement
    let mx = 0;
    let my = 0;
    if (this.playerEffects && this.playerEffects.freeze > 0) {
      // Player is frozen, ignore keyboard inputs
    } else {
      if (this.keysPressed['KeyW'] || this.keysPressed['ArrowUp']) my -= 1;
      if (this.keysPressed['KeyS'] || this.keysPressed['ArrowDown']) my += 1;
      if (this.keysPressed['KeyA'] || this.keysPressed['ArrowLeft']) mx -= 1;
      if (this.keysPressed['KeyD'] || this.keysPressed['ArrowRight']) mx += 1;
    }

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      const moveSpeed = 0.12; // grid cells per frame
      const dx = (mx / len) * moveSpeed * (dt / 16.67);
      const dy = (my / len) * moveSpeed * (dt / 16.67);
      
      const cx = this.playerCoreX;
      const cy = this.playerCoreY;
      const tx = cx + dx;
      const ty = cy + dy;
      const tDist = Math.hypot(dx, dy);

      const stepSize = 0.2;
      const stepsCount = Math.ceil(tDist / stepSize);
      let lastValidX = cx;
      let lastValidY = cy;

      for (let i = 1; i <= stepsCount; i++) {
        const t = i / stepsCount;
        const ix = cx + dx * t;
        const iy = cy + dy * t;
        
        const rx = Math.round(ix);
        const ry = Math.round(iy);
        
        if (rx >= 0 && rx < size && ry >= 0 && ry < size) {
          const cell = this.grid[ry][rx];
          if (cell.isObstacle || cell.owner !== 'player' || cell.val <= 0.15) {
            break;
          }
          lastValidX = ix;
          lastValidY = iy;
        } else {
          break;
        }
      }
      
      this.playerCoreX = lastValidX;
      this.playerCoreY = lastValidY;
    }

    // 1. Maintain Cores full strength
    const pCX = Math.round(this.playerCoreX);
    const pCY = Math.round(this.playerCoreY);
    const bCX = Math.round(this.bot.gridX);
    const bCY = Math.round(this.bot.gridY);

    this.grid[pCY][pCX].owner = 'player';
    this.grid[pCY][pCX].val = 1.0;
    
    this.grid[bCY][bCX].owner = 'bot';
    this.grid[bCY][bCX].val = 1.0;

    // Apply active flow vectors along coordinates to create "ink rivers" (if not frozen)
    if (!this.playerEffects || this.playerEffects.freeze <= 0) {
      this.applyInkStreamChannel(pCX, pCY, this.playerAimAngle, 'player');
    }
    if (!this.botEffects || this.botEffects.freeze <= 0) {
      this.applyInkStreamChannel(bCX, bCY, this.bot.aimAngle, 'bot');
    }

    // 2. Perform Double-Buffer grid simulation
    let spreadingActivity = 0; // Tracks total cells shifting to play audio level

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const cell = this.grid[y][x];
        const nextCell = this.nextGrid[y][x];
        
        if (cell.isObstacle) {
          nextCell.isObstacle = true;
          continue;
        }

        // Gather surrounding pressure
        let pSum = 0;
        let bSum = 0;
        let pCount = 0;
        let bCount = 0;
        
        // Scan 8-neighbors
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            
            const nx = x + dx;
            const ny = y + dy;
            
            if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
              const nCell = this.grid[ny][nx];
              if (nCell.isObstacle) continue;
              
              if (nCell.owner === 'player') {
                pSum += nCell.val;
                pCount++;
              } else if (nCell.owner === 'bot') {
                bSum += nCell.val;
                bCount++;
              }
            }
          }
        }

        // Apply cellular automaton transition math
        nextCell.owner = cell.owner;
        nextCell.val = cell.val;

        if (cell.owner === 'neutral') {
          // Spread into neutral territory (scaled by speed boost)
          const playerPressure = pSum * spreadSpeed * playerSpeedMult;
          const botPressure = bSum * spreadSpeed * botSpeedMult;
          
          if (playerPressure > 0 || botPressure > 0) {
            spreadingActivity++;
            if (playerPressure > botPressure) {
              nextCell.owner = 'player';
              nextCell.val = playerPressure - botPressure;
            } else {
              nextCell.owner = 'bot';
              nextCell.val = botPressure - playerPressure;
            }
          }
        } 
        else if (cell.owner === 'player') {
          // Combat boundaries / decay
          if (bSum > 0) {
            spreadingActivity++;
            nextCell.val -= bSum * spreadSpeed * 1.5 * playerShieldMult; // combat decay (mitigated by shield)
            if (nextCell.val <= 0.01) {
              nextCell.owner = 'neutral';
              nextCell.val = 0;
            }
          } else {
            // Diffuse internal/own ink to fully saturate
            if (pSum > 0 && cell.val < 1.0) {
              nextCell.val += pSum * spreadSpeed * 0.4;
            }
            // Minor evaporation if completely dry/isolated
            if (pCount === 0) {
              nextCell.val -= decayMultiplier;
              if (nextCell.val <= 0.01) {
                nextCell.owner = 'neutral';
                nextCell.val = 0;
              }
            }
          }
        } 
        else if (cell.owner === 'bot') {
          // Combat boundaries / decay
          if (pSum > 0) {
            spreadingActivity++;
            nextCell.val -= pSum * spreadSpeed * 1.5 * botShieldMult; // combat decay (mitigated by shield)
            if (nextCell.val <= 0.01) {
              nextCell.owner = 'neutral';
              nextCell.val = 0;
            }
          } else {
            if (bSum > 0 && cell.val < 1.0) {
              nextCell.val += bSum * spreadSpeed * 0.4;
            }
            if (bCount === 0) {
              nextCell.val -= decayMultiplier;
              if (nextCell.val <= 0.01) {
                nextCell.owner = 'neutral';
                nextCell.val = 0;
              }
            }
          }
        }

        // Limit caps
        nextCell.val = Math.max(0, Math.min(1.0, nextCell.val));

        // Clash spark detection (Friction point check)
        if (cell.owner === 'player' && bSum > 0.4 && Math.random() < 0.018) {
          const pixelX = (x + 0.5) * this.cellSize;
          const pixelY = (y + 0.5) * this.cellSize;
          fx.spawnClashSparks(pixelX, pixelY, this.playerColor, this.botColor, 3);
          audio.playClash();
        }
      }
    }

    // Set ambient squelch spreading sound volume depending on rate of board spread
    audio.setSpreadingVolume(spreadingActivity / (size * size * 0.15));

    // Copy buffer state swap
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        this.grid[y][x].owner = this.nextGrid[y][x].owner;
        this.grid[y][x].val = this.nextGrid[y][x].val;
      }
    }

    // Recalculate percent bar states
    this.calculatePercentages();
  }

  // Traces a solid expansion line in the aim vector direction to seed values
  applyInkStreamChannel(cx, cy, angle, owner) {
    const size = this.gridSize;
    // Trace length scales with grid scale
    const streamLen = Math.round(size * 0.28); 
    
    let x = cx;
    let y = cy;
    const stepX = Math.cos(angle);
    const stepY = Math.sin(angle);

    for (let i = 0; i < streamLen; i++) {
      x += stepX;
      y += stepY;
      
      const rx = Math.round(x);
      const ry = Math.round(y);
      
      if (rx >= 0 && rx < size && ry >= 0 && ry < size) {
        const cell = this.grid[ry][rx];
        if (cell.isObstacle) break; // block streams at walls

        // Inject directional boost values (decreasing along distance stream)
        const strength = 1.0 * (1 - (i / streamLen) * 0.65);
        if (cell.owner === 'neutral' || cell.owner === owner) {
          cell.owner = owner;
          cell.val = Math.max(cell.val, strength);
        } else {
          // Decay opponent ink front
          cell.val -= 0.18;
          if (cell.val <= 0.05) {
            cell.owner = owner;
            cell.val = 0.1;
          }
        }
      } else {
        break;
      }
    }
  }

  calculatePercentages() {
    const size = this.gridSize;
    let pCount = 0;
    let bCount = 0;
    let totalWalkable = 0;

    for (let y = 0; y < size; y++) {
      if (!this.grid[y]) continue;
      for (let x = 0; x < size; x++) {
        if (!this.grid[y][x]) continue;
        const cell = this.grid[y][x];
        if (cell.isObstacle) continue;
        
        totalWalkable++;
        // Count only cells with meaningful ink saturation
        if (cell.val > 0.05) {
          if (cell.owner === 'player') pCount++;
          if (cell.owner === 'bot') bCount++;
        }
      }
    }

    this.playerPct = Math.round((pCount / totalWalkable) * 100);
    this.botPct = Math.round((bCount / totalWalkable) * 100);
    this.neutralPct = 100 - this.playerPct - this.botPct;

    // Refresh HUD Bar UI
    document.getElementById('player-pct').innerText = `${this.playerPct}%`;
    document.getElementById('bot-pct').innerText = `${this.botPct}%`;
    document.getElementById('player-meter').style.width = `${this.playerPct}%`;
    document.getElementById('bot-meter').style.width = `${this.botPct}%`;
  }

  updateClockHUD() {
    const min = Math.floor(this.timer / 60);
    const sec = this.timer % 60;
    const timeStr = `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    
    const display = document.getElementById('time-display');
    display.innerText = timeStr;

    // Intensity red pulse below 10 seconds
    if (this.timer <= 10) {
      display.classList.add('low-time');
    } else {
      display.classList.remove('low-time');
    }
  }

  // --- DRAW operations ---
  renderAll() {
    this.drawInkBoard();
    this.drawUIBoard();
  }

  drawBg() {
    const ctx = this.bgCtx;
    const w = this.boardWidth;
    const h = this.boardHeight;
    const theme = this.theme;

    ctx.clearRect(0, 0, w, h);
    ctx.save();

    if (theme === 'void') {
      // Dark space with micro dust sparkles
      ctx.fillStyle = '#050508';
      ctx.fillRect(0, 0, w, h);
      
      // Floating static specs
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let i = 0; i < 40; i++) {
        const sizeX = (Math.sin(i) * 0.5 + 0.5) * w;
        const sizeY = (Math.cos(i * 1.5) * 0.5 + 0.5) * h;
        ctx.beginPath();
        ctx.arc(sizeX, sizeY, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } 
    else if (theme === 'grid') {
      // Cybertron style glow coordinates grid
      ctx.fillStyle = '#0c0f17';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(0, 210, 255, 0.05)';
      ctx.lineWidth = 1;
      
      const step = w / 20;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } 
    else if (theme === 'paper') {
      // Warm yellow texture lines
      ctx.fillStyle = '#f6f3eb';
      ctx.fillRect(0, 0, w, h);
      
      // Pencil outlines
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
      ctx.lineWidth = 1;
      const step = w / 25;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    } 
    else if (theme === 'cyber') {
      // Grid mesh
      ctx.fillStyle = '#07080e';
      ctx.fillRect(0, 0, w, h);
      
      // Draw gridlines with glow
      ctx.strokeStyle = 'rgba(234, 0, 217, 0.03)';
      ctx.lineWidth = 1.5;
      const step = w / 15;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawObstacles() {
    if (!this.grid || this.grid.length === 0) return;
    const ctx = this.obsCtx;
    const size = this.gridSize;
    
    ctx.clearRect(0, 0, this.boardWidth, this.boardHeight);
    ctx.save();

    for (let y = 0; y < size; y++) {
      if (!this.grid[y]) continue;
      for (let x = 0; x < size; x++) {
        if (!this.grid[y][x]) continue;
        if (this.grid[y][x].isObstacle) {
          this.drawWallCell(ctx, x, y);
        }
      }
    }

    ctx.restore();
  }

  drawWallCell(ctx, x, y) {
    const px = x * this.cellSize;
    const py = y * this.cellSize;
    const size = this.cellSize;
    const theme = this.theme;

    if (theme === 'void') {
      // Glowing deep purple-blue floating boxes
      ctx.fillStyle = '#171822';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px + 1, py + 1, size - 2, size - 2, 3);
      ctx.fill();
      ctx.stroke();
    } 
    else if (theme === 'grid') {
      // Bright neon wireframe grid boxes
      ctx.fillStyle = 'rgba(0, 210, 255, 0.08)';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px + 1.5, py + 1.5, size - 3, size - 3, 2);
      ctx.fill();
      ctx.stroke();
    } 
    else if (theme === 'paper') {
      // Rough penciled sketched blocks
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.strokeStyle = '#3a3834';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.rect(px + 1, py + 1, size - 2, size - 2);
      ctx.fill();
      ctx.stroke();
    } 
    else if (theme === 'cyber') {
      // Glowing tech outline blocks
      ctx.fillStyle = 'rgba(234, 0, 217, 0.06)';
      ctx.strokeStyle = '#ea00d9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px + 2, py + 2, size - 4, size - 4, 3);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Render organic ink dots (filtered dynamically by #goo-filter)
  drawInkBoard() {
    if (!this.grid || this.grid.length === 0) return;
    const ctx = this.inkCtx;
    const size = this.gridSize;
    ctx.clearRect(0, 0, this.boardWidth, this.boardHeight);
    
    // Draw cells
    for (let y = 0; y < size; y++) {
      if (!this.grid[y]) continue;
      for (let x = 0; x < size; x++) {
        if (!this.grid[y][x]) continue;
        const cell = this.grid[y][x];
        if (cell.isObstacle || cell.val <= 0.05) continue;

        const color = cell.owner === 'player' ? this.playerColor : this.botColor;
        ctx.fillStyle = color;
        
        // Map grid coordinate to pixel coordinate
        const cx = (x + 0.5) * this.cellSize;
        const cy = (y + 0.5) * this.cellSize;
        
        // Radius scales with value (slightly larger than cell size to merge)
        const radius = this.cellSize * cell.val * 0.95;
        
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Render ink particles to merge organically inside filter
    fx.drawInk(ctx);
  }

  // Draw HUD markers, vector directional lines, and sharp particles
  drawUIBoard() {
    const ctx = this.uiCtx;
    ctx.clearRect(0, 0, this.boardWidth, this.boardHeight);
    
    // Draw active powerups on the board
    this.drawPowerUps(ctx);
    
    // 1. Draw Player Aim Vector arrow from Core center
    const pCX = (this.playerCoreX + 0.5) * this.cellSize;
    const pCY = (this.playerCoreY + 0.5) * this.cellSize;
    const bCX = (this.bot.gridX + 0.5) * this.cellSize;
    const bCY = (this.bot.gridY + 0.5) * this.cellSize;

    this.drawCoreAimVector(ctx, pCX, pCY, this.playerAimAngle, this.playerColor);
    this.drawCoreAimVector(ctx, bCX, bCY, this.bot.aimAngle, this.botColor);

    // 2. Draw Flying Burst Projectiles
    this.projectiles.forEach(p => {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 15;
      ctx.shadowColor = p.color;
      
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 3. Draw Player & Bot Core (Pulsing node spheres)
    const pulse = Math.sin(performance.now() * 0.008) * 3;
    
    this.drawCoreNode(ctx, pCX, pCY, 12 + pulse, this.playerColor);
    this.drawCoreNode(ctx, bCX, bCY, 12 + pulse, this.botColor);
    
    // Draw active effect rings around player and bot cores
    this.drawCoreEffectRings(ctx);

    // 4. Render spark and UI ripple particles
    fx.drawUI(ctx);
    
    // Render floating notification text indicators on top
    this.drawFloatingTexts(ctx);
  }

  drawCoreNode(ctx, x, y, radius, color) {
    ctx.save();
    
    // Outer glow ring
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 18;
    ctx.shadowColor = color;
    
    ctx.beginPath();
    ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Solid inner core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawCoreAimVector(ctx, cx, cy, angle, color) {
    const len = this.cellSize * 4.5;
    const tx = cx + Math.cos(angle) * len;
    const ty = cy + Math.sin(angle) * len;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;

    // Draw main vector pointer line
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Draw pointer arrow caps
    const capAngle = 0.5; // angle of arrowhead split
    const capLen = 7;
    const arrowAngle1 = angle + Math.PI - capAngle;
    const arrowAngle2 = angle + Math.PI + capAngle;

    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(arrowAngle1) * capLen, ty + Math.sin(arrowAngle1) * capLen);
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(arrowAngle2) * capLen, ty + Math.sin(arrowAngle2) * capLen);
    ctx.stroke();

    ctx.restore();
  }

  // --- PAUSE CONTROL ---
  togglePause() {
    if (this.state !== 'playing') return;
    
    this.isPaused = !this.isPaused;
    audio.playClick();
    
    const pauseScreen = document.getElementById('pause-screen');
    const svgPlay = document.getElementById('svg-play');
    const svgPause = document.getElementById('svg-pause');

    if (this.isPaused) {
      pauseScreen.classList.remove('hidden');
      svgPlay.classList.remove('hidden');
      svgPause.classList.add('hidden');
    } else {
      pauseScreen.classList.add('hidden');
      svgPlay.classList.add('hidden');
      svgPause.classList.remove('hidden');
      
      // Resume loop timestamp sync
      this.lastTime = performance.now();
    }
  }

  // --- WIN/LOSS GAME OVER RULES ---
  endMatch(wasQuit = false) {
    this.state = 'gameover';
    this.keysPressed = {};
    audio.stopMusic();
    
    if (this.frameId) cancelAnimationFrame(this.frameId);
    if (this.timerInterval) clearInterval(this.timerInterval);

    // Hide HUD overlay
    document.getElementById('gameplay-hud').classList.add('hidden');
    
    if (wasQuit) {
      // Return to homepage instantly
      document.getElementById('viewport-container').classList.add('hidden');
      document.getElementById('home-screen').classList.remove('hidden');
      return;
    }

    // Trigger Results card screen
    const endScreen = document.getElementById('end-screen');
    const title = document.getElementById('result-title');
    const sub = document.getElementById('result-subtitle');
    const warning = document.getElementById('threshold-warning');
    
    endScreen.classList.remove('hidden');
    warning.classList.add('hidden');
    
    // Animate percentage filling chart
    setTimeout(() => {
      document.getElementById('end-player-bar').style.width = `${this.playerPct}%`;
      document.getElementById('end-bot-bar').style.width = `${this.botPct}%`;
      document.getElementById('end-player-pct').innerText = `${this.playerPct}%`;
      document.getElementById('end-bot-pct').innerText = `${this.botPct}%`;
    }, 200);

    // 30% Territory check rules logic
    const playerUnderThreshold = this.playerPct < 30;
    const botUnderThreshold = this.botPct < 30;

    title.classList.remove('win', 'lose', 'draw');

    if (playerUnderThreshold && botUnderThreshold) {
      // 1. Double Defeat
      title.innerText = 'ELIMINATED';
      title.className = 'ripple-text lose';
      sub.innerText = 'Double Defeat! Both systems collapsed below 30%!';
      warning.classList.remove('hidden');
      document.getElementById('warning-text').innerText = `Mutual Elimination! Both cores failed to maintain 30% coverage (Player: ${this.playerPct}% | Bot: ${this.botPct}%).`;
      audio.playLose();
      
      // Spawn sad rain dripping particles
      this.spawnEndRain(this.botColor);
    } 
    else if (playerUnderThreshold) {
      // 2. Player loses because below 30%
      title.innerText = 'DEFEAT';
      title.className = 'ripple-text lose';
      sub.innerText = 'Survival threshold failed! Ink core decayed.';
      warning.classList.remove('hidden');
      document.getElementById('warning-text').innerText = `You failed to hold the 30% threshold! (Player: ${this.playerPct}%)`;
      audio.playLose();
      this.spawnEndRain(this.botColor);
    } 
    else if (botUnderThreshold) {
      // 3. Bot loses because below 30%
      title.innerText = 'VICTORY';
      title.className = 'ripple-text win';
      sub.innerText = 'Tactical outplay! The AI collapsed below 30%!';
      warning.classList.remove('hidden');
      document.getElementById('warning-text').innerText = `Survival Rule Win! Bot collapsed below 30% threshold (Bot: ${this.botPct}%)`;
      audio.playWin();
      this.spawnEndConfetti(this.playerColor);
    } 
    else {
      // 4. Standard comparison if both are above 30%
      if (this.playerPct > this.botPct) {
        title.innerText = 'VICTORY';
        title.className = 'ripple-text win';
        const diff = this.playerPct - this.botPct;
        sub.innerText = `You won by ${diff}% territory! Outstanding job.`;
        audio.playWin();
        this.spawnEndConfetti(this.playerColor);
      } 
      else if (this.botPct > this.playerPct) {
        title.innerText = 'DEFEAT';
        title.className = 'ripple-text lose';
        const diff = this.botPct - this.playerPct;
        sub.innerText = `The AI out-expanded you by ${diff}%. Try again!`;
        audio.playLose();
        this.spawnEndRain(this.botColor);
      } 
      else {
        title.innerText = 'DRAW';
        title.className = 'ripple-text draw';
        sub.innerText = 'Exactly matched! Perfect territorial parity.';
        audio.playCountdown(true);
      }
    }
  }

  // Celebrations effect
  spawnEndConfetti(color) {
    const rect = this.uiCanvas.getBoundingClientRect();
    const interval = setInterval(() => {
      if (this.state !== 'gameover') {
        clearInterval(interval);
        return;
      }
      // Shoot sparkles from bottom corners
      fx.spawnInkSplash(10, this.boardHeight - 10, color, 12, 10);
      fx.spawnInkSplash(this.boardWidth - 10, this.boardHeight - 10, color, 12, 10);
    }, 350);
    
    // Stop after 4.5 seconds
    setTimeout(() => clearInterval(interval), 4500);
  }

  // --- POWER-UPS ENGINE FUNCTIONS ---

  spawnPowerUp() {
    const size = this.gridSize;
    let found = false;
    let rx = 0;
    let ry = 0;
    
    for (let attempts = 0; attempts < 100; attempts++) {
      rx = Math.floor(Math.random() * (size - 6)) + 3;
      ry = Math.floor(Math.random() * (size - 6)) + 3;
      
      const cell = this.grid[ry]?.[rx];
      if (cell && !cell.isObstacle) {
        const distToPlayerStart = Math.hypot(rx - 3, ry - (size - 4));
        const distToBotStart = Math.hypot(rx - (size - 4), ry - 3);
        if (distToPlayerStart > 8 && distToBotStart > 8) {
          found = true;
          break;
        }
      }
    }
    
    if (found) {
      const types = ['speed', 'overload', 'freeze', 'shield'];
      const type = types[Math.floor(Math.random() * types.length)];
      this.powerUps.push({
        x: rx,
        y: ry,
        type: type,
        rotAngle: Math.random() * Math.PI * 2,
        bounceOffset: 0
      });
      
      audio.playPowerUpSpawn();
      
      const px = (rx + 0.5) * this.cellSize;
      const py = (ry + 0.5) * this.cellSize;
      fx.spawnRipple(px, py, '#ffffff', 8);
      
      this.spawnFloatingText(rx, ry, "POWER-UP DETECTED", '#ffffff');
    }
  }

  updatePowerUps(dt) {
    for (const key in this.playerEffects) {
      if (this.playerEffects[key] > 0) {
        this.playerEffects[key] -= dt;
      }
    }
    for (const key in this.botEffects) {
      if (this.botEffects[key] > 0) {
        this.botEffects[key] -= dt;
      }
    }

    this.powerUpSpawnTimer -= dt;
    if (this.powerUpSpawnTimer <= 0) {
      this.powerUpSpawnTimer = 9000 + Math.random() * 5000; // 9-14 seconds
      if (this.powerUps.length < 3) {
        this.spawnPowerUp();
      }
    }

    this.powerUps.forEach(p => {
      p.rotAngle += 0.0025 * dt;
      p.bounceOffset = Math.sin(performance.now() * 0.0035 + p.x * 2.5) * 3;
    });

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      const cell = this.grid[ry]?.[rx];

      let claimedBy = null;

      if (cell && cell.owner !== 'neutral' && cell.val > 0.35) {
        claimedBy = cell.owner;
      } else {
        const distToPlayer = Math.hypot(p.x - this.playerCoreX, p.y - this.playerCoreY);
        if (distToPlayer < 2.0) {
          claimedBy = 'player';
        } else {
          const distToBot = Math.hypot(p.x - this.bot.gridX, p.y - this.bot.gridY);
          if (distToBot < 2.0) {
            claimedBy = 'bot';
          }
        }
      }

      if (claimedBy) {
        this.activatePowerUp(p.type, claimedBy, p.x, p.y);
        this.powerUps.splice(i, 1);
      }
    }
  }

  activatePowerUp(type, owner, gx, gy) {
    audio.playPowerUpCollect();
    
    const effects = owner === 'player' ? this.playerEffects : this.botEffects;
    const color = owner === 'player' ? this.playerColor : this.botColor;
    
    let text = "";
    let displayColor = color;
    
    switch (type) {
      case 'speed':
        effects.speed = 5500;
        text = "+SPEED BOOST!";
        displayColor = '#ffd200';
        break;
      case 'overload':
        effects.overload = 6500;
        text = "+OVERLOAD!";
        displayColor = '#00ffff';
        if (owner === 'player') {
          this.playerBurstCooldown = 0;
          this.updateBurstCooldownUI();
        } else {
          this.botBurstCooldown = 0;
        }
        break;
      case 'freeze':
        const targetEffects = owner === 'player' ? this.botEffects : this.playerEffects;
        targetEffects.freeze = 4500;
        text = "OPPONENT FROZEN!";
        displayColor = '#0090ff';
        
        const targetCoreX = owner === 'player' ? this.bot.gridX : this.playerCoreX;
        const targetCoreY = owner === 'player' ? this.bot.gridY : this.playerCoreY;
        const tx = (targetCoreX + 0.5) * this.cellSize;
        const ty = (targetCoreY + 0.5) * this.cellSize;
        fx.spawnRipple(tx, ty, '#a5f3fc', 12);
        for (let j = 0; j < 12; j++) {
          fx.addParticle(new Particle(tx, ty, (Math.random()-0.5)*3.5, (Math.random()-0.5)*3.5, '#a5f3fc', 'spark', 0.45));
        }
        break;
      case 'shield':
        effects.shield = 6500;
        text = "+CORE SHIELD!";
        displayColor = '#ff5500';
        break;
    }
    
    this.spawnFloatingText(gx, gy, text, displayColor);
    
    const px = (gx + 0.5) * this.cellSize;
    const py = (gy + 0.5) * this.cellSize;
    fx.spawnRipple(px, py, displayColor, 12);
  }

  spawnFloatingText(gx, gy, text, color) {
    this.floatingTexts.push({
      x: (gx + 0.5) * this.cellSize,
      y: (gy + 0.5) * this.cellSize,
      text: text,
      life: 1600,
      maxLife: 1600,
      color: color
    });
  }

  updateFloatingTexts(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 0.055 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  drawFloatingTexts(ctx) {
    ctx.save();
    ctx.font = 'bold 12px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    
    this.floatingTexts.forEach(ft => {
      const alpha = ft.life / ft.maxLife;
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = alpha;
      
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
    });
    ctx.restore();
  }

  drawPowerUps(ctx) {
    this.powerUps.forEach(p => {
      const cx = (p.x + 0.5) * this.cellSize;
      const cy = (p.y + 0.5) * this.cellSize + p.bounceOffset;
      const r = this.cellSize * 1.35;
      
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.rotAngle);
      
      let color = '#ffd200';
      if (p.type === 'overload') color = '#00ffff';
      if (p.type === 'freeze') color = '#0090ff';
      if (p.type === 'shield') color = '#ff5500';
      
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.fillStyle = color;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      
      if (p.type === 'speed') {
        ctx.moveTo(-2, -r*0.55);
        ctx.lineTo(r*0.35, -r*0.1);
        ctx.lineTo(0, r*0.1);
        ctx.lineTo(2, r*0.55);
        ctx.lineTo(-r*0.35, r*0.1);
        ctx.lineTo(0, -r*0.1);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'overload') {
        ctx.arc(0, 0, r*0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r*0.65, 0, Math.PI, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r*0.65, Math.PI, 0, false);
        ctx.stroke();
      } else if (p.type === 'freeze') {
        for (let j = 0; j < 6; j++) {
          ctx.rotate(Math.PI / 3);
          ctx.moveTo(0, 0);
          ctx.lineTo(0, r*0.65);
          ctx.moveTo(-r*0.18, r*0.4);
          ctx.lineTo(0, r*0.55);
          ctx.lineTo(r*0.18, r*0.4);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else if (p.type === 'shield') {
        ctx.moveTo(0, -r*0.5);
        ctx.quadraticCurveTo(r*0.45, -r*0.5, r*0.35, 0);
        ctx.quadraticCurveTo(r*0.35, r*0.45, 0, r*0.65);
        ctx.quadraticCurveTo(-r*0.35, r*0.45, -r*0.35, 0);
        ctx.quadraticCurveTo(-r*0.45, -r*0.5, 0, -r*0.5);
        ctx.closePath();
        ctx.fill();
      }
      
      ctx.restore();
    });
  }

  drawCoreEffectRings(ctx) {
    const pCX = (this.playerCoreX + 0.5) * this.cellSize;
    const pCY = (this.playerCoreY + 0.5) * this.cellSize;
    const bCX = (this.bot.gridX + 0.5) * this.cellSize;
    const bCY = (this.bot.gridY + 0.5) * this.cellSize;

    this.drawEntityActiveRing(ctx, pCX, pCY, this.playerEffects);
    this.drawEntityActiveRing(ctx, bCX, bCY, this.botEffects);
  }

  drawEntityActiveRing(ctx, x, y, effects) {
    const time = performance.now();
    ctx.save();
    
    if (effects && effects.freeze > 0) {
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#a5f3fc';
      ctx.strokeRect(x - 17, y - 17, 34, 34);
    }
    
    if (effects && effects.shield > 0) {
      ctx.strokeStyle = '#ff5500';
      ctx.lineWidth = 3.5;
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#ff5500';
      ctx.beginPath();
      ctx.arc(x, y, 23 + Math.sin(time * 0.01) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    if (effects && effects.speed > 0) {
      ctx.strokeStyle = '#ffd200';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -time * 0.045;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (effects && effects.overload > 0) {
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00ffff';
      ctx.beginPath();
      const pulseRadius = 29 + Math.sin(time * 0.012) * 3;
      ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
  
  spawnEndRain(color) {
    const interval = setInterval(() => {
      if (this.state !== 'gameover') {
        clearInterval(interval);
        return;
      }
      const rx = Math.random() * this.boardWidth;
      const p = new Particle(rx, 10, 0, Math.random() * 2 + 1, color, 'ink', 1.0);
      p.decay = 0.015;
      fx.addParticle(p);
    }, 150);

    setTimeout(() => clearInterval(interval), 4500);
  }
}

// Start Game instance on load
window.addEventListener('load', () => {
  const game = new Game();
  game.init();
});
