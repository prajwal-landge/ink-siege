class Particle {
  constructor(x, y, vx, vy, color, type, life = 1.0) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.type = type; // 'ink', 'spark', 'ripple', 'bubble'
    this.maxLife = life;
    this.life = life; // Ranges from 1.0 to 0.0
    
    // Type-specific properties
    this.radius = type === 'ink' ? Math.random() * 8 + 4 : Math.random() * 2 + 1;
    this.colorMix = Math.random() > 0.5;
    this.angle = Math.random() * Math.PI * 2;
    this.angularVelocity = (Math.random() - 0.5) * 0.1;
    this.decay = Math.random() * 0.03 + 0.015;
  }

  update(dt) {
    this.x += this.vx;
    this.y += this.vy;
    
    // Friction/deceleration
    if (this.type === 'ink') {
      this.vx *= 0.94;
      this.vy *= 0.94;
      this.radius += 0.05; // Slightly expand ink as it bleeds
    } else if (this.type === 'spark') {
      this.vx *= 0.97;
      this.vy *= 0.97;
      this.vy += 0.08; // Add slight gravity to sparks
    } else if (this.type === 'bubble') {
      this.vx *= 0.96;
      this.vy *= 0.96;
      this.radius *= 0.98; // Bubbles shrink
    } else if (this.type === 'ripple') {
      this.radius += 3.5; // Ripples expand rapidly
    }

    this.angle += this.angularVelocity;
    this.life -= this.decay * (dt / 16.67); // Adjust decay based on frametime
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life);
    ctx.save();
    
    if (this.type === 'ink') {
      ctx.fillStyle = this.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    } 
    else if (this.type === 'spark') {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = alpha;
      ctx.shadowBlur = 8;
      ctx.shadowColor = this.color;
      
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x - this.vx * 2, this.y - this.vy * 2);
      ctx.stroke();
    }
    else if (this.type === 'bubble') {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = alpha * 0.7;
      
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    else if (this.type === 'ripple') {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 3 * alpha;
      ctx.globalAlpha = alpha;
      ctx.shadowBlur = 10;
      ctx.shadowColor = this.color;
      
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  clear() {
    this.particles = [];
  }

  addParticle(p) {
    if (this.particles.length > 300) {
      // Keep performance premium, shift oldest spark/bubble if pool is full
      this.particles.shift();
    }
    this.particles.push(p);
  }

  // Large ink splash from bursts
  spawnInkSplash(x, y, color, count = 20, maxSpeed = 8) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * maxSpeed + 2;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const p = new Particle(x, y, vx, vy, color, 'ink', 1.0);
      // Ink decays slower
      p.decay = Math.random() * 0.015 + 0.01;
      this.addParticle(p);
    }
  }

  // Shards flying from friction clashes
  spawnClashSparks(x, y, playerColor, botColor, count = 5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 3;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const color = Math.random() > 0.5 ? playerColor : botColor;
      const p = new Particle(x, y, vx, vy, color, 'spark', 0.8);
      p.decay = Math.random() * 0.04 + 0.03;
      this.addParticle(p);
    }
  }

  // Expanding shockwave ripple
  spawnRipple(x, y, color, startRadius = 5) {
    const p = new Particle(x, y, 0, 0, color, 'ripple', 0.7);
    p.radius = startRadius;
    p.decay = 0.025;
    this.addParticle(p);
  }

  // Small direction bubbles trailing from cores
  spawnAimTrail(x, y, angle, color) {
    const speed = Math.random() * 1.5 + 0.5;
    // Add noise to angle
    const spreadAngle = angle + (Math.random() - 0.5) * 0.4;
    const vx = Math.cos(spreadAngle) * speed;
    const vy = Math.sin(spreadAngle) * speed;
    const p = new Particle(x, y, vx, vy, color, 'bubble', 0.6);
    p.decay = 0.04;
    this.addParticle(p);
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.update(dt);
      if (p.life <= 0 || p.radius <= 0.1) {
        this.particles.splice(i, 1);
      }
    }
  }

  // Draw ink particles (which are filtered by goo effect)
  drawInk(ctx) {
    const inkParticles = this.particles.filter(p => p.type === 'ink');
    for (let i = 0; i < inkParticles.length; i++) {
      inkParticles[i].draw(ctx);
    }
  }

  // Draw sharp UI indicators and electric clash sparks
  drawUI(ctx) {
    const uiParticles = this.particles.filter(p => p.type !== 'ink');
    for (let i = 0; i < uiParticles.length; i++) {
      uiParticles[i].draw(ctx);
    }
  }
}

// Global particle system singleton
const fx = new ParticleSystem();
