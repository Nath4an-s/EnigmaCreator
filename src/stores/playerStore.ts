import { create } from 'zustand';
import type { GameSave, InventoryItem } from '../types';

interface PlayerState {
  currentSave: GameSave | null;
  inventory: InventoryItem[];
  gameState: Record<string, any>;
  
  // Game playing
  startGame: (gameId: string, userId: string) => void;
  saveProgress: (sceneId: string, inventory: InventoryItem[], state: Record<string, any>) => void;
  loadSave: (saveId: string) => GameSave | null;
  
  // Inventory management
  addToInventory: (item: InventoryItem) => void;
  removeFromInventory: (itemId: string) => void;
  hasItem: (itemId: string) => boolean;
  
  // Game state
  updateGameState: (key: string, value: any) => void;
  getGameState: (key: string) => any;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentSave: null,
  inventory: [],
  gameState: {},

  startGame: (gameId, userId) => {
    const newSave: GameSave = {
      id: crypto.randomUUID(),
      userId,
      gameId,
      currentSceneId: '',
      inventory: [],
      gameState: {},
      lastPlayed: new Date().toISOString(),
    };

    set({
      currentSave: newSave,
      inventory: [],
      gameState: {},
    });

    // Save to localStorage
    const saves = JSON.parse(localStorage.getItem('enigma_saves') || '[]');
    saves.push(newSave);
    localStorage.setItem('enigma_saves', JSON.stringify(saves));
  },

  saveProgress: (sceneId, inventory, state) => {
    const currentSave = get().currentSave;
    if (!currentSave) return;

    const updatedSave: GameSave = {
      ...currentSave,
      currentSceneId: sceneId,
      inventory: inventory.map(item => item.id),
      gameState: state,
      lastPlayed: new Date().toISOString(),
    };

    set({
      currentSave: updatedSave,
      inventory,
      gameState: state,
    });

    // Update localStorage
    const saves = JSON.parse(localStorage.getItem('enigma_saves') || '[]');
    const updatedSaves = saves.map((save: GameSave) =>
      save.id === updatedSave.id ? updatedSave : save
    );
    localStorage.setItem('enigma_saves', JSON.stringify(updatedSaves));
  },

  loadSave: (saveId) => {
    const saves = JSON.parse(localStorage.getItem('enigma_saves') || '[]');
    const save = saves.find((s: GameSave) => s.id === saveId);
    
    if (save) {
      set({
        currentSave: save,
        gameState: save.gameState,
      });
    }
    
    return save || null;
  },

  addToInventory: (item) => {
    set(state => ({
      inventory: [...state.inventory, item],
    }));
  },

  removeFromInventory: (itemId) => {
    set(state => ({
      inventory: state.inventory.filter(item => item.id !== itemId),
    }));
  },

  hasItem: (itemId) => {
    return get().inventory.some(item => item.id === itemId);
  },

  updateGameState: (key, value) => {
    set(state => ({
      gameState: { ...state.gameState, [key]: value },
    }));
  },

  getGameState: (key) => {
    return get().gameState[key];
  },
}));