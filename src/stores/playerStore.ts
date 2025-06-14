import { create } from 'zustand';
import type { InventoryItem, GameState } from '../types';

interface PlayerState {
  // Simple in-memory game state - no persistence
  inventory: InventoryItem[];
  gameState: GameState;
  currentGameId: string | null;
  
  // Game playing
  startGame: (gameId: string) => void;
  
  // Inventory management
  addToInventory: (item: InventoryItem) => void;
  removeFromInventory: (itemId: string) => void;
  hasItem: (itemId: string) => boolean;
  
  // Game state management
  updateGameState: (key: string, value: any) => void;
  getGameState: (key?: string) => any;
  addClickedObject: (objectId: string) => void;
  hasClickedObject: (objectId: string) => boolean;
  setSwitchState: (switchId: string, state: boolean) => void;
  getSwitchState: (switchId: string) => boolean;
  updateSequenceProgress: (sequenceId: string, position: number) => void;
  getSequenceProgress: (sequenceId: string) => number;
  resetSequence: (sequenceId: string) => void;
  setCustomFlag: (key: string, value: any) => void;
  getCustomFlag: (key: string) => any;
  resetGameState: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  inventory: [],
  gameState: {
    clickedObjects: [],
    collectedItems: [],
    switchStates: {},
    sequenceProgress: {},
    customFlags: {},
  },
  currentGameId: null,

  startGame: (gameId) => {
    console.log('🎮 Starting fresh game session for:', gameId);
    set({
      currentGameId: gameId,
      inventory: [],
      gameState: {
        clickedObjects: [],
        collectedItems: [],
        switchStates: {},
        sequenceProgress: {},
        customFlags: {},
      },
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
        gameState: {
          ...state.gameState,
          collectedItems: [...state.gameState.collectedItems, item.id],
        },
      };
    });
  },

  removeFromInventory: (itemId) => {
    set(state => ({
      inventory: state.inventory.filter(item => item.id !== itemId),
      gameState: {
        ...state.gameState,
        collectedItems: state.gameState.collectedItems.filter(id => id !== itemId),
      },
    }));
  },

  hasItem: (itemId) => {
    return get().inventory.some(item => item.id === itemId);
  },

  updateGameState: (key, value) => {
    set(state => ({
      gameState: { ...state.gameState, customFlags: { ...state.gameState.customFlags, [key]: value } },
    }));
  },

  getGameState: (key) => {
    const state = get().gameState;
    return key ? state.customFlags[key] : state;
  },

  addClickedObject: (objectId) => {
    set(state => ({
      gameState: {
        ...state.gameState,
        clickedObjects: [...new Set([...state.gameState.clickedObjects, objectId])],
      },
    }));
  },

  hasClickedObject: (objectId) => {
    return get().gameState.clickedObjects.includes(objectId);
  },

  setSwitchState: (switchId, switchState) => {
    set(state => ({
      gameState: {
        ...state.gameState,
        switchStates: { ...state.gameState.switchStates, [switchId]: switchState },
      },
    }));
  },

  getSwitchState: (switchId) => {
    return get().gameState.switchStates[switchId] || false;
  },

  updateSequenceProgress: (sequenceId, position) => {
    set(state => ({
      gameState: {
        ...state.gameState,
        sequenceProgress: { ...state.gameState.sequenceProgress, [sequenceId]: position },
      },
    }));
  },

  getSequenceProgress: (sequenceId) => {
    return get().gameState.sequenceProgress[sequenceId] || 0;
  },

  resetSequence: (sequenceId) => {
    set(state => ({
      gameState: {
        ...state.gameState,
        sequenceProgress: { ...state.gameState.sequenceProgress, [sequenceId]: 0 },
      },
    }));
  },

  setCustomFlag: (key, value) => {
    set(state => ({
      gameState: {
        ...state.gameState,
        customFlags: { ...state.gameState.customFlags, [key]: value },
      },
    }));
  },

  getCustomFlag: (key) => {
    return get().gameState.customFlags[key];
  },

  resetGameState: () => {
    console.log('🔄 Resetting game state');
    set({
      inventory: [],
      gameState: {
        clickedObjects: [],
        collectedItems: [],
        switchStates: {},
        sequenceProgress: {},
        customFlags: {},
      },
      currentGameId: null,
    });
  },
}));