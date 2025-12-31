
import { WeaponType, Point, Weapon, EnemyState, LevelData, MaskType } from '../types';
import { COLORS, WEAPONS, LEVELS, THEMES, MASKS } from '../constants';
import { checkCircleRectCollision, getDistance, playSound } from './Utils';

class Particle {
  x: number; y: number; vx: number; vy: number; life: number; color: string; size: number;
  constructor(x: number, y: number, angle: number, speed: number, color: string, size?: number) {
    this.x = x; this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = 1.0; this.color = color;
    this.size = size ?? Math.random() * 3 + 2;
  }
  update() {
    this.x += this.vx; this.y += this.vy;
    this.vx *= 0.95; this.vy *= 0.95;
    this.life -= 0.015;
  }
}

class Door {
  x: number; y: number; w: number; h: number; angle: number; targetAngle: number;
  constructor(x: number, y: number, w: number, h: number) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.angle = 0; this.targetAngle = 0;
  }
  update() {
    this.angle += (this.targetAngle - this.angle) * 0.15;
  }
}

class Wall {
  x: number; y: number; w: number; h: number;
  constructor(x: number, y: number, w: number, h: number) {
    this.x = x; this.y = y; this.w = w; this.h = h;
  }
}

class Furniture {
  x: number; y: number; w: number; h: number; type: string; isDestroyed: boolean = false;
  constructor(x: number, y: number, w: number, h: number, type: string) {
    this.x = x; this.y = y; this.w = w; this.h = h; this.type = type;
  }
}

class GroundWeapon {
  x: number; y: number; type: WeaponType; ammo: number;
  vx: number = 0; vy: number = 0; friction: number = 0.92; isThrown: boolean = false;
  constructor(x: number, y: number, type: WeaponType, ammo?: number) {
    this.x = x; this.y = y; this.type = type;
    this.ammo = ammo ?? WEAPONS[type].maxAmmo;
  }
  update() {
    this.x += this.vx; this.y += this.vy;
    this.vx *= this.friction; this.vy *= this.friction;
    if (Math.abs(this.vx) < 0.1) this.isThrown = false;
  }
}

class Bullet {
  x: number; y: number; vx: number; vy: number; damage: number; owner: 'player' | 'enemy'; 
  isGovno: boolean = false; isWhiteFluid: boolean = false;
  constructor(x: number, y: number, angle: number, speed: number, damage: number, owner: 'player' | 'enemy', isGovno = false, isWhiteFluid = false) {
    this.x = x; this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.damage = damage; this.owner = owner; 
    this.isGovno = isGovno; this.isWhiteFluid = isWhiteFluid;
  }
}

class Enemy {
  x: number; y: number; type: WeaponType; hp: number; angle: number;
  weapon: Weapon; lastShot: number; state: EnemyState;
  legPhase: number = 0; stunTime: number = 0; evadeTime: number = 0;
  targetFurniture: Furniture | null = null;
  isMinion: boolean = false;
  constructor(x: number, y: number, type: WeaponType, isMinion = false) {
    this.x = x; this.y = y; this.type = type;
    this.isMinion = isMinion;
    this.weapon = { ...WEAPONS[type] };
    if (isMinion) {
        this.hp = 30;
        this.weapon.damage = 15;
        this.weapon.fireRate = 600;
    } else {
        this.hp = type === WeaponType.KATANA ? 500 : (type === WeaponType.BROOM || type === WeaponType.GOVNO ? 1000 : 100);
    }
    this.angle = 0; this.lastShot = 0; this.state = EnemyState.IDLE;
  }
}

export class GameEngine {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  bloodCanvas: HTMLCanvasElement; bloodCtx: CanvasRenderingContext2D;
  
  player = { 
    x: 100, y: 100, radius: 18, angle: 0, 
    weapon: { ...WEAPONS[WeaponType.FISTS] } as Weapon,
    lastShot: 0, hp: 100, maxHp: 100, armor: 0, isDashing: false, dashTime: 0,
    legPhase: 0, combo: 0, lastKillTime: 0, weaponVariety: new Set<WeaponType>(),
    lastUltTime: 0,
    speed: 5.8,
    mask: MaskType.BOGDAV,
    // Cheat states
    godMode: false,
    infiniteAmmo: false
  };

  keys: Record<string, boolean> = {}; mouse: Point = { x: 0, y: 0 };
  enemies: Enemy[] = []; bullets: Bullet[] = []; walls: Wall[] = [];
  doors: Door[] = []; furniture: Furniture[] = []; groundWeapons: GroundWeapon[] = [];
  particles: Particle[] = [];
  
  levelIndex = 0; santaPos: Point = { x: 50, y: 50 }; santaGaveGift = false;
  shakeAmount = 0; vhsTime = 0; flashOpacity = 0;
  startTime: number = 0; killCount: number = 0; deaths: number = 0;
  destroyedTreesByBoss = 0;
  lastMinionSpawn = 0;
  ultVisualAlpha = 0;

  onLevelComplete: (stats: any) => void;
  onGameOver: () => void;

  constructor(canvas: HTMLCanvasElement, onLevelComplete: (stats: any) => void, onGameOver: () => void) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d')!;
    this.onLevelComplete = onLevelComplete; this.onGameOver = onGameOver;
    this.bloodCanvas = document.createElement('canvas');
    this.bloodCanvas.width = 2000; this.bloodCanvas.height = 2000;
    this.bloodCtx = this.bloodCanvas.getContext('2d')!;
    this.initInput();
  }

  initInput() {
    const handleKeyDown = (e: KeyboardEvent) => {
        this.keys[e.code] = true;
        if (e.code === 'KeyE') this.tryExecution();
        if (e.code === 'KeyQ') this.useUltimate();
        if (e.code === 'Space' && !this.player.isDashing) {
            const stunned = this.enemies.find(e => e.state === EnemyState.STUNNED && getDistance(this.player, e) < 60);
            if (stunned) this.executeEnemy(stunned);
            else this.dash();
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', (e) => this.keys[e.code] = false);
    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    });
    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.shoot();
      if (e.button === 2) this.handleRightClick();
    });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  useUltimate() {
    const now = Date.now();
    if (now - this.player.lastUltTime < 30000 && !this.player.godMode) return; 

    this.player.lastUltTime = now;
    this.ultVisualAlpha = 1.0;
    this.shakeAmount = 40;
    playSound('shot');
    playSound('hit');

    const range = 350;
    this.enemies.forEach(e => {
        if (e.state === EnemyState.DEAD) return;
        const isBoss = e.type === WeaponType.KATANA || e.type === WeaponType.BROOM || e.type === WeaponType.GOVNO;
        if (isBoss) return; 

        if (getDistance(this.player, e) < range) {
            e.hp -= 130; 
            this.createBloodEffect(e.x, e.y, Math.atan2(e.y - this.player.y, e.x - this.player.x), 50, e.isMinion ? COLORS.GOVNO : COLORS.BLOOD);
            if (e.hp <= 0) this.killEnemy(e);
            else { e.state = EnemyState.STUNNED; e.stunTime = Date.now(); }
        }
    });

    this.bloodCtx.fillStyle = COLORS.BLOOD;
    this.bloodCtx.globalAlpha = 0.3;
    this.bloodCtx.beginPath();
    this.bloodCtx.arc(this.player.x, this.player.y, range, 0, Math.PI * 2);
    this.bloodCtx.fill();
    this.bloodCtx.globalAlpha = 1.0;
  }

  loadLevel(index: number, mask: MaskType = MaskType.BOGDAV) {
    const data = LEVELS[index];
    this.levelIndex = index;
    const maskBuffs = MASKS[mask];
    
    this.player.mask = mask;
    this.player.speed = maskBuffs.speed;
    this.player.maxHp = maskBuffs.hp;
    this.player.hp = this.player.godMode ? Infinity : maskBuffs.hp;
    this.player.armor = 0;

    this.enemies = data.enemies.map(e => {
        const isM = (index === 4 && e.type === WeaponType.FISTS);
        return new Enemy(e.x, e.y, e.type, isM);
    });
    this.walls = [
        new Wall(0, 0, 1000, 20), new Wall(0, 680, 1000, 20),
        new Wall(0, 0, 20, 700), new Wall(980, 0, 20, 700),
        ...data.walls.map(w => new Wall(w.x, w.y, w.w, w.h))
    ];
    this.furniture = data.furniture.map(f => new Furniture(f.x, f.y, f.w, f.h, f.type));
    this.doors = []; 
    this.walls.forEach(w => {
        if (w.h > 150 && w.h < 500 && w.w < 50) {
            this.doors.push(new Door(w.x-5, w.y + w.h, 60, 15));
        }
    });

    this.groundWeapons = []; this.bullets = []; this.particles = [];
    this.bloodCtx.clearRect(0, 0, 2000, 2000);
    this.santaGaveGift = false;
    this.player.x = 80; this.player.y = 80; 
    this.player.weapon = { ...WEAPONS[WeaponType.FISTS] };
    this.santaPos = data.santaPos;
    this.startTime = Date.now();
    this.killCount = 0;
    this.player.weaponVariety.clear();
    this.destroyedTreesByBoss = 0;
    this.lastMinionSpawn = 0;
    this.ultVisualAlpha = 0;
  }

  dash() {
    if (Date.now() - this.player.dashTime > 800) {
        this.player.isDashing = true;
        this.player.dashTime = Date.now();
        playSound('shot');
    }
  }

  shoot() {
    if (this.player.isDashing) return;
    const now = Date.now();
    if (now - this.player.lastShot < this.player.weapon.fireRate) return;

    this.enemies.forEach(e => {
        if (e.type === WeaponType.BROOM && getDistance(this.player, e) < 250) {
            e.state = EnemyState.EVADE;
            e.evadeTime = Date.now();
        }
    });

    if (this.player.weapon.isMelee) {
      this.meleeAttack();
    } else {
      if (this.player.weapon.ammo <= 0 && !this.player.infiniteAmmo) {
          playSound('hit'); 
          return;
      }
      if (!this.player.infiniteAmmo) this.player.weapon.ammo--;
      const count = this.player.weapon.type === WeaponType.SHOTGUN ? 8 : 1;
      const isWhiteFluid = this.player.weapon.type === WeaponType.PHALLUS;
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * this.player.weapon.spread;
        this.bullets.push(new Bullet(this.player.x, this.player.y, this.player.angle + spread, this.player.weapon.bulletSpeed, this.player.weapon.damage, 'player', false, isWhiteFluid));
      }
      playSound('shot');
      this.flashOpacity = 0.4;
    }
    this.player.lastShot = now;
    this.shakeAmount = 15;
  }

  meleeAttack() {
    const range = 85; 
    playSound('hit');
    this.enemies.forEach(e => {
      const dist = getDistance(this.player, e);
      const angleToEnemy = Math.atan2(e.y - this.player.y, e.x - this.player.x);
      let angleDiff = Math.abs(angleToEnemy - this.player.angle);
      if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
      if (dist < range && angleDiff < 1.4) {
        e.hp -= this.player.weapon.damage;
        this.createBloodEffect(e.x, e.y, this.player.angle, 30, e.isMinion ? COLORS.GOVNO : COLORS.BLOOD);
        if (e.hp <= 0) this.killEnemy(e);
      }
    });
  }

  handleRightClick() {
    const pickupRange = 70;
    let pickedUp = false;
    for (let i = 0; i < this.groundWeapons.length; i++) {
      const gw = this.groundWeapons[i];
      if (getDistance(this.player, gw) < pickupRange && !gw.isThrown) {
        if (this.player.weapon.type !== WeaponType.FISTS) this.throwWeaponAction();
        this.player.weapon = { ...WEAPONS[gw.type], ammo: gw.ammo };
        this.player.weaponVariety.add(gw.type);
        this.groundWeapons.splice(i, 1);
        pickedUp = true;
        playSound('hit');
        break;
      }
    }
    if (!pickedUp && this.player.weapon.type !== WeaponType.FISTS) this.throwWeaponAction();
  }

  throwWeaponAction() {
    const thrown = new GroundWeapon(this.player.x, this.player.y, this.player.weapon.type, this.player.weapon.ammo);
    thrown.vx = Math.cos(this.player.angle) * 20;
    thrown.vy = Math.sin(this.player.angle) * 20;
    thrown.isThrown = true;
    this.groundWeapons.push(thrown);
    this.player.weapon = { ...WEAPONS[WeaponType.FISTS] };
    playSound('shot');
  }

  tryExecution() {
    const target = this.enemies.find(e => e.state === EnemyState.STUNNED && getDistance(this.player, e) < 60);
    if (target) this.executeEnemy(target);
  }

  executeEnemy(e: Enemy) {
    e.hp = 0;
    this.createBloodEffect(e.x, e.y, this.player.angle, 60, e.isMinion ? COLORS.GOVNO : COLORS.BLOOD);
    this.killEnemy(e);
    playSound('hit');
    this.shakeAmount = 25;
  }

  killEnemy(e: Enemy) {
    if (e.state === EnemyState.DEAD) return;
    e.state = EnemyState.DEAD;
    this.killCount++;
    const now = Date.now();
    if (now - this.player.lastKillTime < 3500) this.player.combo++;
    else this.player.combo = 1;
    this.player.lastKillTime = now;
  }

  createBloodEffect(x: number, y: number, angle: number, count = 30, color = COLORS.BLOOD) {
    for (let i = 0; i < count; i++) {
      const pAngle = angle + (Math.random() - 0.5) * 2;
      this.particles.push(new Particle(x, y, pAngle, Math.random() * 14 + 2, color));
    }
    this.bloodCtx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const bx = x + Math.cos(angle + (Math.random()-0.5)) * (Math.random() * 50);
      const by = y + Math.sin(angle + (Math.random()-0.5)) * (Math.random() * 50);
      this.bloodCtx.beginPath();
      this.bloodCtx.arc(bx, by, Math.random() * 14 + 7, 0, Math.PI * 2);
      this.bloodCtx.globalAlpha = 0.6;
      this.bloodCtx.fill();
    }
  }

  applyDamage(amt: number, angle: number) {
    if (this.player.godMode) return;
    let finalDamage = amt;
    if (this.player.armor > 0) {
        this.player.armor -= amt * 0.5;
        finalDamage = amt * 0.5;
        if (this.player.armor < 0) {
            finalDamage += Math.abs(this.player.armor);
            this.player.armor = 0;
        }
    }
    this.player.hp -= finalDamage;
    this.createBloodEffect(this.player.x, this.player.y, angle, 30);
    playSound('hit');
    if (this.player.hp <= 0) this.onGameOver();
  }

  update() {
    this.vhsTime += 0.015;
    if (this.shakeAmount > 0) this.shakeAmount *= 0.88;
    if (this.flashOpacity > 0) this.flashOpacity -= 0.06;
    if (this.ultVisualAlpha > 0) this.ultVisualAlpha -= 0.02;

    let dx = 0, dy = 0;
    if (this.keys['KeyW']) dy -= 1;
    if (this.keys['KeyS']) dy += 1;
    if (this.keys['KeyA']) dx -= 1;
    if (this.keys['KeyD']) dx += 1;

    if (dx !== 0 || dy !== 0) {
        this.player.legPhase += 0.25;
        const mag = Math.sqrt(dx*dx + dy*dy);
        const speed = this.player.isDashing ? 18 : this.player.speed;
        this.tryMove(this.player, (dx/mag) * speed, (dy/mag) * speed);
        if (this.player.isDashing && Date.now() - this.player.dashTime > 250) this.player.isDashing = false;
    }

    this.player.angle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);

    this.groundWeapons.forEach(gw => {
        gw.update();
        if (gw.isThrown) {
            this.enemies.forEach(e => {
                if (e.state !== EnemyState.DEAD && getDistance(gw, e) < 35) {
                    e.state = EnemyState.STUNNED;
                    e.stunTime = Date.now();
                    gw.vx = 0; gw.vy = 0; gw.isThrown = false;
                    playSound('hit');
                }
            });
            this.walls.forEach(w => {
                if (gw.x > w.x && gw.x < w.x + w.w && gw.y > w.y && gw.y < w.y + w.h) {
                    gw.vx *= -0.6; gw.vy *= -0.6; gw.isThrown = false;
                }
            });
        }
    });

    if (!this.santaGaveGift && getDistance(this.player, this.santaPos) < 70) {
      const t = [WeaponType.PISTOL, WeaponType.UZI, WeaponType.SHOTGUN, WeaponType.KATANA];
      const g = new GroundWeapon(this.santaPos.x, this.santaPos.y, t[Math.floor(Math.random()*t.length)]);
      const toCenterX = 500 - this.santaPos.x;
      const toCenterY = 350 - this.santaPos.y;
      const mag = Math.sqrt(toCenterX**2 + toCenterY**2);
      g.vx = (toCenterX / mag) * 7;
      g.vy = (toCenterY / mag) * 7;
      this.groundWeapons.push(g);
      this.santaGaveGift = true; playSound('hit');
    }

    this.furniture.forEach(f => {
        if (f.isDestroyed) return;
        const dist = getDistance(this.player, { x: f.x + f.w/2, y: f.y + f.h/2 });
        if (f.type === 'аптечка' && dist < 35) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
            f.isDestroyed = true;
            playSound('shot');
        } else if (f.type === 'бронежилет' && dist < 35) {
            this.player.armor = 100;
            f.isDestroyed = true;
            playSound('shot');
        }
    });

    this.doors.forEach(d => {
      const dist = getDistance(this.player, { x: d.x + d.w/2, y: d.y + d.h/2 });
      if (dist < 60) {
          d.targetAngle = Math.PI / 1.7;
          this.enemies.forEach(e => {
              if (getDistance({ x: d.x, y: d.y }, e) < 65) {
                  e.state = EnemyState.STUNNED; e.stunTime = Date.now();
              }
          });
      } else {
          d.targetAngle = 0;
      }
      d.update();
    });

    this.bullets.forEach((b, i) => {
      b.x += b.vx; b.y += b.vy;
      this.walls.forEach(w => {
        if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
            if (b.isWhiteFluid) this.createBloodEffect(b.x, b.y, Math.atan2(b.vy, b.vx), 20, COLORS.WHITE_FLUID);
            this.bullets.splice(i, 1);
        }
      });
      if (b.owner === 'player') {
        this.enemies.forEach(e => {
          if (e.state !== EnemyState.DEAD && getDistance(b, e) < 25) {
            e.hp -= b.damage; 
            const color = b.isWhiteFluid ? COLORS.WHITE_FLUID : (e.isMinion ? COLORS.GOVNO : COLORS.BLOOD);
            this.createBloodEffect(e.x, e.y, Math.atan2(b.vy, b.vx), 15, color);
            this.bullets.splice(i, 1); playSound('hit');
            if (e.hp <= 0) this.killEnemy(e);
          }
        });
      } else {
        if (!this.player.isDashing && getDistance(b, this.player) < 22) {
          this.applyDamage(b.damage, Math.atan2(b.vy, b.vx));
          this.bullets.splice(i, 1);
        }
      }
    });

    if (this.levelIndex === 6) {
        const artum = this.enemies.find(e => e.type === WeaponType.GOVNO && e.state !== EnemyState.DEAD);
        if (artum && Date.now() - this.lastMinionSpawn > 4000) {
            this.lastMinionSpawn = Date.now();
            const minion = new Enemy(artum.x, artum.y, WeaponType.FISTS, true);
            this.enemies.push(minion);
            playSound('hit');
        }
    }

    this.enemies.forEach((e) => {
      if (e.state === EnemyState.DEAD) return;
      if (e.state === EnemyState.STUNNED) {
          if (Date.now() - e.stunTime > 8000) e.state = EnemyState.IDLE;
          return;
      }
      if (e.state === EnemyState.EVADE) {
          if (Date.now() - e.evadeTime > 400) e.state = EnemyState.CHASE;
          const evadeAngle = Math.atan2(e.y - this.player.y, e.x - this.player.x) + (Math.random() - 0.5);
          this.tryMove(e, Math.cos(evadeAngle) * 12, Math.sin(evadeAngle) * 12);
          return;
      }

      if (this.levelIndex === 5 && e.type === WeaponType.BROOM) {
          if (!e.targetFurniture || e.targetFurniture.isDestroyed) {
              e.targetFurniture = this.furniture.find(f => f.type === 'елка' && !f.isDestroyed) || null;
          }
          if (e.targetFurniture) {
              const distToTree = getDistance(e, { x: e.targetFurniture.x + e.targetFurniture.w/2, y: e.targetFurniture.y + e.targetFurniture.h/2 });
              if (distToTree < 60) {
                  e.targetFurniture.isDestroyed = true;
                  this.destroyedTreesByBoss++;
                  playSound('hit');
                  this.createBloodEffect(e.targetFurniture.x, e.targetFurniture.y, 0, 10, COLORS.TREE);
                  if (this.destroyedTreesByBoss >= 10) this.onGameOver();
              } else {
                  e.angle = Math.atan2(e.targetFurniture.y - e.y, e.targetFurniture.x - e.x);
                  this.tryMove(e, Math.cos(e.angle) * 5, Math.sin(e.angle) * 5);
              }
          }
      }

      const dist = getDistance(this.player, e);
      if (dist < 600) {
        e.state = EnemyState.CHASE;
        e.angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        e.legPhase += 0.2;
        if (e.weapon.isMelee) {
          if (dist < 55) {
             const now = Date.now();
             if (now - e.lastShot > e.weapon.fireRate && !this.player.isDashing) {
               this.applyDamage(e.weapon.damage, e.angle);
               e.lastShot = now;
             }
          } else if (this.levelIndex !== 5) {
            const speed = e.isMinion ? 6.0 : 4.2;
            this.tryMove(e, Math.cos(e.angle) * speed, Math.sin(e.angle) * speed);
          }
        } else {
          const isGovno = e.type === WeaponType.GOVNO;
          if (dist < 400) {
             const now = Date.now();
             if (now - e.lastShot > e.weapon.fireRate) {
               this.bullets.push(new Bullet(e.x, e.y, e.angle + (Math.random()-0.5)*e.weapon.spread, e.weapon.bulletSpeed, e.weapon.damage, 'enemy', isGovno));
               e.lastShot = now; playSound('shot');
             }
          } else {
            this.tryMove(e, Math.cos(e.angle) * 3, Math.sin(e.angle) * 3);
          }
        }
      }
    });

    this.particles.forEach((p, i) => {
      p.update();
      if (p.life <= 0) this.particles.splice(i, 1);
    });

    if (this.enemies.length > 0 && this.enemies.every(e => e.state === EnemyState.DEAD)) {
        const timeTaken = (Date.now() - this.startTime) / 1000;
        this.onLevelComplete({
            time: timeTaken,
            variety: this.player.weaponVariety.size,
            combo: this.player.combo,
            deaths: this.deaths
        });
    }
  }

  tryMove(entity: any, dx: number, dy: number) {
    const nextX = entity.x + dx;
    const nextY = entity.y + dy;
    let colX = false, colY = false;
    const r = entity.radius || 18;
    this.walls.forEach(w => {
      if (checkCircleRectCollision(nextX, entity.y, r, w.x, w.y, w.w, w.h)) colX = true;
      if (checkCircleRectCollision(entity.x, nextY, r, w.x, w.y, w.w, w.h)) colY = true;
    });
    this.furniture.forEach(f => {
        if (!f.isDestroyed && checkCircleRectCollision(nextX, entity.y, r, f.x, f.y, f.w, f.h)) colX = true;
        if (!f.isDestroyed && checkCircleRectCollision(entity.x, nextY, r, f.x, f.y, f.w, f.h)) colY = true;
    });
    if (!colX) entity.x = nextX;
    if (!colY) entity.y = nextY;
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.save();
    if (this.shakeAmount > 0) this.ctx.translate((Math.random()-0.5)*this.shakeAmount, (Math.random()-0.5)*this.shakeAmount);

    const theme = THEMES[LEVELS[this.levelIndex].theme] || THEMES.apartment;
    this.ctx.fillStyle = theme.floor;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    if (this.levelIndex === 4) {
        this.ctx.save();
        this.ctx.fillStyle = COLORS.NEON_PINK;
        this.ctx.globalAlpha = 0.5;
        this.ctx.font = 'bold 80px italic Courier New';
        this.ctx.fillText("КЛУБ АПОСТОЛОВ БИТЕШИ", 50, 600);
        this.ctx.restore();
    }

    this.ctx.drawImage(this.bloodCanvas, 0, 0);

    this.groundWeapons.forEach(gw => {
      this.ctx.fillStyle = COLORS.NEON_CYAN;
      this.ctx.fillRect(gw.x - 14, gw.y - 7, 28, 14);
      this.ctx.fillStyle = '#fff'; this.ctx.font = 'bold 10px monospace';
      this.ctx.fillText(gw.type, gw.x - 15, gw.y - 12);
    });

    this.furniture.forEach(f => {
      if (f.isDestroyed) return;
      if (f.type === 'аптечка') {
          this.ctx.fillStyle = '#fff';
          this.ctx.fillRect(f.x, f.y, f.w, f.h);
          this.ctx.fillStyle = COLORS.NEON_GREEN;
          this.ctx.fillRect(f.x + f.w/2 - 2, f.y + 4, 4, f.h - 8);
          this.ctx.fillRect(f.x + 4, f.y + f.h/2 - 2, f.w - 8, 4);
          return;
      }
      if (f.type === 'бронежилет') {
          this.ctx.fillStyle = COLORS.ARMOR;
          this.ctx.fillRect(f.x, f.y, f.w, f.h);
          this.ctx.fillStyle = '#000';
          this.ctx.fillRect(f.x + 5, f.y + 5, f.w - 10, 10); // Detail
          return;
      }
      this.ctx.fillStyle = f.type === 'елка' ? COLORS.TREE : COLORS.WALL;
      this.ctx.fillRect(f.x, f.y, f.w, f.h);
      if (f.type === 'елка') {
          const lCol = Math.floor(this.vhsTime*12)%3===0?COLORS.NEON_PINK:Math.floor(this.vhsTime*12)%3===1?COLORS.GOLD:COLORS.NEON_CYAN;
          this.ctx.fillStyle = lCol;
          this.ctx.beginPath(); this.ctx.arc(f.x+15, f.y+15, 5, 0, 7); this.ctx.fill();
          this.ctx.beginPath(); this.ctx.arc(f.x+f.w-15, f.y+f.h-15, 5, 0, 7); this.ctx.fill();
      }
    });

    if (this.levelIndex === 5) {
        this.ctx.fillStyle = COLORS.GOLD;
        this.ctx.font = 'bold 24px monospace';
        this.ctx.fillText(`Сломано елок Глевом: ${this.destroyedTreesByBoss}/10`, 300, 50);
    }

    this.ctx.fillStyle = COLORS.SANTA;
    this.ctx.beginPath(); this.ctx.arc(this.santaPos.x, this.santaPos.y, 25, 0, 7); this.ctx.fill();
    this.ctx.fillStyle = '#fff'; this.ctx.font = 'bold 12px Arial'; this.ctx.fillText("САНТА", this.santaPos.x-20, this.santaPos.y-32);

    this.ctx.fillStyle = theme.wall;
    this.walls.forEach(w => this.ctx.fillRect(w.x, w.y, w.w, w.h));

    this.doors.forEach(d => {
      this.ctx.save(); this.ctx.translate(d.x, d.y); this.ctx.rotate(d.angle);
      this.ctx.fillStyle = '#5d4037'; this.ctx.fillRect(0, 0, d.w, d.h); this.ctx.restore();
    });

    this.particles.forEach(p => {
      this.ctx.globalAlpha = p.life; this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    this.ctx.globalAlpha = 1;

    if (this.ultVisualAlpha > 0) {
        this.ctx.strokeStyle = `rgba(138, 3, 3, ${this.ultVisualAlpha})`;
        this.ctx.lineWidth = 10;
        this.ctx.beginPath();
        this.ctx.arc(this.player.x, this.player.y, 350 * (1 - this.ultVisualAlpha), 0, Math.PI * 2);
        this.ctx.stroke();
    }

    this.bullets.forEach(b => { 
        this.ctx.fillStyle = b.isWhiteFluid ? COLORS.WHITE_FLUID : (b.isGovno ? COLORS.GOVNO : COLORS.NEON_PINK);
        this.ctx.beginPath(); this.ctx.arc(b.x, b.y, b.isWhiteFluid ? 8 : 6, 0, 7); this.ctx.fill(); 
    });

    this.enemies.forEach(e => {
      if (e.state === EnemyState.DEAD) return;
      const baseCol = e.isMinion ? (this.levelIndex === 4 ? COLORS.NEON_PINK : COLORS.GOVNO) : (e.type === WeaponType.KATANA ? COLORS.NEON_CYAN : (e.type === WeaponType.BROOM ? '#ffeb3b' : (e.type === WeaponType.GOVNO ? COLORS.GOVNO : COLORS.NEON_PINK)));
      this.drawProceduralEntity(e, baseCol);
      if (e.state === EnemyState.STUNNED) {
          this.ctx.fillStyle = COLORS.GOLD; this.ctx.font = '24px Arial';
          this.ctx.fillText('💫', e.x - 12, e.y - 28);
      }
    });

    this.drawProceduralEntity(this.player, this.player.isDashing ? COLORS.NEON_CYAN : COLORS.NEON_GREEN, true);

    if (this.flashOpacity > 0) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${this.flashOpacity})`;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.ctx.restore();
  }

  drawProceduralEntity(e: any, color: string, isPlayer = false) {
    this.ctx.save(); this.ctx.translate(e.x, e.y); this.ctx.rotate(e.angle);
    const scale = e.isMinion ? 0.7 : 1;
    this.ctx.scale(scale, scale);

    const lx = Math.sin(e.legPhase) * 12;
    this.ctx.fillStyle = '#111';
    this.ctx.fillRect(-14, lx - 5, 12, 11); 
    this.ctx.fillRect(-14, -lx - 5, 12, 11);

    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.roundRect(-10, -18, 20, 36, 8);
    this.ctx.fill();
    
    if (isPlayer && this.player.armor > 0) {
        this.ctx.strokeStyle = COLORS.ARMOR;
        this.ctx.lineWidth = 4;
        this.ctx.beginPath();
        this.ctx.roundRect(-12, -20, 24, 40, 10);
        this.ctx.stroke();
    }

    // Mask Visual
    if (isPlayer) {
        this.ctx.fillStyle = this.player.mask === MaskType.GRIZZLY ? '#5d4037' : (this.player.mask === MaskType.ZAYAC ? '#e0e0e0' : '#fff');
    } else {
        this.ctx.fillStyle = (e.type === WeaponType.GOVNO || (e.isMinion && this.levelIndex === 6) ? '#3d2b1f' : '#222');
    }
    
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 11, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.fillStyle = (e.isMinion && this.levelIndex === 6) ? COLORS.GOVNO : '#ffcc80';
    
    const wt = e.weapon.type;
    if (wt !== WeaponType.FISTS) {
        this.ctx.beginPath(); this.ctx.arc(16, 12, 6, 0, 7); this.ctx.fill();
        this.ctx.beginPath(); this.ctx.arc(16, -12, 6, 0, 7); this.ctx.fill();

        this.ctx.fillStyle = '#333';
        if (wt === WeaponType.BAT || wt === WeaponType.KATANA || wt === WeaponType.BROOM) {
            this.ctx.fillStyle = wt === WeaponType.BAT ? '#795548' : (wt === WeaponType.KATANA ? '#cfd8dc' : '#8d6e63');
            const swingOffset = (isPlayer && Date.now() - this.player.lastShot < 100) ? 0.5 : 0;
            this.ctx.save();
            this.ctx.rotate(swingOffset);
            this.ctx.fillRect(15, -4, wt === WeaponType.BROOM ? 60 : 48, 8);
            if (wt === WeaponType.BROOM) {
                this.ctx.fillStyle = '#fdd835';
                this.ctx.fillRect(60, -12, 15, 24); 
            }
            this.ctx.restore();
        } else if (wt === WeaponType.GOVNO) {
            this.ctx.fillStyle = COLORS.GOVNO;
            this.ctx.beginPath(); this.ctx.arc(25, 0, 10, 0, 7); this.ctx.fill(); 
        } else if (wt === WeaponType.PHALLUS) {
            this.ctx.fillStyle = '#ff69b4';
            this.ctx.beginPath();
            this.ctx.roundRect(16, -7, 40, 14, 7);
            this.ctx.fill();
            this.ctx.beginPath(); this.ctx.arc(16, 8, 8, 0, 7); this.ctx.fill();
            this.ctx.beginPath(); this.ctx.arc(16, -8, 8, 0, 7); this.ctx.fill();
        } else {
            this.ctx.fillRect(16, -6, 26, 12); 
            if (wt === WeaponType.UZI) this.ctx.fillRect(36, -4, 12, 8);
            if (wt === WeaponType.SHOTGUN) this.ctx.fillRect(16, -7, 44, 14);
        }
    } else {
        const punchL = (isPlayer || e.isMinion) && (Date.now() - (isPlayer ? this.player.lastShot : e.lastShot) < 150) ? 10 : 0;
        this.ctx.beginPath(); this.ctx.arc(14 + punchL, 14, 7, 0, 7); this.ctx.fill();
        this.ctx.beginPath(); this.ctx.arc(14, -14, 7, 0, 7); this.ctx.fill();
    }

    if (isPlayer) {
        if (this.player.mask === MaskType.BOGDAV) {
            this.ctx.fillStyle = '#ff0000';
            this.ctx.beginPath(); this.ctx.moveTo(8, -8); this.ctx.lineTo(32, 0); this.ctx.lineTo(8, 8); this.ctx.fill();
            this.ctx.fillStyle = '#ffd600';
            this.ctx.beginPath(); this.ctx.moveTo(25, -4); this.ctx.lineTo(35, 0); this.ctx.lineTo(25, 4); this.ctx.fill();
        } else if (this.player.mask === MaskType.ZAYAC) {
            this.ctx.fillStyle = '#e0e0e0';
            this.ctx.fillRect(0, -16, 4, 12);
            this.ctx.fillRect(-6, -16, 4, 12);
        }
    }
    
    this.ctx.restore();
  }
}
