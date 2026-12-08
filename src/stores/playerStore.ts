import { create } from "zustand";
import type { InventoryItem, GameState } from "../types";

interface PlayerState {
  // Simple in-memory game state - no persistence
  inventory: InventoryItem[];
  gameState: GameState;
  currentGameId: string | null;

  startGame: (gameId: string) => void;

  // Inventory management
  addToInventory: (item: InventoryItem) => void;
  removeFromInventory: (itemId: string) => void;
  hasItem: (itemId: string) => boolean;

  // Game state management
  addClickedObject: (objectId: string) => void;
  hasClickedObject: (objectId: string) => boolean;
  setSwitchState: (switchId: string, state: boolean) => void;
  getSwitchState: (switchId: string) => boolean;
  updateSequenceProgress: (sequenceId: string, position: number) => void;
  getSequenceProgress: (sequenceId: string) => number;
  resetSequence: (sequenceId: string) => void;
  setCustomFlag: (key: string, value: unknown) => void;
  getCustomFlag: (key: string) => unknown;
  resetGameState: () => void;
}

const emptyGameState = (): GameState => ({
  clickedObjects: [],
  collectedItems: [],
  switchStates: {},
  sequenceProgress: {},
  customFlags: {},
});

export const usePlayerStore = create<PlayerState>((set, get) => {
  const patchGameState = (patch: (gs: GameState) => Partial<GameState>) =>
    set((state) => ({ gameState: { ...state.gameState, ...patch(state.gameState) } }));

  return {
    inventory: [],
    gameState: emptyGameState(),
    currentGameId: null,

    startGame: (gameId) =>
      set({ currentGameId: gameId, inventory: [], gameState: emptyGameState() }),

    addToInventory: (item) =>
      set((state) => {
        if (state.inventory.some((existing) => existing.id === item.id)) {
          return state;
        }
        return {
          inventory: [...state.inventory, item],
          gameState: {
            ...state.gameState,
            collectedItems: [...state.gameState.collectedItems, item.id],
          },
        };
      }),

    removeFromInventory: (itemId) =>
      set((state) => ({
        inventory: state.inventory.filter((item) => item.id !== itemId),
        gameState: {
          ...state.gameState,
          collectedItems: state.gameState.collectedItems.filter(
            (id) => id !== itemId,
          ),
        },
      })),

    hasItem: (itemId) => get().inventory.some((item) => item.id === itemId),

    addClickedObject: (objectId) =>
      patchGameState((gs) => ({
        clickedObjects: [...new Set([...gs.clickedObjects, objectId])],
      })),

    hasClickedObject: (objectId) =>
      get().gameState.clickedObjects.includes(objectId),

    setSwitchState: (switchId, switchState) =>
      patchGameState((gs) => ({
        switchStates: { ...gs.switchStates, [switchId]: switchState },
      })),

    getSwitchState: (switchId) => get().gameState.switchStates[switchId] || false,

    updateSequenceProgress: (sequenceId, position) =>
      patchGameState((gs) => ({
        sequenceProgress: { ...gs.sequenceProgress, [sequenceId]: position },
      })),

    getSequenceProgress: (sequenceId) =>
      get().gameState.sequenceProgress[sequenceId] || 0,

    resetSequence: (sequenceId) =>
      patchGameState((gs) => ({
        sequenceProgress: { ...gs.sequenceProgress, [sequenceId]: 0 },
      })),

    setCustomFlag: (key, value) =>
      patchGameState((gs) => ({
        customFlags: { ...gs.customFlags, [key]: value },
      })),

    getCustomFlag: (key) => get().gameState.customFlags[key],

    resetGameState: () =>
      set({ inventory: [], gameState: emptyGameState(), currentGameId: null }),
  };
});
