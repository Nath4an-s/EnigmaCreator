import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          role: 'creator' | 'player';
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          role?: 'creator' | 'player';
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          role?: 'creator' | 'player';
          created_at?: string;
        };
      };
      games: {
        Row: {
          id: string;
          title: string;
          description: string;
          creator_id: string;
          published: boolean;
          thumbnail: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string;
          creator_id: string;
          published?: boolean;
          thumbnail?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          creator_id?: string;
          published?: boolean;
          thumbnail?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      scenes: {
        Row: {
          id: string;
          game_id: string;
          name: string;
          background_image: string;
          position: number;
          width: number;
          height: number;
        };
        Insert: {
          id?: string;
          game_id: string;
          name: string;
          background_image?: string;
          position?: number;
          width?: number;
          height?: number;
        };
        Update: {
          id?: string;
          game_id?: string;
          name?: string;
          background_image?: string;
          position?: number;
          width?: number;
          height?: number;
        };
      };
      interactive_objects: {
        Row: {
          id: string;
          scene_id: string;
          type: string;
          x: number;
          y: number;
          width: number;
          height: number;
          shape: 'rectangle' | 'circle';
          properties: any;
          conditions: any;
        };
        Insert: {
          id?: string;
          scene_id: string;
          type?: string;
          x: number;
          y: number;
          width: number;
          height: number;
          shape?: 'rectangle' | 'circle';
          properties?: any;
          conditions?: any;
        };
        Update: {
          id?: string;
          scene_id?: string;
          type?: string;
          x?: number;
          y?: number;
          width?: number;
          height?: number;
          shape?: 'rectangle' | 'circle';
          properties?: any;
          conditions?: any;
        };
      };
      user_progress: {
        Row: {
          id: string;
          user_id: string;
          game_id: string;
          current_scene_id: string | null;
          inventory: any;
          game_state: any;
          last_played: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          game_id: string;
          current_scene_id?: string | null;
          inventory?: any;
          game_state?: any;
          last_played?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          game_id?: string;
          current_scene_id?: string | null;
          inventory?: any;
          game_state?: any;
          last_played?: string;
        };
      };
    };
  };
}