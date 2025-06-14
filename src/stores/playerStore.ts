import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { InventoryItem } from '../types';

interface PlayerState {
  inventory: InventoryItem[];
  gameState: Record<string, any>;
  currentGameId: string | null;
  isLoading: boolean;
  
  // Game playing
  startGame: (gameId: string, userId: string) => Promise<string | null>;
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

  startGame: async (gameId, userId) => {
    try {
      set({ isLoading: true });

      // Always start with empty inventory and game state
      set({
        inventory: [],
        gameState: {},
        currentGameId: gameId,
      });

      // Check if there's existing progress
      const { data: progress, error } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('game_id', gameId)
        .single();

      let currentSceneId = null;

      if (error && error.code === 'PGRST116') {
        // No existing progress, create new record with empty state
        const { error: insertError } = await supabase
          .from('user_progress')
          .insert({
            user_id: userId,
            game_id: gameId,
            inventory: [],
            game_state: {},
          });

        if (insertError) {
          console.error('Error creating progress:', insertError);
        }
      } else if (!error && progress) {
        // Existing progress found, but we still start with empty inventory
        // Only restore the current scene
        currentSceneId = progress.current_scene_id;
      }

      set({ isLoading: false });
      return currentSceneId;
    } catch (error) {
      console.error('Error starting game:', error);
      set({ isLoading: false });
      return null;
    }
  },

  saveProgress: async (sceneId, inventory, state) => {
    try {
      const currentGameId = get().currentGameId;
      if (!currentGameId) return false;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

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
          user_id: user.id,
          game_id: currentGameId,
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
        .single();

      if (error) {
        if (error.code !== 'PGRST116') { // Ignore "no rows found" error
          console.error('Error loading progress:', error);
        }
        set({ isLoading: false });
        return;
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
    if (!item || !item.id || !item.name) {
      console.warn('Invalid item passed to addToInventory:', item);
      return;
    }

    set(state => {
      // Check if item already exists
      const exists = state.inventory.some(existingItem => 
        existingItem && existingItem.id === item.id
      );
      
      if (!exists) {
        const newItem = {
          id: item.id,
          name: item.name,
          description: item.description || '',
          icon: item.icon || '📦'
        };
        
        return { 
          inventory: [...state.inventory, newItem] 
        };
      }
      
      return state; // No change if item already exists
    });
  },

  removeFromInventory: (itemId) => {
    if (!itemId) return;
    
    set(state => ({
      inventory: state.inventory.filter(item => 
        item && item.id !== itemId
      ),
    }));
  },

  hasItem: (itemId) => {
    if (!itemId) return false;
    
    return get().inventory.some(item => 
      item && item.id === itemId
    );
  },

  updateGameState: (key, value) => {
    if (!key) return;
    
    set(state => ({
      gameState: { ...state.gameState, [key]: value },
    }));
  },

  getGameState: (key) => {
    const state = get().gameState;
    if (key) {
      return state[key];
    }
    return state;
  },

  resetGameState: () => {
    set({
      inventory: [],
      gameState: {},
      currentGameId: null,
    });
  },
}));