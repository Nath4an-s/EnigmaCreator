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

    // Don't save collected objects or inventory
    const cleanState = {
      ...state
    };
    // Remove collectedObjects from state
    delete cleanState.collectedObjects;

    console.log('💾 Saving progress:', {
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
      console.log('📂 No saved progress found');
      return null;
    }

    const gameState = data.game_state || {};

    console.log('📁 Loaded progress:', {
      currentScene: data.current_scene_id
    });

    return {
      inventory: [], // Always return empty inventory
      gameState: gameState, // Return state without collectedObjects
      currentSceneId: data.current_scene_id
    };
  } catch (error) {
    console.error('Error loading progress:', error);
    set({ isLoading: false });
    return null;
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
      console.log('📂 No saved progress found');
      return null;
    }

    // Ensure collectedObjects is properly loaded
    const gameState = data.game_state || {};
    const collectedObjects = Array.isArray(gameState.collectedObjects) 
      ? [...new Set(gameState.collectedObjects)] // Remove duplicates
      : [];

    console.log('📁 Loaded progress:', {
      collectedObjectsCount: collectedObjects.length,
      currentScene: data.current_scene_id
    });

    return {
      inventory: [], // Always return empty inventory
      gameState: {
        ...gameState,
        collectedObjects
      },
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