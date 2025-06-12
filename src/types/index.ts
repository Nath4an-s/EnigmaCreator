export interface User {
  id: string;
  username: string;
  email: string;
  role: 'creator' | 'player';
  createdAt: string;
}

export interface Game {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  scenes: Scene[];
  thumbnail?: string;
}

export interface Scene {
  id: string;
  gameId: string;
  name: string;
  backgroundImage: string;
  position: number;
  interactiveObjects: InteractiveObject[];
  width: number;
  height: number;
}

export interface InteractiveObject {
  id: string;
  sceneId: string;
  type: 'clickable' | 'collectible' | 'transition' | 'dialog';
  x: number;
  y: number;
  width: number;
  height: number;
  shape: 'rectangle' | 'circle';
  properties: {
    name: string;
    description?: string;
    targetSceneId?: string;
    dialogText?: string;
    collectibleId?: string;
    requiredItems?: string[];
    actionType: 'message' | 'collect' | 'scene_change' | 'dialog';
  };
  conditions?: {
    requiredItems?: string[];
    clickOrder?: number;
    password?: string;
  };
}

export interface GameSave {
  id: string;
  userId: string;
  gameId: string;
  currentSceneId: string;
  inventory: string[];
  gameState: Record<string, any>;
  lastPlayed: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  icon: string;
}