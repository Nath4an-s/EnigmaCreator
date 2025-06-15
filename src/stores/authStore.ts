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
          const { data: { session }, error } = await supabase.auth.getSession();
          
          if (error) {
            console.error('Session refresh error:', error);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.' 
            });
            return;
          }

          if (session?.user) {
            // Refresh profile data
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();

            if (profileError) {
              console.error('Profile fetch error:', profileError);
              set({ error: 'Failed to load profile data' });
              return;
            }

            set({
              user: session.user,
              profile,
              isAuthenticated: true,
              error: null,
            });
          }
        } catch (error) {
          console.error('Refresh session error:', error);
          set({ 
            user: null, 
            profile: null, 
            isAuthenticated: false, 
            error: 'Connection error. Please check your internet connection.' 
          });
        }
      },

      initialize: async () => {
        try {
          set({ isLoading: true, error: null });
          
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
            // Fetch profile with retry logic
            let retries = 3;
            let profile = null;
            
            while (retries > 0 && !profile) {
              const { data, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();

              if (profileError) {
                console.error('Profile fetch error:', profileError);
                retries--;
                if (retries > 0) {
                  await new Promise(resolve => setTimeout(resolve, 1000));
                }
              } else {
                profile = data;
              }
            }

            if (!profile) {
              set({ 
                isLoading: false, 
                error: 'Failed to load profile. Please try refreshing the page.' 
              });
              return;
            }

            set({
              user: session.user,
              profile,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
          } else {
            set({ 
              isLoading: false,
              error: null,
            });
          }

          // Listen for auth changes with better error handling
          supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('Auth state change:', event);
            
            if (event === 'SIGNED_IN' && session?.user) {
              try {
                const { data: profile, error: profileError } = await supabase
                  .from('profiles')
                  .select('*')
                  .eq('id', session.user.id)
                  .single();

                if (profileError) {
                  console.error('Profile fetch error on sign in:', profileError);
                  set({ error: 'Failed to load profile data' });
                  return;
                }

                set({
                  user: session.user,
                  profile,
                  isAuthenticated: true,
                  error: null,
                });
              } catch (error) {
                console.error('Error handling sign in:', error);
                set({ error: 'Failed to complete sign in' });
              }
            } else if (event === 'SIGNED_OUT') {
              set({
                user: null,
                profile: null,
                isAuthenticated: false,
                error: null,
              });
            } else if (event === 'TOKEN_REFRESHED') {
              // Session was refreshed, update if needed
              if (session?.user && !get().user) {
                get().refreshSession();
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
          set({ error: null });
          
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          if (data.user) {
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', data.user.id)
              .single();

            if (profileError) {
              console.error('Profile fetch error:', profileError);
              set({ error: 'Failed to load profile data' });
              return { success: false, error: 'Failed to load profile data' };
            }

            set({
              user: data.user,
              profile,
              isAuthenticated: true,
              error: null,
            });
          }

          return { success: true };
        } catch (error) {
          const errorMessage = 'An unexpected error occurred';
          set({ error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      register: async (username: string, email: string, password: string, role: 'creator' | 'player') => {
        try {
          set({ error: null });
          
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
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          if (data.user) {
            // Wait a bit for the trigger to create the profile
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Try to fetch the profile
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', data.user.id)
              .single();

            if (profileError) {
              console.error('Profile fetch error after registration:', profileError);
              // Profile might not be created yet, create a temporary one
              const tempProfile: Profile = {
                id: data.user.id,
                username,
                role,
                created_at: new Date().toISOString(),
              };
              
              set({
                user: data.user,
                profile: tempProfile,
                isAuthenticated: true,
                error: null,
              });
            } else {
              set({
                user: data.user,
                profile,
                isAuthenticated: true,
                error: null,
              });
            }
          }

          return { success: true };
        } catch (error) {
          const errorMessage = 'An unexpected error occurred during registration';
          set({ error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      logout: async () => {
        try {
          await supabase.auth.signOut();
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            error: null,
          });
        } catch (error) {
          console.error('Logout error:', error);
          // Force logout even if there's an error
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            error: null,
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