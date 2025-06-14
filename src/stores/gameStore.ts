import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './authStore';
import type { Game, Scene, InteractiveObject } from '../types';

interface GameState {
  games: Game[];
  currentGame: Game | null;
  currentScene: Scene | null;
  isLoading: boolean;
  error: string | null;
  
  // Game management
  createGame: (title: string, description: string, creatorId: string) => Promise<Game | null>;
  updateGame: (gameId: string, updates: Partial<Game>) => Promise<boolean>;
  deleteGame: (gameId: string) => Promise<boolean>;
  loadGame: (gameId: string) => Promise<Game | null>;
  publishGame: (gameId: string) => Promise<boolean>;
  
  // Scene management
  createScene: (gameId: string, name: string, backgroundImage: string) => Promise<Scene | null>;
  updateScene: (sceneId: string, updates: Partial<Scene>) => Promise<boolean>;
  deleteScene: (sceneId: string) => Promise<boolean>;
  setCurrentScene: (scene: Scene | null) => void;
  
  // Interactive object management
  addInteractiveObject: (sceneId: string, object: Omit<InteractiveObject, 'id' | 'sceneId'>) => Promise<boolean>;
  updateInteractiveObject: (objectId: string, updates: Partial<InteractiveObject>) => Promise<boolean>;
  deleteInteractiveObject: (objectId: string) => Promise<boolean>;
  
  // Data loading
  loadGames: (creatorId?: string) => Promise<void>;
  loadPublishedGames: () => Promise<void>;
  clearError: () => void;
  resetStore: () => void;
}

// Helper function to check session before operations
const checkSessionBeforeOperation = async (): Promise<boolean> => {
  const authStore = useAuthStore.getState();
  
  if (!authStore.isAuthenticated || !authStore.sessionChecked) {
    console.log('❌ Not authenticated or session not checked, validating...');
    const isValid = await authStore.checkSession();
    if (!isValid) {
      console.log('❌ Session validation failed');
      return false;
    }
  }
  
  return true;
};

// Helper function to handle auth errors
const handleAuthError = async (error: any, operation: string): Promise<boolean> => {
  console.error(`❌ Error in ${operation}:`, error);
  
  // Check if it's an auth-related error
  if (error.code === 'PGRST301' || 
      error.message?.includes('JWT') || 
      error.message?.includes('expired') ||
      error.message?.includes('invalid') ||
      error.status === 401) {
    
    console.log('🔄 Auth error detected, attempting session refresh...');
    const authStore = useAuthStore.getState();
    const sessionValid = await authStore.checkSession();
    
    if (!sessionValid) {
      console.log('❌ Session refresh failed');
      return false;
    }
    
    console.log('✅ Session refreshed, operation can be retried');
    return true; // Indicate that operation can be retried
  }
  
  return false;
};

export const useGameStore = create<GameState>((set, get) => ({
  games: [],
  currentGame: null,
  currentScene: null,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  resetStore: () => set({
    games: [],
    currentGame: null,
    currentScene: null,
    isLoading: false,
    error: null,
  }),

  createGame: async (title, description, creatorId) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return null;
      }
      
      const { data, error } = await supabase
        .from('games')
        .insert({
          title,
          description,
          creator_id: creatorId,
        })
        .select()
        .single();

      if (error) {
        const canRetry = await handleAuthError(error, 'createGame');
        if (canRetry) {
          // Retry the operation once
          const { data: retryData, error: retryError } = await supabase
            .from('games')
            .insert({
              title,
              description,
              creator_id: creatorId,
            })
            .select()
            .single();
            
          if (retryError) {
            set({ error: 'Failed to create game. Please try again.' });
            return null;
          }
          data = retryData;
        } else {
          set({ error: 'Failed to create game. Please try again.' });
          return null;
        }
      }

      const newGame: Game = {
        id: data.id,
        creatorId: data.creator_id,
        title: data.title,
        description: data.description,
        published: data.published,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        scenes: [],
        thumbnail: data.thumbnail,
      };

      // Add to games list and set as current
      set(state => ({
        games: [newGame, ...state.games],
        currentGame: newGame,
        currentScene: null,
      }));

      return newGame;
    } catch (error) {
      console.error('❌ Error creating game:', error);
      set({ error: 'Network error. Please check your connection.' });
      return null;
    }
  },

  updateGame: async (gameId, updates) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return false;
      }
      
      const { error } = await supabase
        .from('games')
        .update(updates)
        .eq('id', gameId);

      if (error) {
        const canRetry = await handleAuthError(error, 'updateGame');
        if (canRetry) {
          // Retry the operation once
          const { error: retryError } = await supabase
            .from('games')
            .update(updates)
            .eq('id', gameId);
            
          if (retryError) {
            set({ error: 'Failed to update game. Please try again.' });
            return false;
          }
        } else {
          set({ error: 'Failed to update game. Please try again.' });
          return false;
        }
      }

      set(state => ({
        games: state.games.map(game =>
          game.id === gameId ? { ...game, ...updates } : game
        ),
        currentGame: state.currentGame?.id === gameId
          ? { ...state.currentGame, ...updates }
          : state.currentGame,
      }));

      return true;
    } catch (error) {
      console.error('❌ Error updating game:', error);
      set({ error: 'Network error. Please check your connection.' });
      return false;
    }
  },

  deleteGame: async (gameId) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return false;
      }
      
      const { error } = await supabase
        .from('games')
        .delete()
        .eq('id', gameId);

      if (error) {
        const canRetry = await handleAuthError(error, 'deleteGame');
        if (canRetry) {
          // Retry the operation once
          const { error: retryError } = await supabase
            .from('games')
            .delete()
            .eq('id', gameId);
            
          if (retryError) {
            set({ error: 'Failed to delete game. Please try again.' });
            return false;
          }
        } else {
          set({ error: 'Failed to delete game. Please try again.' });
          return false;
        }
      }

      set(state => ({
        games: state.games.filter(game => game.id !== gameId),
        currentGame: state.currentGame?.id === gameId ? null : state.currentGame,
        currentScene: state.currentGame?.id === gameId ? null : state.currentScene,
      }));

      return true;
    } catch (error) {
      console.error('❌ Error deleting game:', error);
      set({ error: 'Network error. Please check your connection.' });
      return false;
    }
  },

  loadGame: async (gameId) => {
    try {
      set({ isLoading: true, error: null });

      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ 
          isLoading: false, 
          error: 'Session expired. Please log in again.' 
        });
        return null;
      }

      // Load game with scenes and interactive objects
      const { data: gameData, error: gameError } = await supabase
        .from('games')
        .select(`
          *,
          scenes (
            *,
            interactive_objects (*)
          )
        `)
        .eq('id', gameId)
        .single();

      if (gameError) {
        const canRetry = await handleAuthError(gameError, 'loadGame');
        if (canRetry) {
          // Retry the operation once
          const { data: retryData, error: retryError } = await supabase
            .from('games')
            .select(`
              *,
              scenes (
                *,
                interactive_objects (*)
              )
            `)
            .eq('id', gameId)
            .single();
            
          if (retryError) {
            if (retryError.code === 'PGRST116') {
              set({ 
                isLoading: false, 
                error: 'Game not found.' 
              });
            } else {
              set({ 
                isLoading: false, 
                error: 'Failed to load game. Please try again.' 
              });
            }
            return null;
          }
          gameData = retryData;
        } else {
          if (gameError.code === 'PGRST116') {
            set({ 
              isLoading: false, 
              error: 'Game not found.' 
            });
          } else {
            set({ 
              isLoading: false, 
              error: 'Failed to load game. Please try again.' 
            });
          }
          return null;
        }
      }

      const game: Game = {
        id: gameData.id,
        creatorId: gameData.creator_id,
        title: gameData.title,
        description: gameData.description,
        published: gameData.published,
        createdAt: gameData.created_at,
        updatedAt: gameData.updated_at,
        thumbnail: gameData.thumbnail,
        scenes: gameData.scenes.map((scene: any) => ({
          id: scene.id,
          gameId: scene.game_id,
          name: scene.name,
          backgroundImage: scene.background_image,
          position: scene.position,
          width: scene.width,
          height: scene.height,
          interactiveObjects: scene.interactive_objects.map((obj: any) => ({
            id: obj.id,
            sceneId: obj.scene_id,
            type: obj.type,
            x: obj.x,
            y: obj.y,
            width: obj.width,
            height: obj.height,
            shape: obj.shape,
            properties: obj.properties,
            conditions: obj.conditions,
          })),
        })),
      };

      set({ 
        currentGame: game,
        currentScene: game.scenes.length > 0 ? game.scenes[0] : null,
        isLoading: false,
        error: null,
      });

      return game;
    } catch (error) {
      console.error('❌ Error loading game:', error);
      set({ 
        isLoading: false, 
        error: 'Network error. Please check your connection.' 
      });
      return null;
    }
  },

  publishGame: async (gameId) => {
    return get().updateGame(gameId, { published: true });
  },

  createScene: async (gameId, name, backgroundImage) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return null;
      }
      
      const { data, error } = await supabase
        .from('scenes')
        .insert({
          game_id: gameId,
          name,
          background_image: backgroundImage,
          position: 0,
          width: 800,
          height: 600,
        })
        .select()
        .single();

      if (error) {
        const canRetry = await handleAuthError(error, 'createScene');
        if (canRetry) {
          // Retry the operation once
          const { data: retryData, error: retryError } = await supabase
            .from('scenes')
            .insert({
              game_id: gameId,
              name,
              background_image: backgroundImage,
              position: 0,
              width: 800,
              height: 600,
            })
            .select()
            .single();
            
          if (retryError) {
            set({ error: 'Failed to create scene. Please try again.' });
            return null;
          }
          data = retryData;
        } else {
          set({ error: 'Failed to create scene. Please try again.' });
          return null;
        }
      }

      const newScene: Scene = {
        id: data.id,
        gameId: data.game_id,
        name: data.name,
        backgroundImage: data.background_image,
        position: data.position,
        width: data.width,
        height: data.height,
        interactiveObjects: [],
      };

      set(state => ({
        games: state.games.map(game =>
          game.id === gameId
            ? { ...game, scenes: [...game.scenes, newScene] }
            : game
        ),
        currentGame: state.currentGame?.id === gameId
          ? { ...state.currentGame, scenes: [...state.currentGame.scenes, newScene] }
          : state.currentGame,
        currentScene: newScene,
      }));

      return newScene;
    } catch (error) {
      console.error('❌ Error creating scene:', error);
      set({ error: 'Network error. Please check your connection.' });
      return null;
    }
  },

  updateScene: async (sceneId, updates) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return false;
      }
      
      const { error } = await supabase
        .from('scenes')
        .update(updates)
        .eq('id', sceneId);

      if (error) {
        const canRetry = await handleAuthError(error, 'updateScene');
        if (canRetry) {
          // Retry the operation once
          const { error: retryError } = await supabase
            .from('scenes')
            .update(updates)
            .eq('id', sceneId);
            
          if (retryError) {
            set({ error: 'Failed to update scene. Please try again.' });
            return false;
          }
        } else {
          set({ error: 'Failed to update scene. Please try again.' });
          return false;
        }
      }

      set(state => ({
        games: state.games.map(game => ({
          ...game,
          scenes: game.scenes.map(scene =>
            scene.id === sceneId ? { ...scene, ...updates } : scene
          ),
        })),
        currentGame: state.currentGame ? {
          ...state.currentGame,
          scenes: state.currentGame.scenes.map(scene =>
            scene.id === sceneId ? { ...scene, ...updates } : scene
          ),
        } : null,
        currentScene: state.currentScene?.id === sceneId
          ? { ...state.currentScene, ...updates }
          : state.currentScene,
      }));

      return true;
    } catch (error) {
      console.error('❌ Error updating scene:', error);
      set({ error: 'Network error. Please check your connection.' });
      return false;
    }
  },

  deleteScene: async (sceneId) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return false;
      }
      
      const { error } = await supabase
        .from('scenes')
        .delete()
        .eq('id', sceneId);

      if (error) {
        const canRetry = await handleAuthError(error, 'deleteScene');
        if (canRetry) {
          // Retry the operation once
          const { error: retryError } = await supabase
            .from('scenes')
            .delete()
            .eq('id', sceneId);
            
          if (retryError) {
            set({ error: 'Failed to delete scene. Please try again.' });
            return false;
          }
        } else {
          set({ error: 'Failed to delete scene. Please try again.' });
          return false;
        }
      }

      set(state => ({
        games: state.games.map(game => ({
          ...game,
          scenes: game.scenes.filter(scene => scene.id !== sceneId),
        })),
        currentGame: state.currentGame ? {
          ...state.currentGame,
          scenes: state.currentGame.scenes.filter(scene => scene.id !== sceneId),
        } : null,
        currentScene: state.currentScene?.id === sceneId ? null : state.currentScene,
      }));

      return true;
    } catch (error) {
      console.error('❌ Error deleting scene:', error);
      set({ error: 'Network error. Please check your connection.' });
      return false;
    }
  },

  setCurrentScene: (scene) => {
    set({ currentScene: scene });
  },

  addInteractiveObject: async (sceneId, object) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return false;
      }
      
      const { data, error } = await supabase
        .from('interactive_objects')
        .insert({
          scene_id: sceneId,
          type: object.type,
          x: object.x,
          y: object.y,
          width: object.width,
          height: object.height,
          shape: object.shape,
          properties: object.properties,
          conditions: object.conditions,
        })
        .select()
        .single();

      if (error) {
        const canRetry = await handleAuthError(error, 'addInteractiveObject');
        if (canRetry) {
          // Retry the operation once
          const { data: retryData, error: retryError } = await supabase
            .from('interactive_objects')
            .insert({
              scene_id: sceneId,
              type: object.type,
              x: object.x,
              y: object.y,
              width: object.width,
              height: object.height,
              shape: object.shape,
              properties: object.properties,
              conditions: object.conditions,
            })
            .select()
            .single();
            
          if (retryError) {
            set({ error: 'Failed to add object. Please try again.' });
            return false;
          }
          data = retryData;
        } else {
          set({ error: 'Failed to add object. Please try again.' });
          return false;
        }
      }

      const newObject: InteractiveObject = {
        id: data.id,
        sceneId: data.scene_id,
        type: data.type,
        x: data.x,
        y: data.y,
        width: data.width,
        height: data.height,
        shape: data.shape,
        properties: data.properties,
        conditions: data.conditions,
      };

      set(state => ({
        games: state.games.map(game => ({
          ...game,
          scenes: game.scenes.map(scene =>
            scene.id === sceneId
              ? { ...scene, interactiveObjects: [...scene.interactiveObjects, newObject] }
              : scene
          ),
        })),
        currentGame: state.currentGame ? {
          ...state.currentGame,
          scenes: state.currentGame.scenes.map(scene =>
            scene.id === sceneId
              ? { ...scene, interactiveObjects: [...scene.interactiveObjects, newObject] }
              : scene
          ),
        } : null,
        currentScene: state.currentScene?.id === sceneId
          ? { ...state.currentScene, interactiveObjects: [...state.currentScene.interactiveObjects, newObject] }
          : state.currentScene,
      }));

      return true;
    } catch (error) {
      console.error('❌ Error adding interactive object:', error);
      set({ error: 'Network error. Please check your connection.' });
      return false;
    }
  },

  updateInteractiveObject: async (objectId, updates) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return false;
      }
      
      const { error } = await supabase
        .from('interactive_objects')
        .update(updates)
        .eq('id', objectId);

      if (error) {
        const canRetry = await handleAuthError(error, 'updateInteractiveObject');
        if (canRetry) {
          // Retry the operation once
          const { error: retryError } = await supabase
            .from('interactive_objects')
            .update(updates)
            .eq('id', objectId);
            
          if (retryError) {
            set({ error: 'Failed to update object. Please try again.' });
            return false;
          }
        } else {
          set({ error: 'Failed to update object. Please try again.' });
          return false;
        }
      }

      set(state => ({
        games: state.games.map(game => ({
          ...game,
          scenes: game.scenes.map(scene => ({
            ...scene,
            interactiveObjects: scene.interactiveObjects.map(obj =>
              obj.id === objectId ? { ...obj, ...updates } : obj
            ),
          })),
        })),
        currentGame: state.currentGame ? {
          ...state.currentGame,
          scenes: state.currentGame.scenes.map(scene => ({
            ...scene,
            interactiveObjects: scene.interactiveObjects.map(obj =>
              obj.id === objectId ? { ...obj, ...updates } : obj
            ),
          })),
        } : null,
        currentScene: state.currentScene ? {
          ...state.currentScene,
          interactiveObjects: state.currentScene.interactiveObjects.map(obj =>
            obj.id === objectId ? { ...obj, ...updates } : obj
          ),
        } : state.currentScene,
      }));

      return true;
    } catch (error) {
      console.error('❌ Error updating interactive object:', error);
      set({ error: 'Network error. Please check your connection.' });
      return false;
    }
  },

  deleteInteractiveObject: async (objectId) => {
    try {
      set({ error: null });
      
      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ error: 'Session expired. Please log in again.' });
        return false;
      }
      
      const { error } = await supabase
        .from('interactive_objects')
        .delete()
        .eq('id', objectId);

      if (error) {
        const canRetry = await handleAuthError(error, 'deleteInteractiveObject');
        if (canRetry) {
          // Retry the operation once
          const { error: retryError } = await supabase
            .from('interactive_objects')
            .delete()
            .eq('id', objectId);
            
          if (retryError) {
            set({ error: 'Failed to delete object. Please try again.' });
            return false;
          }
        } else {
          set({ error: 'Failed to delete object. Please try again.' });
          return false;
        }
      }

      set(state => ({
        games: state.games.map(game => ({
          ...game,
          scenes: game.scenes.map(scene => ({
            ...scene,
            interactiveObjects: scene.interactiveObjects.filter(obj => obj.id !== objectId),
          })),
        })),
        currentGame: state.currentGame ? {
          ...state.currentGame,
          scenes: state.currentGame.scenes.map(scene => ({
            ...scene,
            interactiveObjects: scene.interactiveObjects.filter(obj => obj.id !== objectId),
          })),
        } : null,
        currentScene: state.currentScene ? {
          ...state.currentScene,
          interactiveObjects: state.currentScene.interactiveObjects.filter(obj => obj.id !== objectId),
        } : state.currentScene,
      }));

      return true;
    } catch (error) {
      console.error('❌ Error deleting interactive object:', error);
      set({ error: 'Network error. Please check your connection.' });
      return false;
    }
  },

  loadGames: async (creatorId) => {
    try {
      set({ isLoading: true, error: null });

      // Check session before operation
      const sessionValid = await checkSessionBeforeOperation();
      if (!sessionValid) {
        set({ 
          isLoading: false, 
          error: 'Session expired. Please log in again.' 
        });
        return;
      }

      let query = supabase
        .from('games')
        .select(`
          *,
          scenes (
            *,
            interactive_objects (*)
          )
        `);

      if (creatorId) {
        query = query.eq('creator_id', creatorId);
      } else {
        query = query.eq('published', true);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        const canRetry = await handleAuthError(error, 'loadGames');
        if (canRetry) {
          // Retry the operation once
          let retryQuery = supabase
            .from('games')
            .select(`
              *,
              scenes (
                *,
                interactive_objects (*)
              )
            `);

          if (creatorId) {
            retryQuery = retryQuery.eq('creator_id', creatorId);
          } else {
            retryQuery = retryQuery.eq('published', true);
          }

          const { data: retryData, error: retryError } = await retryQuery.order('created_at', { ascending: false });
          
          if (retryError) {
            set({ 
              isLoading: false, 
              error: 'Failed to load games. Please try again.' 
            });
            return;
          }
          data = retryData;
        } else {
          set({ 
            isLoading: false, 
            error: 'Failed to load games. Please try again.' 
          });
          return;
        }
      }

      const games: Game[] = data.map((gameData: any) => ({
        id: gameData.id,
        creatorId: gameData.creator_id,
        title: gameData.title,
        description: gameData.description,
        published: gameData.published,
        createdAt: gameData.created_at,
        updatedAt: gameData.updated_at,
        thumbnail: gameData.thumbnail,
        scenes: gameData.scenes.map((scene: any) => ({
          id: scene.id,
          gameId: scene.game_id,
          name: scene.name,
          backgroundImage: scene.background_image,
          position: scene.position,
          width: scene.width,
          height: scene.height,
          interactiveObjects: scene.interactive_objects.map((obj: any) => ({
            id: obj.id,
            sceneId: obj.scene_id,
            type: obj.type,
            x: obj.x,
            y: obj.y,
            width: obj.width,
            height: obj.height,
            shape: obj.shape,
            properties: obj.properties,
            conditions: obj.conditions,
          })),
        })),
      }));

      set({ games, isLoading: false, error: null });
    } catch (error) {
      console.error('❌ Error loading games:', error);
      set({ 
        isLoading: false, 
        error: 'Network error. Please check your connection.' 
      });
    }
  },

  loadPublishedGames: async () => {
    return get().loadGames();
  },
}));