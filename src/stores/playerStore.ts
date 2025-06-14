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

      // Remove duplicates by ID
      const uniqueInventory = validInventory.filter((item, index, arr) => 
        arr.findIndex(i => i.id === item.id) === index
      );

      // Create a clean inventory array for database storage
      const inventoryForDB = uniqueInventory.map(item => ({
        id: item.id,
        name: item.name,
        description: item.description || '',
        icon: item.icon || '📦'
      }));

      // Ensure collectedObjects is properly serialized
      const cleanState = {
        ...state,
        collectedObjects: Array.isArray(state.collectedObjects) 
          ? [...new Set(state.collectedObjects)] // Remove duplicates
          : []
      };

      console.log('💾 Saving progress:', {
        gameId,
        sceneId,
        inventoryCount: inventoryForDB.length,
        collectedObjectsCount: cleanState.collectedObjects.length
      });

      const { error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: userId,
          game_id: gameId,
          current_scene_id: sceneId,
          inventory: inventoryForDB,
          game_state: cleanState,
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

      // Validate and clean inventory data from database
      const rawInventory = Array.isArray(data.inventory) ? data.inventory : [];
      const validInventory = rawInventory.filter(item => 
        item && 
        typeof item === 'object' && 
        item.id && 
        item.name &&
        typeof item.id === 'string' &&
        typeof item.name === 'string'
      );

      // Remove duplicates by ID
      const uniqueInventory = validInventory.filter((item, index, arr) => 
        arr.findIndex(i => i.id === item.id) === index
      );

      const cleanInventory = uniqueInventory.map(item => ({
        id: item.id,
        name: item.name,
        description: item.description || '',
        icon: item.icon || '📦'
      }));

      // Ensure collectedObjects is properly loaded
      const gameState = data.game_state || {};
      const collectedObjects = Array.isArray(gameState.collectedObjects) 
        ? [...new Set(gameState.collectedObjects)] // Remove duplicates
        : [];

      console.log('📁 Loaded progress:', {
        inventoryCount: cleanInventory.length,
        collectedObjectsCount: collectedObjects.length,
        currentScene: data.current_scene_id
      });

      return {
        inventory: cleanInventory,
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