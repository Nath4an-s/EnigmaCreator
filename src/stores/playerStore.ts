import { create } from 'zustand';
import type { InventoryItem } from '../types';

interface PlayerState {
  // Simple in-memory game state - no persistence
  inventory: InventoryItem[];
  gameState: Record<string, any>;
  currentGameId: string | null;
  
  // Game playing
  startGame: (gameId: string) => void;
  
  // Inventory management
  addToInventory: (item: InventoryItem) => void;
  removeFromInventory: (itemId: string) => void;
  hasItem: (itemId: string) => boolean;
  
  // Game state
  updateGameState: (key: string, value: any) => void;
  getGameState: (key?: string) => any;
  resetGameState: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  inventory: [],
  gameState: {},
  currentGameId: null,

  startGame: (gameId) => {
    console.log('🎮 Starting fresh game session for:', gameId);
    set({
      currentGameId: gameId,
      inventory: [],
      gameState: {},
    });
  },

  addToInventory: (item) => {
    set(state => {
      // Prevent duplicates
      const exists = state.inventory.some(existingItem => existingItem.id === item.id);
      if (exists) {
        console.log('⚠️ Item already in inventory:', item.id);
        return state;
      }
      
      console.log('✅ Adding item to inventory:', item);
      return {
        inventory: [...state.inventory, item],
      };
    });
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
    const state = get().gameState;
    return key ? state[key] : state;
  },

  resetGameState: () => {
    console.log('🔄 Resetting game state');
    set({
      inventory: [],
      gameState: {},
      currentGameId: null,
    });
  },
}));