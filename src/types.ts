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
}

export interface Task {
  id: string;
  name: string;
  room: string;
  x: number;
  y: number;
  completed: boolean;
}

export interface MapData {
  walls: Rect[];
  rooms: { name: string; rect: Rect }[];
  tasks: Task[];
  spawnPoint: Point;
}
