// src/stores/playerStore.ts

import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { InventoryItem } from '../types';

interface PlayerState {
  inventory: InventoryItem[];
  gameState: Record<string, any>;
  currentGameId: string | null;
  isLoading: boolean;
  
  // Game playing
  startGame: (gameId: string) => void;
  saveProgress: (sceneId: string, inventory: InventoryItem[], state: Record<string, any>) => Promise<boolean>;
  loadProgress: (gameId: string, userId: string) => Promise<void>;
  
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
  isLoading: false,

  // Fonction simplifiée pour démarrer/réinitialiser une partie
  startGame: (gameId) => {
    set({
      inventory: [],
      gameState: {},
      currentGameId: gameId,
      isLoading: false,
    });
  },

  saveProgress: async (sceneId, inventory, state) => {
    try {
      const currentGameId = get().currentGameId;
      if (!currentGameId) return false;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const validInventory = inventory.filter(item => 
        item && item.id && item.name
      );

      const { error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: user.id,
          game_id: currentGameId,
          current_scene_id: sceneId,
          inventory: validInventory,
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
        if (error.code !== 'PGRST116') { // Ignore "no rows found" error
          console.error('Error loading progress:', error);
        }
        set({ isLoading: false });
        return;
      }

      const validInventory = (data.inventory || []).filter(item => 
        item && typeof item === 'object' && item.id && item.name
      );

      set({
        inventory: validInventory,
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
    if (item && item.id && item.name) {
      set(state => {
        const exists = state.inventory.some(existingItem => existingItem.id === item.id);
        if (!exists) {
          return { inventory: [...state.inventory, item] };
        }
        return state;
      });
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
    if (key) {
      return get().gameState[key];
    }
    return get().gameState;
  },

  resetGameState: () => {
    set({
      inventory: [],
      gameState: {},
      currentGameId: null,
    });
  },
}));