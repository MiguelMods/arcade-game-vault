// Claude Touch This: ROCAS engine (SPEC 04). No React, no window, document or localStorage here.
export const ROCAS_WIDTH = 800;
export const ROCAS_HEIGHT = 600;

export type RocasInput = {
  left: boolean;
  right: boolean;
  thrust: boolean;
};

export type RocasStats = {
  score: number;
  lives: number;
  level: number;
  isOver: boolean;
};

export type RocasColors = {
  ship: string;
  rock: string;
  bullet: string;
  powerUp: string;
  flame: string;
};

type RockSize = 1 | 2 | 3;

// Speeds are in units per second, times in seconds, angles in radians
const SHIP_RADIUS = 12;
const SHIP_NOSE = 21;
const SHIP_TURN_SPEED = 3.5;
const SHIP_THRUST = 260;
const SHIP_DRAG = 0.987; // Per frame at 60 fps
const INVINCIBLE_TIME = 3;
const SHOOT_COOLDOWN = 0.2;
const TRIPLE_SPREAD = 0.18;

const BULLET_SPEED = 520;
const BULLET_TTL = 1.1;
const BULLET_RADIUS = 2;

const ROCK_RADIUS: Record<RockSize, number> = { 1: 16, 2: 30, 3: 50 };
const ROCK_SPEED: Record<RockSize, number> = { 1: 85, 2: 55, 3: 32 };

const POWER_UP_RADIUS = 12;
const POWER_UP_TTL = 12;

const wrap = (value: number, max: number) => ((value % max) + max) % max;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));

/** Blinks 4 times per second as the timer goes down. */
const isBlinkedOff = (timer: number) => Math.floor(timer * 8) % 2 === 0;

class Bullet {
  x: number;
  y: number;
  dead = false;
  private vx: number;
  private vy: number;
  private ttl = BULLET_TTL;

  constructor(x: number, y: number, angle: number) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * BULLET_SPEED;
    this.vy = Math.sin(angle) * BULLET_SPEED;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, ROCAS_WIDTH);
    this.y = wrap(this.y + this.vy * dt, ROCAS_HEIGHT);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: CanvasRenderingContext2D, colors: RocasColors) {
    ctx.fillStyle = colors.bullet;
    ctx.beginPath();
    ctx.arc(this.x, this.y, BULLET_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
}

class Rock {
  x: number;
  y: number;
  dead = false;
  readonly size: RockSize;
  readonly radius: number;
  private vx: number;
  private vy: number;
  private rotation = rand(0, Math.PI * 2);
  private rotationSpeed = rand(-1.2, 1.2);
  private vertices: [number, number][] = [];

  constructor(x: number, y: number, size: RockSize) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.radius = ROCK_RADIUS[size];

    const angle = rand(0, Math.PI * 2);
    const speed = ROCK_SPEED[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    // Irregular polygon
    const vertexCount = randInt(8, 13);
    for (let i = 0; i < vertexCount; i++) {
      const vertexAngle = (i / vertexCount) * Math.PI * 2;
      const distance = this.radius * rand(0.6, 1);
      this.vertices.push([
        Math.cos(vertexAngle) * distance,
        Math.sin(vertexAngle) * distance,
      ]);
    }
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, ROCAS_WIDTH);
    this.y = wrap(this.y + this.vy * dt, ROCAS_HEIGHT);
    this.rotation += this.rotationSpeed * dt;
  }

  /** Returns the two smaller rocks, or none when this one is already small. */
  split(): Rock[] {
    if (this.size === 1) return [];
    const smallerSize: RockSize = this.size === 3 ? 2 : 1;
    return [
      new Rock(this.x, this.y, smallerSize),
      new Rock(this.x, this.y, smallerSize),
    ];
  }

  draw(ctx: CanvasRenderingContext2D, colors: RocasColors) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.strokeStyle = colors.rock;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const [x, y] of this.vertices) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

class PowerUp {
  x: number;
  y: number;
  dead = false;
  readonly radius = POWER_UP_RADIUS;
  private vx: number;
  private vy: number;
  private ttl = POWER_UP_TTL;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, ROCAS_WIDTH);
    this.y = wrap(this.y + this.vy * dt, ROCAS_HEIGHT);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: CanvasRenderingContext2D, colors: RocasColors) {
    // Blinks during its last 2 seconds
    if (this.ttl < 2 && isBlinkedOff(this.ttl)) return;

    // Driven by ttl, not by the clock, so it also stops while paused
    const halfSide = this.radius * (0.85 + Math.sin(this.ttl / 0.15) * 0.15);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = colors.powerUp;
    ctx.lineWidth = 2;
    ctx.strokeRect(-halfSide, -halfSide, halfSide * 2, halfSide * 2);
    ctx.restore();

    ctx.fillStyle = colors.powerUp;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("3X", this.x, this.y);
  }
}

class Ship {
  x = ROCAS_WIDTH / 2;
  y = ROCAS_HEIGHT / 2;
  dead = false;
  invincible = INVINCIBLE_TIME;
  tripleShot = 0; // Seconds left
  readonly radius = SHIP_RADIUS;
  private angle = -Math.PI / 2;
  private vx = 0;
  private vy = 0;
  private thrusting = false;
  private shootCooldown = 0;

  /** Back to the center. The triple shot is kept, as in the original game. */
  reset() {
    this.x = ROCAS_WIDTH / 2;
    this.y = ROCAS_HEIGHT / 2;
    this.dead = false;
    this.invincible = INVINCIBLE_TIME;
    this.angle = -Math.PI / 2;
    this.vx = 0;
    this.vy = 0;
    this.thrusting = false;
    this.shootCooldown = 0;
  }

  update(dt: number, input: RocasInput) {
    if (this.dead) return;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.tripleShot > 0) this.tripleShot -= dt;

    if (input.left) this.angle -= SHIP_TURN_SPEED * dt;
    if (input.right) this.angle += SHIP_TURN_SPEED * dt;

    this.thrusting = input.thrust;
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * SHIP_THRUST * dt;
      this.vy += Math.sin(this.angle) * SHIP_THRUST * dt;
    }

    // Same drag per second at any refresh rate
    const drag = SHIP_DRAG ** (dt * 60);
    this.vx *= drag;
    this.vy *= drag;
    this.x = wrap(this.x + this.vx * dt, ROCAS_WIDTH);
    this.y = wrap(this.y + this.vy * dt, ROCAS_HEIGHT);
  }

  /** Returns the new bullets: none while cooling down, three with the triple shot. */
  shoot(): Bullet[] {
    if (this.dead || this.shootCooldown > 0) return [];
    this.shootCooldown = SHOOT_COOLDOWN;

    const noseX = this.x + Math.cos(this.angle) * SHIP_NOSE;
    const noseY = this.y + Math.sin(this.angle) * SHIP_NOSE;
    const offsets =
      this.tripleShot > 0 ? [-TRIPLE_SPREAD, 0, TRIPLE_SPREAD] : [0];
    return offsets.map(
      (offset) => new Bullet(noseX, noseY, this.angle + offset),
    );
  }

  draw(ctx: CanvasRenderingContext2D, colors: RocasColors) {
    if (this.dead) return;
    if (this.invincible > 0 && isBlinkedOff(this.invincible)) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = colors.ship;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";

    // Triangle with a rear notch
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 9);
    ctx.closePath();
    ctx.stroke();

    // Flickering flame
    if (this.thrusting && Math.random() > 0.35) {
      ctx.strokeStyle = colors.flame;
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8, 4);
      ctx.stroke();
    }

    ctx.restore();
  }
}

/** One spark of an explosion. */
class Particle {
  dead = false;
  private x: number;
  private y: number;
  private vx: number;
  private vy: number;
  private readonly life = rand(0.4, 1.1);
  private ttl = this.life;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: CanvasRenderingContext2D, colors: RocasColors) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.ttl / this.life);
    ctx.strokeStyle = colors.rock;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
    ctx.restore();
  }
}

const START_LIVES = 3;
const MAX_DT = 0.05;
const RESPAWN_DELAY = 2;
const SAFE_DISTANCE = 130; // New rocks never appear closer to the center
const ROCK_POINTS: Record<RockSize, number> = { 1: 100, 2: 50, 3: 20 };
const TRIPLE_SHOT_TIME = 5;
const POWER_UP_CHANCE = 0.15;
const POWER_UP_GUARANTEED_KILLS = 5;

type Point = { x: number; y: number };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const isAlive = (item: { dead: boolean }) => !item.dead;

/** Claude Touch This: one full match. Create a new instance to play again. */
export class RocasGame {
  /** Replaced by a new object only when a value changes, so it can be compared by reference. */
  stats: RocasStats = { score: 0, lives: START_LIVES, level: 1, isOver: false };

  private ship = new Ship();
  private bullets: Bullet[] = [];
  private rocks: Rock[] = [];
  private particles: Particle[] = [];
  private powerUps: PowerUp[] = [];
  private respawnTimer = 0;
  private hasDroppedPowerUp = false;
  private killsThisLevel = 0;

  constructor() {
    this.spawnRocks(4);
  }

  update(dt: number, input: RocasInput) {
    const step = Math.min(dt, MAX_DT);

    this.particles.forEach((particle) => particle.update(step));
    this.particles = this.particles.filter(isAlive);
    if (this.stats.isOver) return;

    this.rocks.forEach((rock) => rock.update(step));

    // As in the original game, bullets and the capsule wait until the ship is back
    if (this.ship.dead) {
      this.respawnTimer -= step;
      if (this.respawnTimer <= 0) this.ship.reset();
      return;
    }

    this.ship.update(step, input);
    this.bullets.forEach((bullet) => bullet.update(step));
    this.powerUps.forEach((powerUp) => powerUp.update(step));
    this.bullets = this.bullets.filter(isAlive);
    this.powerUps = this.powerUps.filter(isAlive);

    this.collectPowerUps();
    this.hitRocks();
    this.checkShipCrash();
    if (this.rocks.length === 0) this.startNextLevel();
  }

  /** Call once per key press or tap. */
  shoot() {
    if (this.stats.isOver) return;
    this.bullets.push(...this.ship.shoot());
  }

  draw(ctx: CanvasRenderingContext2D, colors: RocasColors) {
    ctx.clearRect(0, 0, ROCAS_WIDTH, ROCAS_HEIGHT);
    this.particles.forEach((particle) => particle.draw(ctx, colors));
    this.rocks.forEach((rock) => rock.draw(ctx, colors));
    this.powerUps.forEach((powerUp) => powerUp.draw(ctx, colors));
    this.bullets.forEach((bullet) => bullet.draw(ctx, colors));
    this.ship.draw(ctx, colors);

    if (this.ship.tripleShot > 0) {
      ctx.fillStyle = colors.powerUp;
      ctx.font = "bold 18px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(`3X ${this.ship.tripleShot.toFixed(1)}s`, 14, 28);
    }
  }

  private spawnRocks(count: number) {
    const center = { x: ROCAS_WIDTH / 2, y: ROCAS_HEIGHT / 2 };
    for (let i = 0; i < count; i++) {
      let position: Point;
      do {
        position = { x: rand(0, ROCAS_WIDTH), y: rand(0, ROCAS_HEIGHT) };
      } while (distance(position, center) < SAFE_DISTANCE);
      this.rocks.push(new Rock(position.x, position.y, 3));
    }
  }

  private startNextLevel() {
    const level = this.stats.level + 1;
    this.stats = { ...this.stats, level };
    this.bullets = [];
    this.particles = [];
    this.powerUps = [];
    this.hasDroppedPowerUp = false;
    this.killsThisLevel = 0;
    this.ship.reset();
    this.spawnRocks(3 + level);
  }

  private explode(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) this.particles.push(new Particle(x, y));
  }

  private collectPowerUps() {
    for (const powerUp of this.powerUps) {
      if (distance(this.ship, powerUp) >= this.ship.radius + powerUp.radius)
        continue;
      powerUp.dead = true;
      this.ship.tripleShot = TRIPLE_SHOT_TIME;
    }
    this.powerUps = this.powerUps.filter(isAlive);
  }

  private hitRocks() {
    const newRocks: Rock[] = [];
    let points = 0;

    for (const bullet of this.bullets) {
      const rock = this.rocks.find(
        (item) => !item.dead && distance(bullet, item) < item.radius,
      );
      if (!rock) continue;
      bullet.dead = true;
      rock.dead = true;
      points += ROCK_POINTS[rock.size];
      this.explode(rock.x, rock.y, rock.size * 5);
      newRocks.push(...rock.split());
      this.maybeDropPowerUp(rock);
    }

    if (points === 0) return;
    this.stats = { ...this.stats, score: this.stats.score + points };
    this.rocks = [...this.rocks.filter(isAlive), ...newRocks];
    this.bullets = this.bullets.filter(isAlive);
  }

  /** One capsule per level: by chance, or for sure on the fifth rock. */
  private maybeDropPowerUp(rock: Rock) {
    if (this.hasDroppedPowerUp) return;
    this.killsThisLevel++;
    const isGuaranteed = this.killsThisLevel >= POWER_UP_GUARANTEED_KILLS;
    if (!isGuaranteed && Math.random() >= POWER_UP_CHANCE) return;
    this.powerUps.push(new PowerUp(rock.x, rock.y));
    this.hasDroppedPowerUp = true;
  }

  private checkShipCrash() {
    if (this.ship.invincible > 0) return;
    // Rocks are irregular, so their hit circle is a bit smaller than their radius
    const hasCrashed = this.rocks.some(
      (rock) =>
        distance(this.ship, rock) < this.ship.radius + rock.radius * 0.82,
    );
    if (!hasCrashed) return;

    this.explode(this.ship.x, this.ship.y, 14);
    this.ship.dead = true;
    this.respawnTimer = RESPAWN_DELAY;
    const lives = this.stats.lives - 1;
    this.stats = { ...this.stats, lives, isOver: lives <= 0 };
  }
}
