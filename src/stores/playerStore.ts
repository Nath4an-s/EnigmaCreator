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
      set({ isLoading: true, currentGameId: gameId, inventory: [], gamestate: {} });

      // 1. Tenter de charger une progression existante
      const { data: progress, error: loadError } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('game_id', gameId)
        .single();

      if (loadError && loadError.code !== 'PGRST116') { // PGRST116 = no rows found, ce qui est normal s'il n'y a pas de sauvegarde
        console.error('Error loading progress on start:', loadError);
        // On continue avec un état vide
      }

      // Si une progression existe, on l'utilise
      if (progress) {
        const validInventory = (progress.inventory || []).filter(
          (item: any) => item && item.id && item.name
        );
        set({
          inventory: validInventory,
          gameState: progress.game_state || {},
          isLoading: false,
        });
        // Renvoie l'ID de la dernière scène sauvegardée
        return progress.current_scene_id;
      }

      // 2. Si aucune progression n'existe, on initialise
      set({
        inventory: [],
        gameState: {},
        isLoading: false,
      });

      // Renvoie null car c'est une nouvelle partie
      return null;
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

      // Filter out null/undefined items and ensure all items have required properties
      const validInventory = inventory.filter(item => 
        item && 
        item !== null && 
        item !== undefined && 
        item.id && 
        item.name
      );

      const { error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: user.id,
          game_id: currentGameId,
          current_scene_id: sceneId,
          inventory: validInventory, // Save the full InventoryItem objects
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

      // Filter and validate inventory items
      const validInventory = (data.inventory || []).filter(item => 
        item && 
        item !== null && 
        item !== undefined && 
        typeof item === 'object' &&
        item.id && 
        item.name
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
    // Only add valid items to inventory and prevent duplicates
    if (item && item !== null && item !== undefined && item.id && item.name) {
      set(state => {
        // Check if item already exists
        const exists = state.inventory.some(existingItem => existingItem.id === item.id);
        if (!exists) {
          return {
            inventory: [...state.inventory, item],
          };
        }
        return state; // Don't add if already exists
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