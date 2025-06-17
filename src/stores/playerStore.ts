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
      const exists = state.inventory.some(existingItem => existingItem.id === item.id);
      if (exists) {
        return state;
      }
      
      const newState = {
        inventory: [...state.inventory, item],
        gameState: {
          ...state.gameState,
          collectedItems: [...state.gameState.collectedItems, item.id],
        },
      };
      return newState;
    });
  },

  removeFromInventory: (itemId) => {
    set(state => {
      const newState = {
        inventory: state.inventory.filter(item => item.id !== itemId),
        gameState: {
          ...state.gameState,
          collectedItems: state.gameState.collectedItems.filter(id => id !== itemId),
        },
      };
      return newState;
    });
  },

  hasItem: (itemId) => {
    const hasItem = get().inventory.some(item => item.id === itemId);
    return hasItem;
  },

  updateGameState: (key, value) => {
    set(state => {
      const newState = {
        gameState: { 
          ...state.gameState, 
          customFlags: { ...state.gameState.customFlags, [key]: value } 
        },
      };
      return newState;
    });
  },

  getGameState: (key) => {
    const state = get().gameState;
    const value = key ? state.customFlags[key] : state;
    return value;
  },

  addClickedObject: (objectId) => {
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          clickedObjects: [...new Set([...state.gameState.clickedObjects, objectId])],
        },
      };
      return newState;
    });
  },

  hasClickedObject: (objectId) => {
    const hasClicked = get().gameState.clickedObjects.includes(objectId);
    return hasClicked;
  },

  setSwitchState: (switchId, switchState) => {
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          switchStates: { ...state.gameState.switchStates, [switchId]: switchState },
        },
      };
      return newState;
    });
  },

  getSwitchState: (switchId) => {
    const state = get().gameState.switchStates[switchId] || false;
    return state;
  },

  updateSequenceProgress: (sequenceId, position) => {
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          sequenceProgress: { ...state.gameState.sequenceProgress, [sequenceId]: position },
        },
      };
      return newState;
    });
  },

  getSequenceProgress: (sequenceId) => {
    const progress = get().gameState.sequenceProgress[sequenceId] || 0;
    return progress;
  },

  resetSequence: (sequenceId) => {
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          sequenceProgress: { ...state.gameState.sequenceProgress, [sequenceId]: 0 },
        },
      };
      return newState;
    });
  },

  setCustomFlag: (key, value) => {
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          customFlags: { ...state.gameState.customFlags, [key]: value },
        },
      };
      return newState;
    });
  },

  getCustomFlag: (key) => {
    const value = get().gameState.customFlags[key];
    return value;
  },

  resetGameState: () => {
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