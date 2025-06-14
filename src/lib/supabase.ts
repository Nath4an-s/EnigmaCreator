import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Enhanced client configuration with better error handling and retry logic
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce'
  },
  global: {
    headers: {
      'Content-Type': 'application/json',
    },
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Helper function to handle network errors with retry logic
export const withRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      
      // Don't retry on authentication errors or client errors
      if (error.status >= 400 && error.status < 500) {
        throw error;
      }
      
      // Don't retry on the last attempt
      if (attempt === maxRetries) {
        break;
      }
      
      console.log(`Attempt ${attempt} failed, retrying in ${delay}ms...`, error.message);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2; // Exponential backoff
    }
  }
  
  throw lastError;
};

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
    };
  };
}