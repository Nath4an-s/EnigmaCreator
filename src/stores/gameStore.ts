import { create } from 'zustand';
import type { Game, Scene, InteractiveObject } from '../types';

interface GameState {
  games: Game[];
  currentGame: Game | null;
  currentScene: Scene | null;
  
  // Game management
  createGame: (title: string, description: string, creatorId: string) => Game;
  updateGame: (gameId: string, updates: Partial<Game>) => void;
  deleteGame: (gameId: string) => void;
  loadGame: (gameId: string) => Game | null;
  publishGame: (gameId: string) => void;
  
  // Scene management
  createScene: (gameId: string, name: string, backgroundImage: string) => Scene;
  updateScene: (sceneId: string, updates: Partial<Scene>) => void;
  deleteScene: (sceneId: string) => void;
  setCurrentScene: (scene: Scene) => void;
  
  // Interactive object management
  addInteractiveObject: (sceneId: string, object: Omit<InteractiveObject, 'id' | 'sceneId'>) => void;
  updateInteractiveObject: (objectId: string, updates: Partial<InteractiveObject>) => void;
  deleteInteractiveObject: (objectId: string) => void;
  
  // Data persistence
  loadGames: (creatorId?: string) => void;
  saveGames: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  games: [],
  currentGame: null,
  currentScene: null,

  createGame: (title, description, creatorId) => {
    const newGame: Game = {
      id: crypto.randomUUID(),
      creatorId,
      title,
      description,
      published: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      scenes: [],
    };

    set(state => ({
      games: [...state.games, newGame],
      currentGame: newGame,
    }));

    get().saveGames();
    return newGame;
  },

  updateGame: (gameId, updates) => {
    set(state => ({
      games: state.games.map(game =>
        game.id === gameId
          ? { ...game, ...updates, updatedAt: new Date().toISOString() }
          : game
      ),
      currentGame: state.currentGame?.id === gameId
        ? { ...state.currentGame, ...updates, updatedAt: new Date().toISOString() }
        : state.currentGame,
    }));
    get().saveGames();
  },

  deleteGame: (gameId) => {
    set(state => ({
      games: state.games.filter(game => game.id !== gameId),
      currentGame: state.currentGame?.id === gameId ? null : state.currentGame,
    }));
    get().saveGames();
  },

  loadGame: (gameId) => {
    const game = get().games.find(g => g.id === gameId) || null;
    set({ currentGame: game });
    return game;
  },

  publishGame: (gameId) => {
    get().updateGame(gameId, { published: true });
  },

  createScene: (gameId, name, backgroundImage) => {
    const newScene: Scene = {
      id: crypto.randomUUID(),
      gameId,
      name,
      backgroundImage,
      position: get().games.find(g => g.id === gameId)?.scenes.length || 0,
      interactiveObjects: [],
      width: 800,
      height: 600,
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

    get().saveGames();
    return newScene;
  },

  updateScene: (sceneId, updates) => {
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
    get().saveGames();
  },

  deleteScene: (sceneId) => {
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
    get().saveGames();
  },

  setCurrentScene: (scene) => {
    set({ currentScene: scene });
  },

  addInteractiveObject: (sceneId, object) => {
    const newObject: InteractiveObject = {
      ...object,
      id: crypto.randomUUID(),
      sceneId,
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

    get().saveGames();
  },

  updateInteractiveObject: (objectId, updates) => {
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
    get().saveGames();
  },

  deleteInteractiveObject: (objectId) => {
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
    get().saveGames();
  },

  loadGames: (creatorId) => {
    const savedGames = localStorage.getItem('enigma_games');
    if (savedGames) {
      const games = JSON.parse(savedGames);
      set({
        games: creatorId ? games.filter((g: Game) => g.creatorId === creatorId) : games,
      });
    }
  },

  saveGames: () => {
    localStorage.setItem('enigma_games', JSON.stringify(get().games));
  },
}));