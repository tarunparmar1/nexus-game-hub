// ============================================================================
// NEXUS ROBOT ARENA: CYBER WARFARE - Server-Authoritative 3D FPS Engine
// Free-For-All Deathmatch (up to 8 players), 5 Weapons, 6 Skills, Smart AI
// ============================================================================

export const RA_MAP = {
  halfSize: 44, // Arena spans -44..+44 on X and Z
  height: 16,
  // Shared solid obstacles (exact same layout rendered on client!)
  obstacles: [
    // Central raised platform + 4 stepped ramps
    { id: 'center_plat', x: 0, y: 0, z: 0, w: 12, h: 2.6, d: 12 },
    { id: 'ramp_n', x: 0, y: 0, z: -8, w: 5, h: 1.3, d: 4 },
    { id: 'ramp_s', x: 0, y: 0, z:  8, w: 5, h: 1.3, d: 4 },
    { id: 'ramp_w', x: -8, y: 0, z: 0, w: 4, h: 1.3, d: 5 },
    { id: 'ramp_e', x:  8, y: 0, z: 0, w: 4, h: 1.3, d: 5 },
    // 4 flanking towers
    { id: 'tower_nw', x: -20, y: 0, z: -20, w: 7, h: 8, d: 7 },
    { id: 'tower_ne', x:  20, y: 0, z: -20, w: 7, h: 8, d: 7 },
    { id: 'tower_sw', x: -20, y: 0, z:  20, w: 7, h: 8, d: 7 },
    { id: 'tower_se', x:  20, y: 0, z:  20, w: 7, h: 8, d: 7 },
    // Mid cover barriers
    { id: 'wall_n', x: 0, y: 0, z: -18, w: 14, h: 3.2, d: 1.8 },
    { id: 'wall_s', x: 0, y: 0, z:  18, w: 14, h: 3.2, d: 1.8 },
    { id: 'wall_w', x: -18, y: 0, z: 0, w: 1.8, h: 3.2, d: 14 },
    { id: 'wall_e', x:  18, y: 0, z: 0, w: 1.8, h: 3.2, d: 14 },
    // Outer bunker blocks
    { id: 'bunk_nw', x: -34, y: 0, z: -8, w: 4, h: 3.5, d: 8 },
    { id: 'bunk_ne', x:  34, y: 0, z:  8, w: 4, h: 3.5, d: 8 },
    { id: 'bunk_sw', x: -8, y: 0, z:  34, w: 8, h: 3.5, d: 4 },
    { id: 'bunk_se', x:  8, y: 0, z: -34, w: 8, h: 3.5, d: 4 }
  ],
  spawnPoints: [
    { x: -32, y: 1.2, z: -32 },
    { x:  32, y: 1.2, z: -32 },
    { x: -32, y: 1.2, z:  32 },
    { x:  32, y: 1.2, z:  32 },
    { x:   0, y: 1.2, z: -34 },
    { x:   0, y: 1.2, z:  34 },
    { x: -34, y: 1.2, z:   0 },
    { x:  34, y: 1.2, z:   0 }
  ]
};

export const WEAPONS = {
  plasma: {
    id: 'plasma', name: 'Gun (Rifle)', damage: 24, fireRate: 0.18,
    reloadTime: 1.4, magSize: 28, range: 85, spread: 0.015, pellets: 1, explosive: false
  },
  rocket: {
    id: 'rocket', name: 'Rocket Launcher', damage: 88, fireRate: 1.35,
    reloadTime: 2.1, magSize: 4, range: 80, spread: 0.01, pellets: 1, explosive: true, blastRadius: 8.5, speed: 44
  }
};

export const RA_SKILLS = {
  dash:       { cooldown: 5,  duration: 0.25 },
  shield:     { cooldown: 12, duration: 3.5 },
  overcharge: { cooldown: 14, duration: 4.5 },
  stealth:    { cooldown: 16, duration: 4.5 },
  emp:        { cooldown: 15, duration: 0.4, radius: 14, disableDuration: 3.5 },
  scan:       { cooldown: 14, duration: 4.5 }
};

const ROBOT_COLORS = [
  '#00f0ff', '#ff007f', '#00ff88', '#ffea00',
  '#a855f7', '#ff6a00', '#38bdf8', '#f43f5e'
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function pointInsideBox2D(x, z, radius, box) {
  const hw = box.w / 2 + radius;
  const hd = box.d / 2 + radius;
  return x > box.x - hw && x < box.x + hw && z > box.z - hd && z < box.z + hd;
}

function rayAABBIntersect(ox, oy, oz, dx, dy, dz, box, maxDist) {
  const minX = box.x - box.w / 2, maxX = box.x + box.w / 2;
  const minY = box.y,             maxY = box.y + box.h;
  const minZ = box.z - box.d / 2, maxZ = box.z + box.d / 2;

  let tmin = 0, tmax = maxDist;
  const axes = [[ox, dx, minX, maxX], [oy, dy, minY, maxY], [oz, dz, minZ, maxZ]];
  for (const [o, d, bmin, bmax] of axes) {
    if (Math.abs(d) < 1e-6) {
      if (o < bmin || o > bmax) return null;
    } else {
      let t1 = (bmin - o) / d;
      let t2 = (bmax - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin >= 0 && tmin <= maxDist ? tmin : null;
}

export class RobotArenaGame {
  constructor(roomCode, players, options = {}) {
    this.roomCode = roomCode;
    this.gameType = 'robot_arena';
    this.arenaId = options.arenaId || 'cyber_facility';
    this.duration = Math.max(60, Math.min(1800, Number(options.duration) || 300));
    this.killLimit = options.killLimit !== undefined ? Math.max(0, Number(options.killLimit)) : 25;
    this.abilitiesEnabled = options.abilitiesEnabled !== undefined ? Boolean(options.abilitiesEnabled) : true;
    this.respawnDelay = Math.max(1, Math.min(10, Number(options.respawnDelay) || 3));
    this.timeRemaining = this.duration;
    this.startedAt = Date.now();
    this.finished = false;
    this.winnerId = null;
    this.phase = 'countdown';
    this.phaseTimer = 3.0;

    this.robots = {};
    this.playerOrder = [];
    this.inputs = {};
    this.projectiles = [];
    this.killFeed = [];
    this.events = [];

    players.forEach((p, idx) => {
      const sp = RA_MAP.spawnPoints[idx % RA_MAP.spawnPoints.length];
      this.playerOrder.push(p.id);
      this.robots[p.id] = {
        id: p.id,
        username: p.username || `Unit_${idx + 1}`,
        avatar: p.avatar || 'arcade-robot',
        color: p.loadout?.robotColor || ROBOT_COLORS[idx % ROBOT_COLORS.length],
        modelId: p.loadout?.robotModelId || 'nexus_striker_bot',
        isBot: Boolean(p.isBot),
        difficulty: p.difficulty || 'medium',
        x: sp.x, y: sp.y, z: sp.z,
        vx: 0, vy: 0, vz: 0,
        yaw: Math.atan2(-sp.x, -sp.z),
        pitch: 0,
        onGround: true,
        crouching: false,
        sprinting: false,
        hp: 200, maxHp: 200,
        shield: 100, maxShield: 100,
        alive: true,
        respawnTimer: 0,
        spawnProtectTimer: 3.0,
        shieldRegenDelay: 0,
        weapon: 'plasma',
        ammo: {
          plasma: WEAPONS.plasma.magSize,
          rocket: WEAPONS.rocket.magSize
        },
        fireCooldown: 0,
        reloading: false,
        reloadTimer: 0,
        activeSkills: {},
        empDisabledTimer: 0,
        cooldowns: { dash: 0, shield: 0, overcharge: 0, stealth: 0, emp: 0, scan: 0 },
        kills: 0,
        deaths: 0,
        streak: 0,
        bestStreak: 0,
        damageDealt: 0,
        lastKillAt: 0,
        lastDamageBy: null,
        aiTargetTimer: 0,
        aiStrafeDir: 1,
        aiWaypoint: null
      };
      this.inputs[p.id] = {
        forward: false, backward: false, left: false, right: false,
        jump: false, sprint: false, crouch: false, firing: false,
        moveX: 0, moveZ: 0
      };
    });
  }

  handleInput(playerId, input) {
    const r = this.robots[playerId];
    if (!r || !input) return;
    if (typeof input.yaw === 'number' && Number.isFinite(input.yaw)) r.yaw = input.yaw;
    if (typeof input.pitch === 'number' && Number.isFinite(input.pitch)) r.pitch = clamp(input.pitch, -1.35, 1.35);

    this.inputs[playerId] = {
      forward: Boolean(input.forward),
      backward: Boolean(input.backward),
      left: Boolean(input.left),
      right: Boolean(input.right),
      jump: Boolean(input.jump),
      sprint: Boolean(input.sprint),
      crouch: Boolean(input.crouch),
      firing: Boolean(input.firing),
      moveX: clamp(Number(input.moveX) || 0, -1, 1),
      moveZ: clamp(Number(input.moveZ) || 0, -1, 1)
    };
  }

  switchWeapon(playerId, weaponId) {
    const r = this.robots[playerId];
    if (!r || !WEAPONS[weaponId] || r.weapon === weaponId) return;
    r.weapon = weaponId;
    r.reloading = false;
    r.reloadTimer = 0;
  }

  startReload(playerId) {
    const r = this.robots[playerId];
    if (!r || !r.alive || r.reloading) return;
    const w = WEAPONS[r.weapon];
    if (r.ammo[r.weapon] >= w.magSize) return;
    r.reloading = true;
    r.reloadTimer = w.reloadTime;
  }

  activateSkill(playerId, skill) {
    if (!this.abilitiesEnabled) return { success: false, error: 'Abilities disabled' };
    const r = this.robots[playerId];
    const cfg = RA_SKILLS[skill];
    if (!r || !r.alive || !cfg || this.phase !== 'playing') return { success: false };
    if (r.empDisabledTimer > 0) return { success: false, error: 'EMP Disabled' };
    if ((r.cooldowns[skill] || 0) > 0) return { success: false, error: 'Cooldown' };

    r.cooldowns[skill] = cfg.cooldown;
    r.activeSkills[skill] = cfg.duration;

    if (skill === 'dash') {
      const inp = this.inputs[playerId];
      let dx = -Math.sin(r.yaw);
      let dz = -Math.cos(r.yaw);
      if (inp.backward) { dx = -dx; dz = -dz; }
      r.vx += dx * 24;
      r.vz += dz * 24;
    } else if (skill === 'shield') {
      r.shield = r.maxShield;
    } else if (skill === 'emp') {
      for (const otherId of this.playerOrder) {
        if (otherId === playerId) continue;
        const o = this.robots[otherId];
        if (o.alive && Math.hypot(o.x - r.x, o.y - r.y, o.z - r.z) <= cfg.radius) {
          o.empDisabledTimer = cfg.disableDuration;
          o.shield = Math.max(0, o.shield - 20);
          delete o.activeSkills.shield;
          delete o.activeSkills.stealth;
        }
      }
      this.events.push({ type: 'emp', x: r.x, y: r.y, z: r.z, ts: Date.now() });
    }

    this.events.push({ type: 'skill', playerId, skill, ts: Date.now() });
    return { success: true };
  }

  tick(dt = 1 / 25) {
    if (this.finished) return;
    this.events = [];

    if (this.phase === 'countdown') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        this.phaseTimer = 0;
      }
      return;
    }

    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.endMatch();
      return;
    }

    for (const id of this.playerOrder) {
      const r = this.robots[id];
      if (!r.alive) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) this.respawnRobot(r);
        continue;
      }

      // Tick cooldowns, spawn protection & skills
      if (r.spawnProtectTimer > 0) r.spawnProtectTimer = Math.max(0, r.spawnProtectTimer - dt);
      if (r.empDisabledTimer > 0) r.empDisabledTimer = Math.max(0, r.empDisabledTimer - dt);
      for (const k of Object.keys(r.cooldowns)) {
        if (r.cooldowns[k] > 0) r.cooldowns[k] = Math.max(0, r.cooldowns[k] - dt);
      }
      for (const k of Object.keys(r.activeSkills)) {
        r.activeSkills[k] -= dt;
        if (r.activeSkills[k] <= 0) delete r.activeSkills[k];
      }

      // Shield passive regen after delay
      if (r.shieldRegenDelay > 0) r.shieldRegenDelay -= dt;
      else if (r.shield < r.maxShield) r.shield = Math.min(r.maxShield, r.shield + dt * 7);

      // Weapon cooldown & reload
      if (r.fireCooldown > 0) r.fireCooldown = Math.max(0, r.fireCooldown - dt);
      if (r.reloading) {
        r.reloadTimer -= dt;
        if (r.reloadTimer <= 0) {
          r.reloading = false;
          r.ammo[r.weapon] = WEAPONS[r.weapon].magSize;
        }
      }

      if (r.isBot) this.updateBotAI(r, dt);
      this.updateRobotPhysics(r, dt);

      if (this.inputs[r.id].firing) {
        this.fireWeapon(r);
      }
    }

    this.updateProjectiles(dt);
  }

  updateBotAI(r, dt) {
    const skillFactor = r.difficulty === 'easy' ? 0.45 : (r.difficulty === 'hard' || r.difficulty === 'master' ? 1.0 : 0.72);

    // Find closest visible alive opponent
    let target = null;
    let bestDist = Infinity;
    for (const id of this.playerOrder) {
      if (id === r.id) continue;
      const o = this.robots[id];
      if (!o.alive || (o.activeSkills.stealth && Math.hypot(o.x - r.x, o.z - r.z) > 12)) continue;
      const d = Math.hypot(o.x - r.x, o.z - r.z);
      if (d < bestDist) { bestDist = d; target = o; }
    }

    r.aiTargetTimer -= dt;
    if (r.aiTargetTimer <= 0) {
      r.aiTargetTimer = 1.2 + Math.random() * 1.4;
      r.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;
      const sp = RA_MAP.spawnPoints[Math.floor(Math.random() * RA_MAP.spawnPoints.length)];
      r.aiWaypoint = { x: sp.x * 0.65, z: sp.z * 0.65 };
    }

    let firing = false;
    let forward = false;
    let backward = false;
    let left = false;
    let right = false;

    if (target) {
      const dx = target.x - r.x;
      const dy = (target.y + 0.3) - (r.y + 0.3);
      const dz = target.z - r.z;
      const horiz = Math.hypot(dx, dz) || 1;
      const aimYaw = Math.atan2(-dx, -dz);
      const aimPitch = clamp(Math.atan2(dy, horiz), -0.9, 0.9);
      const jitter = (1 - skillFactor) * 0.16;

      r.yaw = aimYaw + (Math.random() - 0.5) * jitter;
      r.pitch = aimPitch + (Math.random() - 0.5) * jitter * 0.6;

      // Choose weapon based on range (Gun or Rocket Launcher)
      if (horiz > 18 && r.ammo.rocket > 0 && Math.random() < 0.03) r.weapon = 'rocket';
      else if (horiz < 12) r.weapon = 'plasma';
      else r.weapon = 'plasma';

      if (r.ammo[r.weapon] <= 0 && !r.reloading) this.startReload(r.id);

      forward = horiz > 16;
      backward = horiz < 8;
      left = r.aiStrafeDir < 0;
      right = r.aiStrafeDir > 0;
      firing = horiz < 55 && Math.random() < (0.45 + 0.45 * skillFactor);

      // AI skills
      if (r.hp < 50 && r.cooldowns.shield <= 0) this.activateSkill(r.id, 'shield');
      else if (horiz < 20 && r.cooldowns.overcharge <= 0 && Math.random() < 0.015 * skillFactor) this.activateSkill(r.id, 'overcharge');
      else if (horiz < 10 && r.cooldowns.emp <= 0 && Math.random() < 0.02 * skillFactor) this.activateSkill(r.id, 'emp');
    } else if (r.aiWaypoint) {
      const dx = r.aiWaypoint.x - r.x;
      const dz = r.aiWaypoint.z - r.z;
      r.yaw = Math.atan2(-dx, -dz);
      forward = true;
    }

    this.inputs[r.id] = {
      forward, backward, left, right,
      jump: Math.random() < 0.015,
      sprint: false, crouch: false, firing, moveX: 0, moveZ: 0
    };
  }

  updateRobotPhysics(r, dt) {
    const inp = this.inputs[r.id];
    r.crouching = Boolean(inp.crouch);
    r.sprinting = Boolean(inp.sprint && !r.crouching);

    const speed = r.crouching ? 6.5 : (r.sprinting ? 14.5 : 10.5);
    const fwdX = -Math.sin(r.yaw);
    const fwdZ = -Math.cos(r.yaw);
    const rightX = Math.cos(r.yaw);
    const rightZ = -Math.sin(r.yaw);

    let mx = inp.moveX !== 0 ? inp.moveX : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let mz = inp.moveZ !== 0 ? -inp.moveZ : (inp.forward ? 1 : 0) - (inp.backward ? 1 : 0);
    const mag = Math.hypot(mx, mz);
    if (mag > 1) { mx /= mag; mz /= mag; }

    const desiredVx = fwdX * mz * speed + rightX * mx * speed;
    const desiredVz = fwdZ * mz * speed + rightZ * mx * speed;

    r.vx += (desiredVx - r.vx) * Math.min(1, dt * 12);
    r.vz += (desiredVz - r.vz) * Math.min(1, dt * 12);

    // Jump
    if (inp.jump && r.onGround) {
      r.vy = 10.5;
      r.onGround = false;
    }
    r.vy -= 26 * dt;

    // Move X & resolve obstacle collisions
    const nextX = clamp(r.x + r.vx * dt, -RA_MAP.halfSize + 1.2, RA_MAP.halfSize - 1.2);
    let blockedX = false;
    for (const box of RA_MAP.obstacles) {
      if (r.y < box.y + box.h - 0.3 && pointInsideBox2D(nextX, r.z, 0.85, box)) {
        blockedX = true;
        break;
      }
    }
    if (!blockedX) r.x = nextX;
    else r.vx = 0;

    // Move Z & resolve obstacle collisions
    const nextZ = clamp(r.z + r.vz * dt, -RA_MAP.halfSize + 1.2, RA_MAP.halfSize - 1.2);
    let blockedZ = false;
    for (const box of RA_MAP.obstacles) {
      if (r.y < box.y + box.h - 0.3 && pointInsideBox2D(r.x, nextZ, 0.85, box)) {
        blockedZ = true;
        break;
      }
    }
    if (!blockedZ) r.z = nextZ;
    else r.vz = 0;

    // Move Y & land on floor or obstacle top
    r.y += r.vy * dt;
    let groundY = 1.2;
    for (const box of RA_MAP.obstacles) {
      if (pointInsideBox2D(r.x, r.z, 0.65, box) && r.y >= box.y + box.h - 0.8) {
        groundY = Math.max(groundY, box.y + box.h + 1.2);
      }
    }
    if (r.y <= groundY) {
      r.y = groundY;
      r.vy = 0;
      r.onGround = true;
    }
  }

  fireWeapon(r) {
    if (!r.alive || r.reloading || r.fireCooldown > 0) return;
    const w = WEAPONS[r.weapon];
    if (r.ammo[r.weapon] <= 0) {
      this.startReload(r.id);
      return;
    }

    r.ammo[r.weapon] -= 1;
    r.fireCooldown = w.fireRate;
    const overchargeMult = r.activeSkills.overcharge ? 1.55 : 1.0;

    // Eye position
    const ox = r.x;
    const oy = r.y + (r.crouching ? 0.3 : 0.7);
    const oz = r.z;

    if (w.explosive) {
      // Spawn rocket projectile
      const dx = -Math.sin(r.yaw) * Math.cos(r.pitch);
      const dy = Math.sin(r.pitch);
      const dz = -Math.cos(r.yaw) * Math.cos(r.pitch);
      this.projectiles.push({
        id: 'proj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        ownerId: r.id,
        x: ox + dx * 1.4, y: oy + dy * 1.4, z: oz + dz * 1.4,
        vx: dx * w.speed, vy: dy * w.speed, vz: dz * w.speed,
        damage: w.damage * overchargeMult,
        blastRadius: w.blastRadius,
        life: 2.5
      });
      this.events.push({ type: 'shot', shooterId: r.id, weapon: r.weapon, ox, oy, oz, ex: ox + dx * 4, ey: oy + dy * 4, ez: oz + dz * 4, ts: Date.now() });
      return;
    }

    // Hitscan pellets (server-authoritative raycast)
    for (let p = 0; p < w.pellets; p++) {
      const yawSpread = r.yaw + (Math.random() - 0.5) * w.spread;
      const pitchSpread = r.pitch + (Math.random() - 0.5) * w.spread;
      const dx = -Math.sin(yawSpread) * Math.cos(pitchSpread);
      const dy = Math.sin(pitchSpread);
      const dz = -Math.cos(yawSpread) * Math.cos(pitchSpread);

      let maxDist = w.range;
      for (const box of RA_MAP.obstacles) {
        const hitT = rayAABBIntersect(ox, oy, oz, dx, dy, dz, box, maxDist);
        if (hitT !== null && hitT < maxDist) maxDist = hitT;
      }

      let hitRobot = null;
      let hitDist = maxDist;
      for (const id of this.playerOrder) {
        if (id === r.id) continue;
        const target = this.robots[id];
        if (!target.alive) continue;

        // Sphere-ray hit check around robot torso
        const cx = target.x;
        const cy = target.y + 0.15;
        const cz = target.z;
        const toX = cx - ox, toY = cy - oy, toZ = cz - oz;
        const proj = toX * dx + toY * dy + toZ * dz;
        if (proj < 0 || proj > hitDist) continue;
        const px = ox + dx * proj, py = oy + dy * proj, pz = oz + dz * proj;
        const distToCenter = Math.hypot(px - cx, (py - cy) * 0.72, pz - cz);
        if (distToCenter < 1.15) {
          hitDist = proj;
          hitRobot = target;
        }
      }

      const ex = ox + dx * hitDist;
      const ey = oy + dy * hitDist;
      const ez = oz + dz * hitDist;

      if (hitRobot) {
        this.applyDamage(hitRobot, r, w.damage * overchargeMult);
      }

      if (p === 0 || hitRobot) {
        this.events.push({
          type: 'shot', shooterId: r.id, weapon: r.weapon,
          ox, oy, oz, ex, ey, ez, hit: Boolean(hitRobot), ts: Date.now()
        });
      }
    }
  }

  updateProjectiles(dt) {
    const remaining = [];
    for (const proj of this.projectiles) {
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.z += proj.vz * dt;
      proj.life -= dt;

      let exploded = proj.life <= 0 || proj.y <= 0.1 || Math.abs(proj.x) > RA_MAP.halfSize || Math.abs(proj.z) > RA_MAP.halfSize;
      if (!exploded) {
        for (const box of RA_MAP.obstacles) {
          if (proj.y < box.y + box.h && pointInsideBox2D(proj.x, proj.z, 0.35, box)) {
            exploded = true;
            break;
          }
        }
      }
      if (!exploded) {
        for (const id of this.playerOrder) {
          if (id === proj.ownerId) continue;
          const t = this.robots[id];
          if (t.alive && Math.hypot(t.x - proj.x, t.y - proj.y, t.z - proj.z) < 1.45) {
            exploded = true;
            break;
          }
        }
      }

      if (exploded) {
        const owner = this.robots[proj.ownerId];
        for (const id of this.playerOrder) {
          const t = this.robots[id];
          if (!t.alive) continue;
          const d = Math.hypot(t.x - proj.x, t.y - proj.y, t.z - proj.z);
          if (d <= proj.blastRadius) {
            const falloff = 1 - (d / proj.blastRadius) * 0.65;
            const dmg = proj.damage * falloff * (id === proj.ownerId ? 0.35 : 1);
            this.applyDamage(t, owner, dmg);
          }
        }
        this.events.push({ type: 'explosion', x: proj.x, y: proj.y, z: proj.z, ts: Date.now() });
      } else {
        remaining.push(proj);
      }
    }
    this.projectiles = remaining;
  }

  applyDamage(victim, attacker, amount) {
    if (!victim.alive) return;
    if (victim.spawnProtectTimer > 0) return; // 3s spawn protection: no damage
    let dmg = amount;
    if (victim.activeSkills.shield) dmg *= 0.2;

    victim.shieldRegenDelay = 4.0;
    victim.lastDamageBy = attacker?.id || null;

    if (victim.shield > 0) {
      const absorbed = Math.min(victim.shield, dmg);
      victim.shield -= absorbed;
      dmg -= absorbed;
    }
    victim.hp -= dmg;

    this.events.push({ type: 'damage', victimId: victim.id, attackerId: attacker?.id, amount: Math.round(amount), ts: Date.now() });
    if (attacker && attacker.id !== victim.id) {
      attacker.damageDealt += Math.round(amount);
    }

    if (victim.hp <= 0) {
      victim.hp = 0;
      victim.alive = false;
      victim.deaths += 1;
      victim.streak = 0;
      victim.respawnTimer = this.respawnDelay;

      if (attacker && attacker.id !== victim.id) {
        attacker.kills += 1;
        attacker.streak += 1;
        attacker.bestStreak = Math.max(attacker.bestStreak, attacker.streak);
        attacker.lastKillAt = Date.now();
        if (this.killLimit > 0 && attacker.kills >= this.killLimit) {
          this.endMatch();
        }
      }

      const feedEntry = {
        id: 'kf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        killerId: attacker?.id || null,
        killerName: attacker?.username || 'Arena',
        victimId: victim.id,
        victimName: victim.username,
        weapon: attacker?.weapon || 'plasma',
        ts: Date.now()
      };
      this.killFeed.unshift(feedEntry);
      if (this.killFeed.length > 6) this.killFeed.pop();
      this.events.push({ type: 'kill', ...feedEntry });
    }
  }

  respawnRobot(r) {
    // Pick spawn point farthest from alive opponents
    let bestSp = RA_MAP.spawnPoints[0];
    let bestMinDist = -1;
    for (const sp of RA_MAP.spawnPoints) {
      let minDist = Infinity;
      for (const id of this.playerOrder) {
        if (id === r.id) continue;
        const o = this.robots[id];
        if (o.alive) minDist = Math.min(minDist, Math.hypot(o.x - sp.x, o.z - sp.z));
      }
      if (minDist > bestMinDist) { bestMinDist = minDist; bestSp = sp; }
    }
    r.x = bestSp.x;
    r.y = bestSp.y;
    r.z = bestSp.z;
    r.vx = 0; r.vy = 0; r.vz = 0;
    r.hp = r.maxHp;
    r.shield = r.maxShield;
    r.alive = true;
    r.reloading = false;
    r.empDisabledTimer = 0;
    r.spawnProtectTimer = 3.0; // No damage for 3 seconds on respawn
    for (const w of Object.keys(WEAPONS)) r.ammo[w] = WEAPONS[w].magSize;
  }

  getRankings() {
    return Object.values(this.robots)
      .sort((a, b) => {
        if (b.kills !== a.kills) return b.kills - a.kills;
        if (a.deaths !== b.deaths) return a.deaths - b.deaths; // Tie-breaker: fewer deaths
        if (a.lastKillAt !== b.lastKillAt) return a.lastKillAt - b.lastKillAt; // Earlier achievement
        return b.damageDealt - a.damageDealt;
      })
      .map(r => ({
        id: r.id,
        username: r.username,
        avatar: r.avatar,
        color: r.color,
        kills: r.kills,
        deaths: r.deaths,
        kd: r.deaths > 0 ? Number((r.kills / r.deaths).toFixed(2)) : r.kills,
        bestStreak: r.bestStreak,
        damageDealt: r.damageDealt
      }));
  }

  endMatch() {
    this.finished = true;
    this.phase = 'ended';
    const rankings = this.getRankings();
    this.winnerId = rankings[0]?.id || null;
  }

  getResults() {
    return {
      gameType: 'robot_arena',
      winnerId: this.winnerId,
      rankings: this.getRankings(),
      durationSec: Math.max(1, (Date.now() - this.startedAt) / 1000)
    };
  }

  getState() {
    return {
      roomCode: this.roomCode,
      arenaId: this.arenaId,
      phase: this.phase,
      phaseTimer: Math.max(0, Number(this.phaseTimer.toFixed(1))),
      timeRemaining: Math.max(0, Number(this.timeRemaining.toFixed(1))),
      killLimit: this.killLimit,
      abilitiesEnabled: this.abilitiesEnabled,
      killFeed: this.killFeed,
      leaderboard: this.getRankings(),
      projectiles: this.projectiles.map(p => ({
        id: p.id, x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)), z: Number(p.z.toFixed(2))
      })),
      robots: this.playerOrder.map(id => {
        const r = this.robots[id];
        return {
          id: r.id,
          username: r.username,
          color: r.color,
          modelId: r.modelId || 'nexus_striker_bot',
          isBot: r.isBot,
          x: Number(r.x.toFixed(2)),
          y: Number(r.y.toFixed(2)),
          z: Number(r.z.toFixed(2)),
          yaw: Number(r.yaw.toFixed(3)),
          pitch: Number(r.pitch.toFixed(2)),
          crouching: r.crouching,
          hp: Math.round(r.hp),
          maxHp: r.maxHp,
          shield: Math.round(r.shield),
          maxShield: r.maxShield,
          alive: r.alive,
          respawnTimer: Number(r.respawnTimer.toFixed(1)),
          spawnProtected: r.spawnProtectTimer > 0,
          spawnProtectLeft: Number(r.spawnProtectTimer.toFixed(1)),
          weapon: r.weapon,
          ammo: r.ammo[r.weapon],
          maxAmmo: WEAPONS[r.weapon].magSize,
          reloading: r.reloading,
          empDisabled: r.empDisabledTimer > 0,
          activeSkills: Object.keys(r.activeSkills),
          cooldowns: {
            dash: Number(r.cooldowns.dash.toFixed(1)),
            shield: Number(r.cooldowns.shield.toFixed(1)),
            overcharge: Number(r.cooldowns.overcharge.toFixed(1)),
            stealth: Number(r.cooldowns.stealth.toFixed(1)),
            emp: Number(r.cooldowns.emp.toFixed(1)),
            scan: Number(r.cooldowns.scan.toFixed(1))
          },
          kills: r.kills,
          deaths: r.deaths,
          streak: r.streak
        };
      }),
      events: this.events
    };
  }
}
