class BotAI {
  constructor(game) {
    this.game = game;
    this.difficulty = 'medium';
    this.style = 'aggressive';
    this.currentStyle = 'aggressive';
    
    // Position on grid (index coords)
    this.gridX = 0;
    this.gridY = 0;
    
    // Aim vector
    this.aimAngle = Math.PI * 1.25; // Points towards bottom-left initially
    this.aimLength = 60; // Visual vector guide length
    
    // Target position for core movement
    this.targetGridX = 0;
    this.targetGridY = 0;
    
    // Timers
    this.decisionCooldown = 0;
    this.lastStyleShiftTime = 0;
    
    // Speed variables (scaled by difficulty)
    this.moveSpeed = 0.05; // Grid cells crossed per frame
    this.decisionRate = 600; // ms between grid evaluations
    this.burstAggression = 0.5; // Probability to use burst on check
  }

  reset(gridX, gridY, difficulty, style) {
    this.gridX = gridX;
    this.gridY = gridY;
    this.targetGridX = gridX;
    this.targetGridY = gridY;
    this.difficulty = difficulty;
    this.style = style;
    this.currentStyle = style;
    this.decisionCooldown = 0;
    this.lastStyleShiftTime = Date.now();
    this.aimAngle = Math.PI * 1.25;

    // Apply difficulty variables
    switch (difficulty) {
      case 'easy':
        this.decisionRate = 1200;
        this.moveSpeed = 0.02;
        this.burstAggression = 0.2;
        break;
      case 'medium':
        this.decisionRate = 650;
        this.moveSpeed = 0.045;
        this.burstAggression = 0.55;
        break;
      case 'hard':
        this.decisionRate = 300;
        this.moveSpeed = 0.075;
        this.burstAggression = 0.8;
        break;
      case 'insane':
        this.decisionRate = 120;
        this.moveSpeed = 0.12;
        this.burstAggression = 0.95;
        break;
    }
  }

  update(dt, timeElapsed) {
    if (this.game.isPaused || this.game.state !== 'playing') return;

    if (this.game.botEffects && this.game.botEffects.freeze > 0) {
      // Frozen! Core cannot move or make decision ticks
      return;
    }

    // 1. Unpredictable style shifting
    if (this.style === 'unpredictable') {
      const now = Date.now();
      if (now - this.lastStyleShiftTime > 10000) { // Shift style every 10 seconds
        this.currentStyle = Math.random() > 0.5 ? 'aggressive' : 'defensive';
        this.lastStyleShiftTime = now;
        
        // Spawn visual feedback ring when AI strategy shifts
        fx.spawnRipple(
          (this.gridX + 0.5) * this.game.cellSize,
          (this.gridY + 0.5) * this.game.cellSize,
          this.game.botColor,
          15
        );
      }
    } else {
      this.currentStyle = this.style;
    }

    // 2. Continuous Core Movement (gradual slide towards targetGridX/Y)
    const dx = this.targetGridX - this.gridX;
    const dy = this.targetGridY - this.gridY;
    const distance = Math.hypot(dx, dy);
    
    if (distance > 0.05) {
      // Step towards target node
      const step = Math.min(distance, this.moveSpeed * (dt / 16.67));
      this.gridX += (dx / distance) * step;
      this.gridY += (dy / distance) * step;
    } else {
      this.gridX = this.targetGridX;
      this.gridY = this.targetGridY;
    }

    // 3. Aim Trail Particle generation
    if (Math.random() < 0.15) {
      const pixelX = (this.gridX + 0.5) * this.game.cellSize;
      const pixelY = (this.gridY + 0.5) * this.game.cellSize;
      fx.spawnAimTrail(pixelX, pixelY, this.aimAngle, this.game.botColor);
    }

    // 4. Grid Evaluation check
    this.decisionCooldown -= dt;
    if (this.decisionCooldown <= 0) {
      this.evaluateGrid();
      this.decisionCooldown = this.decisionRate;
    }
  }

  evaluateGrid() {
    const grid = this.game.grid;
    const size = this.game.gridSize;
    
    // Check if there is an active power-up nearby to steer towards
    let targetPowerUp = null;
    let minPowerUpDist = Infinity;
    if (this.game.powerUps && this.game.powerUps.length > 0) {
      this.game.powerUps.forEach(p => {
        const d = Math.hypot(p.x - this.gridX, p.y - this.gridY);
        if (d < 18 && d < minPowerUpDist) {
          minPowerUpDist = d;
          targetPowerUp = p;
        }
      });
    }

    // Collect stats from the grid
    let playerInkPositions = [];
    let botInkPositions = [];
    let neutralPositions = [];
    
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const cell = grid[y][x];
        if (cell.isObstacle) continue;
        
        if (cell.owner === 'player' && cell.val > 0.1) {
          playerInkPositions.push({x, y, val: cell.val});
        } else if (cell.owner === 'bot' && cell.val > 0.1) {
          botInkPositions.push({x, y, val: cell.val});
        } else {
          neutralPositions.push({x, y});
        }
      }
    }

    const playerPct = (playerInkPositions.length / (size * size)) * 100;
    const botPct = (botInkPositions.length / (size * size)) * 100;

    // --- DECISION 1: Aim direction ---
    let targetX = 0;
    let targetY = 0;
    
    if (targetPowerUp && Math.random() < 0.8) {
      // Prioritize aiming vector towards power-up to paint a path to it
      targetX = targetPowerUp.x;
      targetY = targetPowerUp.y;
    } else if (this.currentStyle === 'aggressive') {
      // Aim at player core or center front-lines
      if (Math.random() < 0.3 && this.game.playerCoreX !== null) {
        targetX = this.game.playerCoreX;
        targetY = this.game.playerCoreY;
      } else if (playerInkPositions.length > 0) {
        // Aim at a random cell on the player's frontier
        const randomFront = playerInkPositions[Math.floor(Math.random() * playerInkPositions.length)];
        targetX = randomFront.x;
        targetY = randomFront.y;
      } else {
        // Default to center if no player ink exists yet
        targetX = size / 2;
        targetY = size / 2;
      }
    } 
    else { // defensive style
      // Find neutral gaps or vulnerable bot ink boundaries
      if (neutralPositions.length > 0) {
        // Aim at nearest neutral territory
        let minD = Infinity;
        let bestNeutral = neutralPositions[0];
        
        // Sample a few neutral cells to find one close to bot core
        const samples = 15;
        for (let i = 0; i < samples; i++) {
          const cell = neutralPositions[Math.floor(Math.random() * neutralPositions.length)];
          const d = Math.hypot(cell.x - this.gridX, cell.y - this.gridY);
          if (d < minD) {
            minD = d;
            bestNeutral = cell;
          }
        }
        targetX = bestNeutral.x;
        targetY = bestNeutral.y;
      } else {
        // If map is completely filled, aim at player core
        targetX = this.game.playerCoreX;
        targetY = this.game.playerCoreY;
      }
    }

    // Compute angle from bot core to selected target coordinates
    const corePX = this.gridX + 0.5;
    const corePY = this.gridY + 0.5;
    this.aimAngle = Math.atan2(targetY - corePY, targetX - corePX);


    // --- DECISION 2: Core Movement Pathfinding ---
    // The bot shifts its core to optimize its lines. It must stay on bot territory.
    let bestMoveCell = null;
    let bestScore = -Infinity;

    // Scan neighbors (8-way) of the current core target cell
    const roundX = Math.round(this.gridX);
    const roundY = Math.round(this.gridY);
    
    // Sample cells within bot-occupied area
    const candidates = [];
    const radius = 3; // Look up to 3 cells away
    
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = roundX + dx;
        const ny = roundY + dy;
        
        // Bounds checking
        if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
          const cell = grid[ny][nx];
          // Core can only move onto healthy bot ink and not onto walls
          if (!cell.isObstacle && cell.owner === 'bot' && cell.val > 0.4) {
            candidates.push({ x: nx, y: ny });
          }
        }
      }
    }

    if (candidates.length > 0) {
      candidates.forEach(c => {
        let score = 0;
        
        // Distance to player core (Aggressive wants to be close, Defensive wants to keep away)
        const distToPlayerCore = Math.hypot(c.x - this.game.playerCoreX, c.y - this.game.playerCoreY);
        
        if (targetPowerUp) {
          // Guide bot to walk along friendly painted cells towards power-up
          const distToPowerUp = Math.hypot(c.x - targetPowerUp.x, c.y - targetPowerUp.y);
          score -= distToPowerUp * 3.5;
        }

        if (this.currentStyle === 'aggressive') {
          score -= distToPlayerCore * 2; // Closer is better
          // Prefer positions with neutral neighboring cells to capture
          score += this.countNeutralNeighbors(grid, c.x, c.y, size) * 4;
        } else {
          score += distToPlayerCore * 1.5; // Maintain safety distance
          // Defensive likes to occupy strategic narrow bottlenecks
          score += this.calculateDefensiveValue(grid, c.x, c.y, size) * 5;
        }

        // Avoid obstacles
        if (score > bestScore) {
          bestScore = score;
          bestMoveCell = c;
        }
      });
    }

    if (bestMoveCell) {
      this.targetGridX = bestMoveCell.x;
      this.targetGridY = bestMoveCell.y;
    }


    // --- DECISION 3: Trigger Ink Burst ---
    if (this.game.botBurstCooldown <= 0 && Math.random() < this.burstAggression) {
      let shouldBurst = false;
      let burstTargetX = 0;
      let burstTargetY = 0;

      if (this.currentStyle === 'aggressive') {
        // Search for a cluster of player cells nearby to explode and paint over
        let maxEnemyWeight = 0;
        const radius = 8;
        
        // Scan local grid area around bot core (bounding box) instead of full array
        const startX = Math.max(0, Math.round(this.gridX) - radius);
        const endX = Math.min(size - 1, Math.round(this.gridX) + radius);
        const startY = Math.max(0, Math.round(this.gridY) - radius);
        const endY = Math.min(size - 1, Math.round(this.gridY) + radius);

        for (let y = startY; y <= endY; y++) {
          for (let x = startX; x <= endX; x++) {
            const cell = grid[y][x];
            if (!cell.isObstacle && cell.owner === 'player' && cell.val > 0.1) {
              const dist = Math.hypot(x - this.gridX, y - this.gridY);
              if (dist < radius) {
                const weight = cell.val / (dist + 1);
                if (weight > maxEnemyWeight) {
                  maxEnemyWeight = weight;
                  burstTargetX = x;
                  burstTargetY = y;
                }
              }
            }
          }
        }

        // Trigger burst if we find a juicy player nest
        if (maxEnemyWeight > 0.15) {
          shouldBurst = true;
        }
      } 
      else { // defensive style or panic
        // Trigger if territory is dropping below 35% or player ink is encroaching on core
        let nearEnemies = 0;
        const defenseRadius = 5;

        // Scan local grid area
        const startX = Math.max(0, Math.round(this.gridX) - defenseRadius);
        const endX = Math.min(size - 1, Math.round(this.gridX) + defenseRadius);
        const startY = Math.max(0, Math.round(this.gridY) - defenseRadius);
        const endY = Math.min(size - 1, Math.round(this.gridY) + defenseRadius);

        for (let y = startY; y <= endY; y++) {
          for (let x = startX; x <= endX; x++) {
            const cell = grid[y][x];
            if (!cell.isObstacle && cell.owner === 'player' && cell.val > 0.1) {
              if (Math.hypot(x - this.gridX, y - this.gridY) < defenseRadius) {
                nearEnemies++;
              }
            }
          }
        }

        if (botPct < 35 || nearEnemies > 4) {
          shouldBurst = true;
          // Burst centered near own core to push back invasion
          burstTargetX = this.gridX + (Math.random() - 0.5) * 2;
          burstTargetY = this.gridY + (Math.random() - 0.5) * 2;
        }
      }

      if (shouldBurst) {
        this.game.fireBotBurst(
          (burstTargetX + 0.5) * this.game.cellSize,
          (burstTargetY + 0.5) * this.game.cellSize
        );
      }
    }
  }

  // Count neutral cells nearby to encourage core expansion
  countNeutralNeighbors(grid, x, y, size) {
    let count = 0;
    const r = 2;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
          if (grid[ny][nx].owner === 'neutral' && !grid[ny][nx].isObstacle) {
            count++;
          }
        }
      }
    }
    return count;
  }

  // High score for cells near choke points and borders
  calculateDefensiveValue(grid, x, y, size) {
    let score = 0;
    const r = 2;
    let obstacleCount = 0;
    let enemyCount = 0;

    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
          if (grid[ny][nx].isObstacle) obstacleCount++;
          if (grid[ny][nx].owner === 'player') enemyCount++;
        }
      }
    }

    // High obstacles + high adjacent enemies = strategic choke point under threat!
    if (obstacleCount > 2) score += 2;
    if (enemyCount > 1) score += 3;
    
    return score;
  }

  // Immediate reaction when player bursts nearby (Hard/Insane only)
  onPlayerBurst(px, py) {
    if (this.difficulty === 'easy') return;
    
    const size = this.game.gridSize;
    const gridPX = px / this.game.cellSize;
    const gridPY = py / this.game.cellSize;
    const distToBotCore = Math.hypot(gridPX - this.gridX, gridPY - this.gridY);

    if (distToBotCore < 12) {
      // AI feels threatened!
      if (this.difficulty === 'insane') {
        // Trigger counter burst immediately if cooldown is off
        if (this.game.botBurstCooldown <= 0) {
          // Counter-burst targeted at player's burst front
          this.game.fireBotBurst(
            (this.gridX + (gridPX - this.gridX) * 0.4 + 0.5) * this.game.cellSize,
            (this.gridY + (gridPY - this.gridY) * 0.4 + 0.5) * this.game.cellSize
          );
        } else {
          // Snap aim vector directly to defend against the incoming blast
          this.aimAngle = Math.atan2(gridPY - this.gridY, gridPX - this.gridX);
        }
      } 
      else if (this.difficulty === 'hard') {
        // High probability reaction after minor delay
        setTimeout(() => {
          if (this.game.state !== 'playing' || this.game.isPaused) return;
          if (this.game.botBurstCooldown <= 0 && Math.random() < 0.75) {
            this.game.fireBotBurst(
              (this.gridX + (gridPX - this.gridX) * 0.3 + 0.5) * this.game.cellSize,
              (this.gridY + (gridPY - this.gridY) * 0.3 + 0.5) * this.game.cellSize
            );
          } else {
            this.aimAngle = Math.atan2(gridPY - this.gridY, gridPX - this.gridX);
          }
        }, 220); // 220ms reaction delay
      }
    }
  }
}
