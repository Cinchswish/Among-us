import { MapData, Role } from './types';

export const COLORS = [
  '#FF0000', // Red
  '#0000FF', // Blue
  '#00FF00', // Green
  '#FFFF00', // Yellow
  '#FFA500', // Orange
  '#800080', // Purple
  '#FFC0CB', // Pink
  '#00FFFF', // Cyan
  '#A52A2A', // Brown
  '#FFFFFF', // White
];

export const MAP_WIDTH = 3000;
export const MAP_HEIGHT = 2000;

export const SKELD_MAP: MapData = {
  spawnPoint: { x: 1500, y: 1000 },
  rooms: [
    { name: '食堂 (Cafeteria)', rect: { x: 1200, y: 800, width: 600, height: 400 } },
    { name: '医务室 (MedBay)', rect: { x: 900, y: 900, width: 200, height: 300 } },
    { name: '上引擎室 (Upper Engine)', rect: { x: 600, y: 500, width: 300, height: 300 } },
    { name: '下引擎室 (Lower Engine)', rect: { x: 600, y: 1200, width: 300, height: 300 } },
    { name: '监控室 (Security)', rect: { x: 800, y: 1050, width: 150, height: 150 } },
    { name: '反应堆 (Reactor)', rect: { x: 300, y: 850, width: 300, height: 300 } },
    { name: '电力室 (Electrical)', rect: { x: 900, y: 1300, width: 250, height: 300 } },
    { name: '储藏室 (Storage)', rect: { x: 1250, y: 1400, width: 400, height: 400 } },
    { name: '管理室 (Admin)', rect: { x: 1900, y: 1100, width: 250, height: 250 } },
    { name: '通讯室 (Communications)', rect: { x: 1800, y: 1500, width: 250, height: 250 } },
    { name: '护盾室 (Shields)', rect: { x: 2200, y: 1300, width: 300, height: 300 } },
    { name: '氧气室 (O2)', rect: { x: 2000, y: 900, width: 150, height: 150 } },
    { name: '武器室 (Weapons)', rect: { x: 2000, y: 600, width: 300, height: 300 } },
    { name: '领航室 (Navigation)', rect: { x: 2500, y: 900, width: 300, height: 300 } },
  ],
  walls: [
    // Outer boundaries
    { x: 0, y: 0, width: 3000, height: 50 },
    { x: 0, y: 1950, width: 3000, height: 50 },
    { x: 0, y: 0, width: 50, height: 2000 },
    { x: 2950, y: 0, width: 50, height: 2000 },
    // Internal walls & Obstacles
    { x: 1100, y: 500, width: 50, height: 600 },
    { x: 1800, y: 500, width: 50, height: 600 },
    { x: 600, y: 800, width: 600, height: 50 },
    { x: 1800, y: 800, width: 600, height: 50 },
    { x: 1200, y: 1200, width: 600, height: 50 },
    // More Obstacles (Covers)
    { x: 1450, y: 950, width: 100, height: 100 }, // Cafeteria table 1
    { x: 1650, y: 950, width: 100, height: 100 }, // Cafeteria table 2
    { x: 1450, y: 1150, width: 100, height: 100 }, // Cafeteria table 3
    { x: 1650, y: 1150, width: 100, height: 100 }, // Cafeteria table 4
    { x: 400, y: 950, width: 100, height: 100 }, // Reactor core
    { x: 2600, y: 1000, width: 100, height: 100 }, // Navigation console
    { x: 950, y: 1400, width: 150, height: 50 }, // Electrical panels
    { x: 2100, y: 700, width: 100, height: 100 }, // Weapons console
    { x: 800, y: 1500, width: 80, height: 200 }, // Storage crates
    { x: 1300, y: 1500, width: 120, height: 80 }, // Storage crates 2
    { x: 2300, y: 1400, width: 100, height: 100 }, // Shields machinery
    { x: 600, y: 600, width: 100, height: 100 }, // Upper engine machinery
    { x: 600, y: 1300, width: 100, height: 100 }, // Lower engine machinery
    { x: 1950, y: 1150, width: 100, height: 50 }, // Admin table
    { x: 1200, y: 400, width: 200, height: 50 }, // Hallway divider
    { x: 1600, y: 400, width: 200, height: 50 }, // Hallway divider 2
    { x: 1400, y: 1600, width: 200, height: 50 }, // Hallway divider 3
    { x: 1000, y: 700, width: 50, height: 100 }, // Random cover 1
    { x: 2000, y: 1400, width: 50, height: 100 }, // Random cover 2
    { x: 500, y: 1200, width: 100, height: 50 }, // Random cover 3
  ],
  tasks: [
    { id: 't1', name: '修理电线 (Fix Wiring)', room: '电力室', x: 1020, y: 1420, completed: false },
    { id: 't2', name: '下载数据 (Download Data)', room: '通讯室', x: 1920, y: 1620, completed: false },
    { id: 't3', name: '清理小行星 (Clear Asteroids)', room: '武器室', x: 2180, y: 720, completed: false },
    { id: 't4', name: '开启护盾 (Prime Shields)', room: '护盾室', x: 2380, y: 1480, completed: false },
    { id: 't5', name: '刷卡 (Swipe Card)', room: '管理室', x: 2020, y: 1220, completed: false },
    { id: 't6', name: '提交扫描 (Submit Scan)', room: '医务室', x: 1020, y: 1080, completed: false },
    { id: 't7', name: '解锁歧管 (Unlock Manifolds)', room: '反应堆', x: 480, y: 1020, completed: false },
    { id: 't8', name: '校准分流器 (Calibrate Distributor)', room: '电力室', x: 980, y: 1520, completed: false },
    { id: 't9', name: '分流电力 (Divert Power)', room: '上引擎室', x: 780, y: 680, completed: false },
    { id: 't10', name: '倒垃圾 (Empty Garbage)', room: '食堂', x: 1520, y: 880, completed: false },
    { id: 't11', name: '调整航向 (Chart Course)', room: '领航室', x: 2680, y: 980, completed: false },
    { id: 't12', name: '补充燃料 (Refuel)', room: '储藏室', x: 1380, y: 1580, completed: false },
    { id: 't13', name: '检查样本 (Inspect Sample)', room: '医务室', x: 980, y: 980, completed: false },
    { id: 't14', name: '稳定转向 (Stabilize Steering)', room: '领航室', x: 2680, y: 1080, completed: false },
    { id: 't15', name: '启动反应堆 (Start Reactor)', room: '反应堆', x: 380, y: 920, completed: false },
  ],
  vents: [
    { id: 'v1', x: 400, y: 900, connections: ['v2'] }, // Reactor
    { id: 'v2', x: 700, y: 600, connections: ['v1'] }, // Upper Engine
    { id: 'v3', x: 1000, y: 1400, connections: ['v4', 'v5'] }, // Electrical
    { id: 'v4', x: 850, y: 1100, connections: ['v3'] }, // Security
    { id: 'v5', x: 1000, y: 1000, connections: ['v3'] }, // Medbay
    { id: 'v6', x: 1500, y: 850, connections: ['v7'] }, // Cafeteria
    { id: 'v7', x: 2100, y: 1150, connections: ['v6'] }, // Admin
    { id: 'v8', x: 2100, y: 700, connections: ['v9'] }, // Weapons
    { id: 'v9', x: 2600, y: 1000, connections: ['v8'] }, // Navigation
  ],
};
