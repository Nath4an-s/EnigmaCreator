import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { InventoryItem } from '../types';

interface PlayerState {
  // Keep minimal state for persistence only
  currentGameId: string | null;
  isLoading: boolean;
  
  // Game playing
  saveProgress: (gameId: string, userId: string, sceneId: string, inventory: InventoryItem[], state: Record<string, any>) => Promise<boolean>;
  
  // State management
  resetGameState: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentGameId: null,
  isLoading: false,

  saveProgress: async (gameId, userId, sceneId, inventory, state) => {
    try {
      set({ currentGameId: gameId });

      // Don't save inventory or collected objects - always save empty
      const cleanState = {
        ...state
      };
      // Remove collectedObjects from state to prevent loading them
      delete cleanState.collectedObjects;

      console.log('💾 Saving progress (without inventory):', {
        gameId,
        sceneId
      });

      const { error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: userId,
          game_id: gameId,
          current_scene_id: sceneId,
          inventory: [], // Always save empty inventory
          game_state: cleanState, // Save state without collectedObjects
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

  resetGameState: () => {
    console.log('🔄 Resetting game state');
    set({
      currentGameId: null,
    });
  },
}));