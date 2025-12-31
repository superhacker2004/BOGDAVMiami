
import { WeaponType, Weapon, LevelData, MaskType } from './types';

export const COLORS = {
  NEON_PINK: '#ff00ff',
  NEON_CYAN: '#00ffff',
  NEON_GREEN: '#39ff14',
  BLOOD: '#8a0303',
  GOVNO: '#4b3621',
  FLOOR: '#1a1a1a',
  WALL: '#444444',
  SANTA: '#ff0000',
  TREE: '#006400',
  GOLD: '#ffd700',
  WHITE_FLUID: '#ffffff',
  ARMOR: '#607d8b',
  UI_BG: 'rgba(20, 20, 20, 0.9)',
};

export const MASKS = {
  [MaskType.BOGDAV]: { name: "БОГДАВ (ПЕТУХ)", desc: "КЛАССИКА. БЕЗ БОНУСОВ.", hp: 100, speed: 5.8 },
  [MaskType.GRIZZLY]: { name: "ГРИЗЛИ (МЕДВЕДЬ)", desc: "ТОЛСТАЯ КОЖА. 200 ХП.", hp: 200, speed: 4.5 },
  [MaskType.ZAYAC]: { name: "ЗАЯЦ (КРОЛИК)", desc: "БЕШЕНАЯ СКОРОСТЬ. +40% К БЕГУ.", hp: 80, speed: 8.5 }
};

export const THEMES = {
  apartment: { floor: '#2a1b0a', wall: '#5d4037' },
  warehouse: { floor: '#1e272e', wall: '#485460' },
  nightclub: { floor: '#1e0a2e', wall: '#ff00ff' },
  office: { floor: '#d2dae2', wall: '#808e9b' },
  boss: { floor: '#1a1a1a', wall: '#ffd700' },
  yard: { floor: '#0d2b12', wall: '#1b4d21' },
  sewer: { floor: '#1a1c15', wall: '#3d3d3d' }
};

export const WEAPONS: Record<WeaponType, Weapon> = {
  [WeaponType.FISTS]: { type: WeaponType.FISTS, ammo: 0, maxAmmo: 0, fireRate: 350, bulletSpeed: 0, damage: 40, spread: 0.2, isMelee: true },
  [WeaponType.BAT]: { type: WeaponType.BAT, ammo: 0, maxAmmo: 0, fireRate: 400, bulletSpeed: 0, damage: 100, spread: 0.5, isMelee: true },
  [WeaponType.KATANA]: { type: WeaponType.KATANA, ammo: 0, maxAmmo: 0, fireRate: 200, bulletSpeed: 0, damage: 200, spread: 0.8, isMelee: true },
  [WeaponType.BROOM]: { type: WeaponType.BROOM, ammo: 0, maxAmmo: 0, fireRate: 300, bulletSpeed: 0, damage: 150, spread: 0.8, isMelee: true },
  [WeaponType.PISTOL]: { type: WeaponType.PISTOL, ammo: 15, maxAmmo: 15, fireRate: 800, bulletSpeed: 14, damage: 60, spread: 0.05, isMelee: false },
  [WeaponType.UZI]: { type: WeaponType.UZI, ammo: 32, maxAmmo: 32, fireRate: 200, bulletSpeed: 16, damage: 25, spread: 0.25, isMelee: false },
  [WeaponType.SHOTGUN]: { type: WeaponType.SHOTGUN, ammo: 6, maxAmmo: 6, fireRate: 1500, bulletSpeed: 12, damage: 40, spread: 0.6, isMelee: false },
  [WeaponType.GOVNO]: { type: WeaponType.GOVNO, ammo: Infinity, maxAmmo: Infinity, fireRate: 1200, bulletSpeed: 8, damage: 30, spread: 0.4, isMelee: false },
  [WeaponType.PHALLUS]: { type: WeaponType.PHALLUS, ammo: 69, maxAmmo: 69, fireRate: 150, bulletSpeed: 10, damage: 40, spread: 0.15, isMelee: false }
};

export const LEVELS: LevelData[] = [
  {
    id: 0, name: "Квартира: Праздничный звонок", theme: 'apartment',
    walls: [{ x: 350, y: 0, w: 20, h: 300 }, { x: 350, y: 400, w: 20, h: 300 }],
    furniture: [
        { x: 500, y: 150, w: 120, h: 80, type: 'стол' }, 
        { x: 150, y: 500, w: 60, h: 100, type: 'елка' },
        { x: 400, y: 350, w: 30, h: 30, type: 'аптечка' },
        { x: 300, y: 50, w: 30, h: 30, type: 'бронежилет' }
    ],
    enemies: [{ x: 700, y: 200, type: WeaponType.PISTOL }, { x: 500, y: 550, type: WeaponType.BAT }],
    santaPos: { x: 80, y: 250 }
  },
  {
    id: 1, name: "Склад: Замерзшая сталь", theme: 'warehouse',
    walls: [{ x: 500, y: 0, w: 40, h: 250 }, { x: 500, y: 450, w: 40, h: 250 }],
    furniture: [
        { x: 750, y: 150, w: 100, h: 100, type: 'ящик' }, 
        { x: 250, y: 450, w: 100, h: 100, type: 'ящик' },
        { x: 50, y: 550, w: 30, h: 30, type: 'аптечка' },
        { x: 450, y: 350, w: 30, h: 30, type: 'бронежилет' }
    ],
    enemies: [{ x: 850, y: 150, type: WeaponType.UZI }, { x: 850, y: 550, type: WeaponType.SHOTGUN }, { x: 300, y: 550, type: WeaponType.PISTOL }],
    santaPos: { x: 100, y: 100 }
  },
  {
    id: 2, name: "Клуб: Неоновый грех", theme: 'nightclub',
    walls: [{ x: 0, y: 350, w: 400, h: 10 }, { x: 550, y: 350, w: 450, h: 10 }],
    furniture: [
        { x: 650, y: 100, w: 250, h: 50, type: 'бар' }, 
        { x: 250, y: 100, w: 60, h: 120, type: 'елка' },
        { x: 900, y: 50, w: 30, h: 30, type: 'аптечка' },
        { x: 500, y: 500, w: 30, h: 30, type: 'бронежилет' }
    ],
    enemies: [{ x: 800, y: 200, type: WeaponType.UZI }, { x: 350, y: 550, type: WeaponType.UZI }, { x: 850, y: 550, type: WeaponType.SHOTGUN }],
    santaPos: { x: 60, y: 60 }
  },
  {
    id: 3, name: "Офис: Корпоративный ад", theme: 'office',
    walls: [{ x: 0, y: 200, w: 700, h: 10 }, { x: 300, y: 450, w: 700, h: 10 }],
    furniture: [
        { x: 100, y: 300, w: 100, h: 40, type: 'стол' }, 
        { x: 800, y: 300, w: 100, h: 40, type: 'стол' },
        { x: 500, y: 350, w: 30, h: 30, type: 'аптечка' },
        { x: 100, y: 600, w: 30, h: 30, type: 'бронежилет' }
    ],
    enemies: [{ x: 150, y: 550, type: WeaponType.BAT }, { x: 450, y: 100, type: WeaponType.PISTOL }, { x: 750, y: 550, type: WeaponType.SHOTGUN }, { x: 900, y: 150, type: WeaponType.UZI }],
    santaPos: { x: 50, y: 50 }
  },
  {
    id: 4, name: "Клуб апостолов Битеши", theme: 'boss',
    walls: [],
    furniture: [
        { x: 450, y: 300, w: 100, h: 100, type: 'елка' },
        { x: 800, y: 80, w: 30, h: 30, type: 'аптечка' },
        { x: 100, y: 600, w: 30, h: 30, type: 'аптечка' },
        { x: 480, y: 100, w: 30, h: 30, type: 'бронежилет' }
    ],
    enemies: [
        { x: 850, y: 350, type: WeaponType.KATANA },
        { x: 700, y: 100, type: WeaponType.FISTS }, { x: 750, y: 150, type: WeaponType.FISTS },
        { x: 800, y: 200, type: WeaponType.FISTS }, { x: 850, y: 250, type: WeaponType.FISTS },
        { x: 900, y: 300, type: WeaponType.FISTS }, { x: 700, y: 600, type: WeaponType.FISTS },
        { x: 750, y: 550, type: WeaponType.FISTS }, { x: 800, y: 500, type: WeaponType.FISTS },
        { x: 850, y: 450, type: WeaponType.FISTS }, { x: 900, y: 400, type: WeaponType.FISTS }
    ], 
    santaPos: { x: 120, y: 350 }
  },
  {
    id: 5, name: "Двор Глева: Битва за елки", theme: 'yard',
    walls: [],
    furniture: [
        { x: 200, y: 100, w: 40, h: 60, type: 'елка' }, { x: 400, y: 100, w: 40, h: 60, type: 'елка' },
        { x: 600, y: 100, w: 40, h: 60, type: 'елка' }, { x: 800, y: 100, w: 40, h: 60, type: 'елка' },
        { x: 100, y: 400, w: 40, h: 60, type: 'елка' }, { x: 300, y: 400, w: 40, h: 60, type: 'елка' },
        { x: 500, y: 400, w: 40, h: 60, type: 'елка' }, { x: 700, y: 400, w: 40, h: 60, type: 'елка' },
        { x: 900, y: 400, w: 40, h: 60, type: 'елка' }, { x: 500, y: 600, w: 40, h: 60, type: 'елка' },
        { x: 200, y: 600, w: 30, h: 30, type: 'аптечка' },
        { x: 800, y: 600, w: 30, h: 30, type: 'бронежилет' }
    ],
    enemies: [{ x: 900, y: 600, type: WeaponType.BROOM }],
    santaPos: { x: 150, y: 550 }
  },
  {
    id: 6, name: "Канализация Артума: Грязная игра", theme: 'sewer',
    walls: [{ x: 100, y: 100, w: 800, h: 20 }, { x: 100, y: 580, w: 800, h: 20 }],
    furniture: [
        { x: 500, y: 300, w: 100, h: 100, type: 'бак' },
        { x: 300, y: 350, w: 30, h: 30, type: 'аптечка' },
        { x: 700, y: 350, w: 30, h: 30, type: 'бронежилет' }
    ],
    enemies: [{ x: 850, y: 350, type: WeaponType.GOVNO }],
    santaPos: { x: 50, y: 350 }
  }
];
