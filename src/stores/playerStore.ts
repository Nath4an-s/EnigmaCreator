import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { InventoryItem } from '../types';

interface PlayerState {
  // Keep minimal state for persistence only
  currentGameId: string | null;
  isLoading: boolean;
  
  // Game playing
  saveProgress: (gameId: string, userId: string, sceneId: string, inventory: InventoryItem[], state: Record<string, any>) => Promise<boolean>;
  loadProgress: (gameId: string, userId: string) => Promise<{ inventory: InventoryItem[]; gameState: Record<string, any>; currentSceneId: string | null } | null>;
  
  // State management
  resetGameState: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentGameId: null,
  isLoading: false,

  saveProgress: async (gameId, userId, sceneId, inventory, state) => {
    try {
      set({ currentGameId: gameId });

      // Ensure inventory items are valid and serialize properly
      const validInventory = inventory.filter(item => 
        item && 
        typeof item === 'object' && 
        item.id && 
        item.name &&
        typeof item.id === 'string' &&
        typeof item.name === 'string'
      );

      // Create a clean inventory array for database storage
      const inventoryForDB = validInventory.map(item => ({
        id: item.id,
        name: item.name,
        description: item.description || '',
        icon: item.icon || '📦'
      }));

      const { error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: userId,
          game_id: gameId,
          current_scene_id: sceneId,
          inventory: inventoryForDB,
          game_state: state || {},
          last_played: new Date().toISOString(),
        }, { 
          onConflict: 'user_id,game_id' 
        });

      if (error) {
        console.error('Error saving progress:', error);
        return false;
      }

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
        .maybeSingle();

      set({ isLoading: false });

      if (error) {
        console.error('Error loading progress:', error);
        return null;
      }

      // If no data found, return null (first time playing)
      if (!data) {
        return null;
      }

      // Validate and clean inventory data from database
      const rawInventory = data.inventory || [];
      const validInventory = rawInventory.filter(item => 
        item && 
        typeof item === 'object' && 
        item.id && 
        item.name &&
        typeof item.id === 'string' &&
        typeof item.name === 'string'
      ).map(item => ({
        id: item.id,
        name: item.name,
        description: item.description || '',
        icon: item.icon || '📦'
      }));

      return {
        inventory: validInventory,
        gameState: data.game_state || {},
        currentSceneId: data.current_scene_id
      };
    } catch (error) {
      console.error('Error loading progress:', error);
      set({ isLoading: false });
      return null;
    }
  },

  resetGameState: () => {
    set({
      currentGameId: null,
    });
  },
}));