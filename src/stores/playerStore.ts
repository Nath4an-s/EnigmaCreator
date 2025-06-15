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
    console.log('✅ Game session initialized');
  },

  addToInventory: (item) => {
    console.log('🎒 Attempting to add item to inventory:', item);
    set(state => {
      const exists = state.inventory.some(existingItem => existingItem.id === item.id);
      if (exists) {
        console.log('⚠️ Item already in inventory:', item.id);
        return state;
      }
      
      console.log('✅ Adding item to inventory:', item);
      const newState = {
        inventory: [...state.inventory, item],
        gameState: {
          ...state.gameState,
          collectedItems: [...state.gameState.collectedItems, item.id],
        },
      };
      console.log('📦 Updated inventory state:', newState.inventory);
      return newState;
    });
  },

  removeFromInventory: (itemId) => {
    console.log('🗑️ Removing item from inventory:', itemId);
    set(state => {
      const newState = {
        inventory: state.inventory.filter(item => item.id !== itemId),
        gameState: {
          ...state.gameState,
          collectedItems: state.gameState.collectedItems.filter(id => id !== itemId),
        },
      };
      console.log('📦 Updated inventory state:', newState.inventory);
      return newState;
    });
  },

  hasItem: (itemId) => {
    const hasItem = get().inventory.some(item => item.id === itemId);
    console.log('🔍 Checking for item:', itemId, 'Result:', hasItem);
    return hasItem;
  },

  updateGameState: (key, value) => {
    console.log('🔄 Updating game state:', { key, value });
    set(state => {
      const newState = {
        gameState: { 
          ...state.gameState, 
          customFlags: { ...state.gameState.customFlags, [key]: value } 
        },
      };
      console.log('📊 Updated game state:', newState.gameState);
      return newState;
    });
  },

  getGameState: (key) => {
    const state = get().gameState;
    const value = key ? state.customFlags[key] : state;
    console.log('📋 Getting game state:', key ? { [key]: value } : value);
    return value;
  },

  addClickedObject: (objectId) => {
    console.log('🖱️ Adding clicked object:', objectId);
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          clickedObjects: [...new Set([...state.gameState.clickedObjects, objectId])],
        },
      };
      console.log('🎯 Updated clicked objects:', newState.gameState.clickedObjects);
      return newState;
    });
  },

  hasClickedObject: (objectId) => {
    const hasClicked = get().gameState.clickedObjects.includes(objectId);
    console.log('🔍 Checking if object was clicked:', objectId, 'Result:', hasClicked);
    return hasClicked;
  },

  setSwitchState: (switchId, switchState) => {
    console.log('🔌 Setting switch state:', { switchId, state: switchState });
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          switchStates: { ...state.gameState.switchStates, [switchId]: switchState },
        },
      };
      console.log('🎚️ Updated switch states:', newState.gameState.switchStates);
      return newState;
    });
  },

  getSwitchState: (switchId) => {
    const state = get().gameState.switchStates[switchId] || false;
    console.log('🔌 Getting switch state:', { switchId, state });
    return state;
  },

  updateSequenceProgress: (sequenceId, position) => {
    console.log('📝 Updating sequence progress:', { sequenceId, position });
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          sequenceProgress: { ...state.gameState.sequenceProgress, [sequenceId]: position },
        },
      };
      console.log('🎯 Updated sequence progress:', newState.gameState.sequenceProgress);
      return newState;
    });
  },

  getSequenceProgress: (sequenceId) => {
    const progress = get().gameState.sequenceProgress[sequenceId] || 0;
    console.log('📊 Getting sequence progress:', { sequenceId, progress });
    return progress;
  },

  resetSequence: (sequenceId) => {
    console.log('🔄 Resetting sequence:', sequenceId);
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          sequenceProgress: { ...state.gameState.sequenceProgress, [sequenceId]: 0 },
        },
      };
      console.log('✅ Sequence reset complete');
      return newState;
    });
  },

  setCustomFlag: (key, value) => {
    console.log('🚩 Setting custom flag:', { key, value });
    set(state => {
      const newState = {
        gameState: {
          ...state.gameState,
          customFlags: { ...state.gameState.customFlags, [key]: value },
        },
      };
      console.log('📌 Updated custom flags:', newState.gameState.customFlags);
      return newState;
    });
  },

  getCustomFlag: (key) => {
    const value = get().gameState.customFlags[key];
    console.log('🚩 Getting custom flag:', { key, value });
    return value;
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
    console.log('✅ Game state reset complete');
  },
}));

console.log('🎮 Player store created');