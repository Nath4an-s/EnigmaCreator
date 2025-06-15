import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';

interface Profile {
  id: string;
  username: string;
  role: 'creator' | 'player';
  created_at: string;
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string, role: 'creator' | 'player') => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ success: boolean; error?: string }>;
  initialize: () => Promise<void>;
  clearError: () => void;
  refreshSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      clearError: () => set({ error: null }),

      refreshSession: async () => {
        try {
          console.log('🔄 Refreshing session...');
          
          // Force refresh the session from Supabase
          const { data: { session }, error: sessionError } = await supabase.auth.refreshSession();
          
          if (sessionError) {
            console.error('Session refresh error:', sessionError);
            
            // Try to get the current session as fallback
            const { data: { session: currentSession }, error: currentError } = await supabase.auth.getSession();
            
            if (currentError || !currentSession) {
              console.log('No valid session found, user needs to log in again');
              set({ 
                user: null, 
                profile: null, 
                isAuthenticated: false, 
                error: 'Session expired. Please log in again.',
                isLoading: false
              });
              return;
            }
            
            // Use current session if refresh failed but session exists
            if (currentSession?.user) {
              await get().loadUserProfile(currentSession.user);
            }
            return;
          }

          if (session?.user) {
            console.log('✅ Session refreshed successfully');
            await get().loadUserProfile(session.user);
          } else {
            console.log('No session found after refresh');
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: null,
              isLoading: false
            });
          }
        } catch (error) {
          console.error('Refresh session error:', error);
          set({ 
            error: 'Connection error. Please check your internet connection.',
            isLoading: false
          });
        }
      },

      loadUserProfile: async (user: User) => {
        try {
          console.log('👤 Loading user profile for:', user.id);
          
          // Try multiple times to load profile with exponential backoff
          let retries = 3;
          let profile = null;
          
          while (retries > 0 && !profile) {
            const { data, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', user.id)
              .single();

            if (profileError) {
              console.error('Profile fetch error:', profileError);
              retries--;
              if (retries > 0) {
                console.log(`Retrying profile fetch... ${retries} attempts left`);
                await new Promise(resolve => setTimeout(resolve, 1000 * (4 - retries)));
              }
            } else {
              profile = data;
              console.log('✅ Profile loaded successfully');
            }
          }

          if (!profile) {
            console.error('Failed to load profile after retries');
            set({ 
              isLoading: false, 
              error: 'Failed to load profile. Please try refreshing the page.' 
            });
            return;
          }

          set({
            user,
            profile,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error) {
          console.error('Error loading user profile:', error);
          set({ 
            isLoading: false, 
            error: 'Failed to load user data' 
          });
        }
      },

      initialize: async () => {
        try {
          set({ isLoading: true, error: null });
          console.log('🚀 Initializing auth...');
          
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError) {
            console.error('Session error:', sessionError);
            set({ 
              isLoading: false, 
              error: 'Failed to initialize session' 
            });
            return;
          }
          
          if (session?.user) {
            console.log('📱 Found existing session');
            await get().loadUserProfile(session.user);
          } else {
            console.log('❌ No existing session found');
            set({ 
              isLoading: false,
              error: null,
            });
          }

          // Listen for auth changes with better error handling
          supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('🔔 Auth state change:', event);
            
            if (event === 'SIGNED_IN' && session?.user) {
              console.log('✅ User signed in');
              await get().loadUserProfile(session.user);
            } else if (event === 'SIGNED_OUT') {
              console.log('👋 User signed out');
              set({
                user: null,
                profile: null,
                isAuthenticated: false,
                error: null,
                isLoading: false,
              });
            } else if (event === 'TOKEN_REFRESHED' && session?.user) {
              console.log('🔄 Token refreshed');
              // Update user data if needed
              if (!get().user || get().user?.id !== session.user.id) {
                await get().loadUserProfile(session.user);
              }
            }
          });
        } catch (error) {
          console.error('Auth initialization error:', error);
          set({ 
            isLoading: false, 
            error: 'Failed to initialize authentication' 
          });
        }
      },

      login: async (email: string, password: string) => {
        try {
          set({ error: null, isLoading: true });
          console.log('🔐 Attempting login...');
          
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            console.error('Login error:', error);
            set({ error: error.message, isLoading: false });
            return { success: false, error: error.message };
          }

          if (data.user) {
            console.log('✅ Login successful');
            await get().loadUserProfile(data.user);
          }

          return { success: true };
        } catch (error) {
          console.error('Login exception:', error);
          const errorMessage = 'An unexpected error occurred';
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      register: async (username: string, email: string, password: string, role: 'creator' | 'player') => {
        try {
          set({ error: null, isLoading: true });
          console.log('📝 Attempting registration...');
          
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                username,
                role,
              },
            },
          });

          if (error) {
            console.error('Registration error:', error);
            set({ error: error.message, isLoading: false });
            return { success: false, error: error.message };
          }

          if (data.user) {
            console.log('✅ Registration successful');
            // Wait a bit for the trigger to create the profile
            await new Promise(resolve => setTimeout(resolve, 1500));
            await get().loadUserProfile(data.user);
          }

          return { success: true };
        } catch (error) {
          console.error('Registration exception:', error);
          const errorMessage = 'An unexpected error occurred during registration';
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      logout: async () => {
        try {
          console.log('👋 Logging out...');
          await supabase.auth.signOut();
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            error: null,
            isLoading: false,
          });
        } catch (error) {
          console.error('Logout error:', error);
          // Force logout even if there's an error
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            error: null,
            isLoading: false,
          });
        }
      },

      resetPassword: async (email: string) => {
        try {
          set({ error: null });
          
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
          });

          if (error) {
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          return { success: true };
        } catch (error) {
          const errorMessage = 'An unexpected error occurred';
          set({ error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      updateProfile: async (updates: Partial<Profile>) => {
        try {
          set({ error: null });
          
          const currentProfile = get().profile;
          if (!currentProfile) {
            return { success: false, error: 'No profile found' };
          }

          const { error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', currentProfile.id);

          if (error) {
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          set({
            profile: { ...currentProfile, ...updates },
          });

          return { success: true };
        } catch (error) {
          const errorMessage = 'An unexpected error occurred';
          set({ error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },
    }),
    {
      name: 'enigma-auth',
      partialize: (state) => ({
        // Don't persist sensitive data, only basic state
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Initialize auth on app start
useAuthStore.getState().initialize();