import { supabase } from '../lib/supabase';
import type { Game, Scene, InteractiveObject } from '../types';

interface LocalStorageGame {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  scenes: LocalStorageScene[];
  thumbnail?: string;
}

interface LocalStorageScene {
  id: string;
  gameId: string;
  name: string;
  backgroundImage: string;
  position: number;
  width: number;
  height: number;
  interactiveObjects: LocalStorageInteractiveObject[];
}

interface LocalStorageInteractiveObject {
  id: string;
  sceneId: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: 'rectangle' | 'circle';
  properties: any;
  conditions?: any;
}

export class DataMigration {
  /**
   * Migrate data from localStorage to Supabase
   */
  static async migrateFromLocalStorage(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Get data from localStorage
      const localGames = localStorage.getItem('enigma_games');
      const localUsers = localStorage.getItem('enigma_users');
      
      if (!localGames) {
        return { success: true }; // No data to migrate
      }

      const games: LocalStorageGame[] = JSON.parse(localGames);
      const userGames = games.filter(game => game.creatorId === userId);

      if (userGames.length === 0) {
        return { success: true }; // No user games to migrate
      }

      console.log(`Migrating ${userGames.length} games for user ${userId}`);

      // Migrate each game
      for (const game of userGames) {
        await this.migrateGame(game, userId);
      }

      // Optionally clear localStorage after successful migration
      // localStorage.removeItem('enigma_games');
      
      return { success: true };
    } catch (error) {
      console.error('Migration error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown migration error' 
      };
    }
  }

  /**
   * Migrate a single game with its scenes and objects
   */
  private static async migrateGame(localGame: LocalStorageGame, userId: string): Promise<void> {
    // Check if game already exists
    const { data: existingGame } = await supabase
      .from('games')
      .select('id')
      .eq('id', localGame.id)
      .single();

    if (existingGame) {
      console.log(`Game ${localGame.title} already exists, skipping...`);
      return;
    }

    // Insert game
    const { data: game, error: gameError } = await supabase
      .from('games')
      .insert({
        id: localGame.id,
        title: localGame.title,
        description: localGame.description,
        creator_id: userId,
        published: localGame.published,
        thumbnail: localGame.thumbnail,
        created_at: localGame.createdAt,
        updated_at: localGame.updatedAt,
      })
      .select()
      .single();

    if (gameError) {
      throw new Error(`Failed to migrate game ${localGame.title}: ${gameError.message}`);
    }

    console.log(`Migrated game: ${localGame.title}`);

    // Migrate scenes
    for (const scene of localGame.scenes) {
      await this.migrateScene(scene, game.id);
    }
  }

  /**
   * Migrate a single scene with its interactive objects
   */
  private static async migrateScene(localScene: LocalStorageScene, gameId: string): Promise<void> {
    // Insert scene
    const { data: scene, error: sceneError } = await supabase
      .from('scenes')
      .insert({
        id: localScene.id,
        game_id: gameId,
        name: localScene.name,
        background_image: localScene.backgroundImage,
        position: localScene.position,
        width: localScene.width,
        height: localScene.height,
      })
      .select()
      .single();

    if (sceneError) {
      throw new Error(`Failed to migrate scene ${localScene.name}: ${sceneError.message}`);
    }

    console.log(`Migrated scene: ${localScene.name}`);

    // Migrate interactive objects
    for (const obj of localScene.interactiveObjects) {
      await this.migrateInteractiveObject(obj, scene.id);
    }
  }

  /**
   * Migrate a single interactive object
   */
  private static async migrateInteractiveObject(
    localObj: LocalStorageInteractiveObject, 
    sceneId: string
  ): Promise<void> {
    const { error } = await supabase
      .from('interactive_objects')
      .insert({
        id: localObj.id,
        scene_id: sceneId,
        type: localObj.type,
        x: localObj.x,
        y: localObj.y,
        width: localObj.width,
        height: localObj.height,
        shape: localObj.shape,
        properties: localObj.properties,
        conditions: localObj.conditions || {},
      });

    if (error) {
      throw new Error(`Failed to migrate interactive object: ${error.message}`);
    }
  }

  /**
   * Export user data from Supabase to JSON
   */
  static async exportUserData(userId: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError) {
        throw new Error(`Failed to get profile: ${profileError.message}`);
      }

      // Get user games with scenes and objects
      const { data: games, error: gamesError } = await supabase
        .from('games')
        .select(`
          *,
          scenes (
            *,
            interactive_objects (*)
          )
        `)
        .eq('creator_id', userId);

      if (gamesError) {
        throw new Error(`Failed to get games: ${gamesError.message}`);
      }

      // Get user progress
      const { data: progress, error: progressError } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', userId);

      if (progressError) {
        throw new Error(`Failed to get progress: ${progressError.message}`);
      }

      const exportData = {
        profile,
        games,
        progress,
        exportedAt: new Date().toISOString(),
      };

      return { success: true, data: exportData };
    } catch (error) {
      console.error('Export error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown export error' 
      };
    }
  }

  /**
   * Validate data integrity after migration
   */
  static async validateMigration(userId: string): Promise<{ success: boolean; report: any }> {
    try {
      const localGames = localStorage.getItem('enigma_games');
      if (!localGames) {
        return { success: true, report: { message: 'No local data to validate' } };
      }

      const games: LocalStorageGame[] = JSON.parse(localGames);
      const userGames = games.filter(game => game.creatorId === userId);

      // Get migrated games from Supabase
      const { data: migratedGames, error } = await supabase
        .from('games')
        .select(`
          *,
          scenes (
            *,
            interactive_objects (*)
          )
        `)
        .eq('creator_id', userId);

      if (error) {
        throw new Error(`Failed to get migrated games: ${error.message}`);
      }

      const report = {
        localGamesCount: userGames.length,
        migratedGamesCount: migratedGames?.length || 0,
        localScenesCount: userGames.reduce((acc, game) => acc + game.scenes.length, 0),
        migratedScenesCount: migratedGames?.reduce((acc: number, game: any) => acc + game.scenes.length, 0) || 0,
        localObjectsCount: userGames.reduce((acc, game) => 
          acc + game.scenes.reduce((sceneAcc, scene) => sceneAcc + scene.interactiveObjects.length, 0), 0
        ),
        migratedObjectsCount: migratedGames?.reduce((acc: number, game: any) => 
          acc + game.scenes.reduce((sceneAcc: number, scene: any) => sceneAcc + scene.interactive_objects.length, 0), 0
        ) || 0,
      };

      const success = report.localGamesCount === report.migratedGamesCount &&
                     report.localScenesCount === report.migratedScenesCount &&
                     report.localObjectsCount === report.migratedObjectsCount;

      return { success, report };
    } catch (error) {
      console.error('Validation error:', error);
      return { 
        success: false, 
        report: { error: error instanceof Error ? error.message : 'Unknown validation error' } 
      };
    }
  }
}