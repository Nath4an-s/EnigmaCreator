import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { InventoryItem } from '../types';

interface PlayerState {
  inventory: InventoryItem[];
  gameState: Record<string, any>;
  currentGameId: string | null;
  isLoading: boolean;
  
  // Game playing
  startGame: (gameId: string, userId: string) => Promise<void>;
  saveProgress: (sceneId: string, inventory: InventoryItem[], state: Record<string, any>) => Promise<boolean>;
  loadProgress: (gameId: string, userId: string) => Promise<void>;
  
  // Inventory management
  addToInventory: (item: InventoryItem) => void;
  removeFromInventory: (itemId: string) => void;
  hasItem: (itemId: string) => boolean;
  
  // Game state
  updateGameState: (key: string, value: any) => void;
  getGameState: (key: string) => any;
  resetGameState: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  inventory: [],
  gameState: {},
  currentGameId: null,
  isLoading: false,

  startGame: async (gameId, userId) => {
    try {
      set({ isLoading: true, currentGameId: gameId });

      // Reset inventory and game state when starting a new game
      set({
        inventory: [],
        gameState: {},
      });

      // Use upsert to ensure a progress record exists
      const { error: upsertError } = await supabase
        .from('user_progress')
        .upsert({
          user_id: userId,
          game_id: gameId,
          inventory: [],
          game_state: {},
        }, { 
          onConflict: 'user_id,game_id',
          ignoreDuplicates: true 
        });

      if (upsertError) {
        console.error('Error upserting progress:', upsertError);
      }

      // Now fetch the existing progress record
      const { data: progress, error: selectError } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('game_id', gameId)
        .single();

      if (selectError) {
        console.error('Error loading progress:', selectError);
        set({
          inventory: [],
          gameState: {},
          isLoading: false,
        });
        return;
      }

      set({
        inventory: progress.inventory?.filter(item => item !== null && item !== undefined) || [],
        gameState: progress.game_state || {},
        isLoading: false,
      });
    } catch (error) {
      console.error('Error starting game:', error);
      set({ isLoading: false });
    }
  },

  saveProgress: async (sceneId, inventory, state) => {
    try {
      const currentGameId = get().currentGameId;
      if (!currentGameId) return false;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      // Filter out null/undefined items before saving
      const validInventory = inventory.filter(item => item !== null && item !== undefined);

      const { error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: user.id,
          game_id: currentGameId,
          current_scene_id: sceneId,
          inventory: validInventory, // Save only valid InventoryItem objects
          game_state: state,
          last_played: new Date().toISOString(),
        }, { 
          onConflict: 'user_id,game_id' 
        });

      if (error) {
        console.error('Error saving progress:', error);
        return false;
      }

      set({
        inventory: validInventory,
        gameState: state,
      });

      return true;
    } catch (error) {
      console.error('Error saving progress:', error);
      return false;
    }
  },

  loadProgress: async (gameId, userId) => {
    try {
      set({ isLoading: true });

      const { data, error } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('game_id', gameId)
        .single();

      if (error) {
        console.error('Error loading progress:', error);
        set({ isLoading: false });
        return;
      }

      set({
        inventory: data.inventory?.filter(item => item !== null && item !== undefined) || [],
        gameState: data.game_state || {},
        currentGameId: gameId,
        isLoading: false,
      });
    } catch (error) {
      console.error('Error loading progress:', error);
      set({ isLoading: false });
    }
  },

  addToInventory: (item) => {
    // Only add valid items to inventory
    if (item && item !== null && item !== undefined) {
      set(state => ({
        inventory: [...state.inventory, item],
      }));
    }
  },

  removeFromInventory: (itemId) => {
    set(state => ({
      inventory: state.inventory.filter(item => item && item.id !== itemId),
    }));
  },

  hasItem: (itemId) => {
    return get().inventory.some(item => item && item.id === itemId);
  },

  updateGameState: (key, value) => {
    set(state => ({
      gameState: { ...state.gameState, [key]: value },
    }));
  },

  getGameState: (key) => {
    return get().gameState[key];
  },

  resetGameState: () => {
    set({
      inventory: [],
      gameState: {},
      currentGameId: null,
    });
  },
}));