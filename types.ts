
export enum WeaponType {
  FISTS = 'FISTS',
  BAT = 'BAT',
  PISTOL = 'PISTOL',
  UZI = 'UZI',
  SHOTGUN = 'SHOTGUN',
  KATANA = 'KATANA',
  BROOM = 'BROOM',
  GOVNO = 'GOVNO',
  PHALLUS = 'PHALLUS'
}

export enum MaskType {
  BOGDAV = 'BOGDAV', // Default
  GRIZZLY = 'GRIZZLY', // Tank: More HP/Armor
  ZAYAC = 'ZAYAC' // Speed: Faster movement
}

export interface Weapon {
  type: WeaponType;
  ammo: number;
  maxAmmo: number;
  fireRate: number; // ms
  bulletSpeed: number;
  damage: number;
  spread: number;
  isMelee: boolean;
}

export enum GameState {
  INTRO_LOGO = 'INTRO_LOGO',
  MENU = 'MENU',
  LEVEL_SELECT = 'LEVEL_SELECT',
  MASK_SELECT = 'MASK_SELECT',
  INTRO = 'INTRO',
  PLAYING = 'PLAYING',
  DEATH = 'DEATH',
  WIN_RANKING = 'WIN_RANKING',
  FINALE = 'FINALE'
}

export enum EnemyState {
  IDLE = 'IDLE',
  CHASE = 'CHASE',
  STUNNED = 'STUNNED',
  DEAD = 'DEAD',
  EVADE = 'EVADE'
}

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LevelData {
  id: number;
  name: string;
  theme: 'apartment' | 'warehouse' | 'nightclub' | 'office' | 'boss' | 'yard' | 'sewer';
  walls: Rect[];
  furniture: { x: number, y: number, w: number, h: number, type: string }[];
  enemies: { x: number, y: number, type: WeaponType }[];
  santaPos: Point;
}
