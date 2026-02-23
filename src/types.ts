export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export enum Role {
  Crewmate = 'Crewmate',
  Impostor = 'Impostor',
}

export enum GameStatus {
  Lobby = 'Lobby',
  Playing = 'Playing',
  Meeting = 'Meeting',
  GameOver = 'GameOver',
}

export interface Player {
  id: string;
  name: string;
  role: Role;
  isBot: boolean;
  color: string;
  x: number;
  y: number;
  isDead: boolean;
  currentTask?: string;
  targetX?: number;
  targetY?: number;
  killCooldown: number;
  taskTimer?: number;
  memory?: {
    seenPlayers: { [playerId: string]: { x: number, y: number, time: number } };
    seenBodies: { [bodyId: string]: boolean };
  };
}

export interface Task {
  id: string;
  name: string;
  room: string;
  x: number;
  y: number;
  completed: boolean;
}

export interface Vent {
  id: string;
  x: number;
  y: number;
  connections: string[];
}

export interface MapData {
  walls: Rect[];
  rooms: { name: string; rect: Rect }[];
  tasks: Task[];
  spawnPoint: Point;
  vents: Vent[];
}
