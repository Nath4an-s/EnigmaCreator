import { create } from "zustand";
import { supabase } from "../lib/supabase";
import type { Game, Scene, InteractiveObject } from "../types";

// --- Database rows (snake_case) and their mapping to app models ---

interface ObjectRow {
  id: string;
  scene_id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: string;
  properties: InteractiveObject["properties"];
  conditions: InteractiveObject["conditions"];
}

interface SceneRow {
  id: string;
  game_id: string;
  name: string;
  background_image: string;
  position: number | null;
  width: number;
  height: number;
  interactive_objects?: ObjectRow[];
}

interface GameRow {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  published: boolean;
  created_at: string;
  updated_at: string;
  thumbnail: string | null;
  creator?: { id: string; username: string } | null;
  scenes?: SceneRow[];
}

const GAME_WITH_CONTENT = `
  *,
  creator:profiles(id, username),
  scenes (
    *,
    interactive_objects (*)
  )
`;

const toObject = (o: ObjectRow): InteractiveObject => ({
  id: o.id,
  sceneId: o.scene_id,
  type: o.type,
  x: o.x,
  y: o.y,
  width: o.width,
  height: o.height,
  shape: o.shape,
  properties: o.properties,
  conditions: o.conditions,
});

const toScene = (s: SceneRow): Scene => ({
  id: s.id,
  gameId: s.game_id,
  name: s.name,
  backgroundImage: s.background_image,
  position: s.position || 0,
  width: s.width,
  height: s.height,
  interactiveObjects: (s.interactive_objects ?? []).map(toObject),
});

const toGame = (g: GameRow): Game => ({
  id: g.id,
  creatorId: g.creator_id,
  title: g.title,
  description: g.description,
  published: g.published,
  createdAt: g.created_at,
  updatedAt: g.updated_at,
  thumbnail: g.thumbnail ?? undefined,
  creator: g.creator
    ? { id: g.creator.id, username: g.creator.username }
    : undefined,
  scenes: (g.scenes ?? [])
    .map(toScene)
    .sort((a, b) => a.position - b.position),
});

const NETWORK_ERROR = "Network error. Please check your connection.";

// --- Store ---

interface GameStoreState {
  games: Game[];
  currentGame: Game | null;
  currentScene: Scene | null;
  isLoading: boolean;
  error: string | null;

  // Game management
  createGame: (
    title: string,
    description: string,
    creatorId: string,
  ) => Promise<Game | null>;
  updateGame: (gameId: string, updates: Partial<Game>) => Promise<boolean>;
  deleteGame: (gameId: string) => Promise<boolean>;
  loadGame: (gameId: string) => Promise<Game | null>;
  publishGame: (gameId: string) => Promise<boolean>;

  // Scene management
  createScene: (
    gameId: string,
    name: string,
    backgroundImage: string,
  ) => Promise<Scene | null>;
  updateScene: (sceneId: string, updates: Partial<Scene>) => Promise<boolean>;
  deleteScene: (sceneId: string) => Promise<boolean>;
  setCurrentScene: (scene: Scene | null) => void;

  // Interactive object management
  addInteractiveObject: (
    sceneId: string,
    object: Omit<InteractiveObject, "id" | "sceneId">,
  ) => Promise<boolean>;
  updateInteractiveObject: (
    objectId: string,
    updates: Partial<InteractiveObject>,
  ) => Promise<boolean>;
  deleteInteractiveObject: (objectId: string) => Promise<boolean>;

  // Data loading
  loadGames: (creatorId?: string, options?: { all?: boolean }) => Promise<void>;
  loadPublishedGames: () => Promise<void>;
  clearError: () => void;
  resetStore: () => void;
}

/**
 * Scenes live in three places (games list, current game, current scene):
 * apply the same scene transform to all of them.
 */
const mapAllScenes = (
  state: GameStoreState,
  fn: (scene: Scene) => Scene,
): Pick<GameStoreState, "games" | "currentGame" | "currentScene"> => ({
  games: state.games.map((game) => ({ ...game, scenes: game.scenes.map(fn) })),
  currentGame: state.currentGame
    ? { ...state.currentGame, scenes: state.currentGame.scenes.map(fn) }
    : null,
  currentScene: state.currentScene ? fn(state.currentScene) : null,
});

const mapObjects =
  (fn: (objects: InteractiveObject[]) => InteractiveObject[]) =>
  (scene: Scene): Scene => ({
    ...scene,
    interactiveObjects: fn(scene.interactiveObjects),
  });

export const useGameStore = create<GameStoreState>((set, get) => ({
  games: [],
  currentGame: null,
  currentScene: null,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  resetStore: () =>
    set({
      games: [],
      currentGame: null,
      currentScene: null,
      isLoading: false,
      error: null,
    }),

  createGame: async (title, description, creatorId) => {
    try {
      set({ error: null });

      const { data, error } = await supabase
        .from("games")
        .insert({ title, description, creator_id: creatorId })
        .select()
        .single();

      if (error) {
        console.error("❌ Error creating game:", error);
        set({ error: "Failed to create game. Please try again." });
        return null;
      }

      const newGame = toGame(data);
      set((state) => ({
        games: [newGame, ...state.games],
        currentGame: newGame,
        currentScene: null,
      }));
      return newGame;
    } catch (error) {
      console.error("💥 Unexpected error creating game:", error);
      set({ error: NETWORK_ERROR });
      return null;
    }
  },

  updateGame: async (gameId, updates) => {
    try {
      set({ error: null });
      const { scenes, ...gameUpdates } = updates;

      // Reordering: persist each scene's new position
      if (scenes) {
        const results = await Promise.all(
          scenes.map((scene, index) =>
            supabase
              .from("scenes")
              .update({ position: index })
              .eq("id", scene.id),
          ),
        );

        if (results.some((result) => result.error)) {
          console.error("Error updating scene positions");
          set({ error: "Failed to update scene order. Please try again." });
          return false;
        }

        set((state) => {
          if (!state.currentGame) return state;
          const updatedGame = {
            ...state.currentGame,
            scenes: [...scenes].sort((a, b) => a.position - b.position),
          };
          return {
            currentGame: updatedGame,
            games: state.games.map((g) => (g.id === gameId ? updatedGame : g)),
          };
        });
      }

      if (Object.keys(gameUpdates).length > 0) {
        const { error } = await supabase
          .from("games")
          .update(gameUpdates)
          .eq("id", gameId);

        if (error) {
          console.error("Error updating game:", error);
          set({ error: "Failed to update game. Please try again." });
          return false;
        }

        set((state) => ({
          games: state.games.map((game) =>
            game.id === gameId ? { ...game, ...gameUpdates } : game,
          ),
          currentGame:
            state.currentGame?.id === gameId
              ? { ...state.currentGame, ...gameUpdates }
              : state.currentGame,
        }));
      }

      return true;
    } catch (error) {
      console.error("Error updating game:", error);
      set({ error: NETWORK_ERROR });
      return false;
    }
  },

  deleteGame: async (gameId) => {
    try {
      set({ error: null });

      const { error } = await supabase.from("games").delete().eq("id", gameId);

      if (error) {
        console.error("Error deleting game:", error);
        set({ error: "Failed to delete game. Please try again." });
        return false;
      }

      set((state) => {
        const isCurrent = state.currentGame?.id === gameId;
        return {
          games: state.games.filter((game) => game.id !== gameId),
          currentGame: isCurrent ? null : state.currentGame,
          currentScene: isCurrent ? null : state.currentScene,
        };
      });
      return true;
    } catch (error) {
      console.error("Error deleting game:", error);
      set({ error: NETWORK_ERROR });
      return false;
    }
  },

  loadGame: async (gameId) => {
    try {
      set({ isLoading: true, error: null });

      const { data, error } = await supabase
        .from("games")
        .select(GAME_WITH_CONTENT)
        .eq("id", gameId)
        .single();

      if (error) {
        console.error("❌ Error loading game:", error);
        set({
          isLoading: false,
          // PGRST116: no row matched
          error:
            error.code === "PGRST116"
              ? "Game not found."
              : "Failed to load game. Please try again.",
        });
        return null;
      }

      const game = toGame(data);
      // currentScene is left to the Editor to manage
      set({ currentGame: game, isLoading: false, error: null });
      return game;
    } catch (error) {
      console.error("💥 Unexpected error loading game:", error);
      set({ isLoading: false, error: NETWORK_ERROR });
      return null;
    }
  },

  publishGame: (gameId) => get().updateGame(gameId, { published: true }),

  createScene: async (gameId, name, backgroundImage) => {
    try {
      set({ error: null });

      // The new scene goes after the existing ones
      const { data: scenes, error: scenesError } = await supabase
        .from("scenes")
        .select("id")
        .eq("game_id", gameId);

      if (scenesError) {
        console.error("❌ Error fetching scenes:", scenesError);
        set({ error: "Failed to fetch scenes. Please try again." });
        return null;
      }

      const { data, error } = await supabase
        .from("scenes")
        .insert({
          game_id: gameId,
          name,
          background_image: backgroundImage,
          position: scenes?.length ?? 0,
          width: 800,
          height: 600,
        })
        .select()
        .single();

      if (error) {
        console.error("❌ Error creating scene:", error);
        set({ error: "Failed to create scene. Please try again." });
        return null;
      }

      const newScene = toScene(data);
      const addTo = (game: Game) =>
        game.id === gameId
          ? { ...game, scenes: [...game.scenes, newScene] }
          : game;

      set((state) => ({
        games: state.games.map(addTo),
        currentGame: state.currentGame ? addTo(state.currentGame) : null,
        currentScene: newScene,
      }));
      return newScene;
    } catch (error) {
      console.error("💥 Unexpected error creating scene:", error);
      set({ error: NETWORK_ERROR });
      return null;
    }
  },

  updateScene: async (sceneId, updates) => {
    try {
      set({ error: null });

      const { backgroundImage, ...rest } = updates;
      const dbUpdates =
        backgroundImage === undefined
          ? rest
          : { ...rest, background_image: backgroundImage };

      const { error } = await supabase
        .from("scenes")
        .update(dbUpdates)
        .eq("id", sceneId);

      if (error) {
        console.error("Error updating scene:", error);
        set({ error: "Failed to update scene. Please try again." });
        return false;
      }

      set((state) =>
        mapAllScenes(state, (scene) =>
          scene.id === sceneId ? { ...scene, ...updates } : scene,
        ),
      );
      return true;
    } catch (error) {
      console.error("Error updating scene:", error);
      set({ error: NETWORK_ERROR });
      return false;
    }
  },

  deleteScene: async (sceneId) => {
    try {
      set({ error: null });

      const { error } = await supabase
        .from("scenes")
        .delete()
        .eq("id", sceneId);

      if (error) {
        console.error("Error deleting scene:", error);
        set({ error: "Failed to delete scene. Please try again." });
        return false;
      }

      const without = (game: Game) => ({
        ...game,
        scenes: game.scenes.filter((scene) => scene.id !== sceneId),
      });

      set((state) => ({
        games: state.games.map(without),
        currentGame: state.currentGame ? without(state.currentGame) : null,
        currentScene:
          state.currentScene?.id === sceneId ? null : state.currentScene,
      }));
      return true;
    } catch (error) {
      console.error("Error deleting scene:", error);
      set({ error: NETWORK_ERROR });
      return false;
    }
  },

  setCurrentScene: (scene) => set({ currentScene: scene }),

  addInteractiveObject: async (sceneId, object) => {
    try {
      set({ error: null });

      const { data, error } = await supabase
        .from("interactive_objects")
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
        console.error("❌ Error adding interactive object:", error);
        set({ error: "Failed to add object. Please try again." });
        return false;
      }

      const newObject = toObject(data);
      const append = mapObjects((objects) => [...objects, newObject]);
      set((state) =>
        mapAllScenes(state, (scene) =>
          scene.id === sceneId ? append(scene) : scene,
        ),
      );
      return true;
    } catch (error) {
      console.error("💥 Unexpected error adding interactive object:", error);
      set({ error: NETWORK_ERROR });
      return false;
    }
  },

  updateInteractiveObject: async (objectId, updates) => {
    try {
      set({ error: null });

      const { error } = await supabase
        .from("interactive_objects")
        .update(updates)
        .eq("id", objectId);

      if (error) {
        console.error("Error updating interactive object:", error);
        set({ error: "Failed to update object. Please try again." });
        return false;
      }

      set((state) =>
        mapAllScenes(
          state,
          mapObjects((objects) =>
            objects.map((obj) =>
              obj.id === objectId ? { ...obj, ...updates } : obj,
            ),
          ),
        ),
      );
      return true;
    } catch (error) {
      console.error("Error updating interactive object:", error);
      set({ error: NETWORK_ERROR });
      return false;
    }
  },

  deleteInteractiveObject: async (objectId) => {
    try {
      set({ error: null });

      const { error } = await supabase
        .from("interactive_objects")
        .delete()
        .eq("id", objectId);

      if (error) {
        console.error("Error deleting interactive object:", error);
        set({ error: "Failed to delete object. Please try again." });
        return false;
      }

      set((state) =>
        mapAllScenes(
          state,
          mapObjects((objects) => objects.filter((obj) => obj.id !== objectId)),
        ),
      );
      return true;
    } catch (error) {
      console.error("💥 Unexpected error deleting interactive object:", error);
      set({ error: NETWORK_ERROR });
      return false;
    }
  },

  loadGames: async (creatorId, options) => {
    try {
      set({ isLoading: true, error: null });

      let query = supabase.from("games").select(GAME_WITH_CONTENT);
      if (creatorId) {
        query = query.eq("creator_id", creatorId);
      } else if (!options?.all) {
        query = query.eq("published", true);
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) {
        console.error("❌ Error loading games:", error);
        set({ isLoading: false, error: "Failed to load games. Please try again." });
        return;
      }

      set({ games: data.map(toGame), isLoading: false, error: null });
    } catch (error) {
      console.error("💥 Unexpected error loading games:", error);
      set({ isLoading: false, error: NETWORK_ERROR });
    }
  },

  loadPublishedGames: () => get().loadGames(),
}));
