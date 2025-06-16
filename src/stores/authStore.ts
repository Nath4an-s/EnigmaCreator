import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';

interface Profile {
  id: string;
  username: string;
  role: 'creator' | 'player' | 'admin';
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
  isPublicRoute: (path: string) => boolean;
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
        console.log('🔄 Refreshing session...');
        try {
          const { data: { session }, error } = await supabase.auth.getSession();
          
          if (error) {
            console.error('❌ Session refresh error:', error);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.' 
            });
            return;
          }

          // Skip update if session matches current state
          const currentUser = get().user;
          if (session?.user && currentUser?.id === session.user.id) {
            console.log('⏭️ Session already current, skipping refresh');
            return;
          }

          if (session?.user) {
            console.log('👤 Refreshing session for user:', session.user.email);
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();

            if (profileError) {
              console.error('❌ Profile fetch error:', profileError);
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
          console.error('❌ Refresh session catch error:', error);
          set({ 
            user: null, 
            profile: null, 
            isAuthenticated: false, 
            error: 'Connection error. Please check your internet connection.' 
          });
        }
      },

      initialize: async () => {
        console.log('🚀 Initializing auth store...');
        try {
          set({ isLoading: true, error: null });
          
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          console.log('📋 Initial session data:', session);
          
          if (sessionError) {
            console.error('❌ Session initialization error:', sessionError);
            set({ 
              isLoading: false,
              isAuthenticated: false, // Assurez-vous que c'est false en cas d'erreur
              error: null // On ne met pas d'erreur pour permettre l'accès public
            });
            return;
          }
          
          if (!session) {
            console.log('⚠️ No session found, setting public access');
            set({
              isLoading: false,
              isAuthenticated: false,
              user: null,
              profile: null,
              error: null
            });
            return;
          }
          
          if (session?.user) {
            console.log('👤 User found during initialization:', session.user.email);
            let retries = 3;
            let profile = null;
            
            while (retries > 0 && !profile) {
              console.log(`🔄 Attempting to fetch profile (${retries} retries left)`);
              const { data, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();

              if (profileError) {
                console.error('❌ Profile fetch error:', profileError);
                retries--;
                if (retries > 0) {
                  console.log('⏳ Waiting before retry...');
                  await new Promise(resolve => setTimeout(resolve, 1000));
                }
              } else {
                profile = data;
                console.log('👥 Profile fetched successfully:', profile);
              }
            }

            if (!profile) {
              console.error('❌ Failed to fetch profile after all retries');
              set({ 
                isLoading: false, 
                error: 'Failed to load profile. Please try refreshing the page.' 
              });
              return;
            }

            console.log('✅ Initialization successful');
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
              isAuthenticated: false,
              user: null,
              profile: null,
              error: null
            });
          }

          // Auth state change listener
          supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('🔔 Auth state change event:', event);
            
            // Skip handling INITIAL_SESSION since we already handle it in initialize()
            if (event === 'INITIAL_SESSION') {
              console.log('⏭️ Skipping initial session handling');
              return;
            }

            if (event === 'SIGNED_IN' && session?.user) {
              // Check if user is already set to prevent duplicate loading
              const currentUser = get().user;
              if (currentUser?.id === session.user.id) {
                console.log('⏭️ User already signed in, skipping update');
                return;
              }

              console.log('🔑 Sign in detected for user:', session.user.email);
              try {
                const { data: profile, error: profileError } = await supabase
                  .from('profiles')
                  .select('*')
                  .eq('id', session.user.id)
                  .single();

                if (profileError) {
                  console.error('❌ Profile fetch error on sign in:', profileError);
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
                console.error('❌ Error handling sign in:', error);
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
          console.error('❌ Auth initialization error:', error);
          set({ 
            isLoading: false,
            isAuthenticated: false,
            user: null,
            profile: null,
            error: null // On ne met pas d'erreur pour permettre l'accès public
          });
        }
      },

      login: async (email: string, password: string) => {
        console.log('🔑 Attempting login for:', email);
        try {
          set({ error: null });
          
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            console.error('❌ Login error:', error);
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          console.log('✅ Login successful:', data);

          if (data.user) {
            console.log('👤 Fetching profile for user:', data.user.id);
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', data.user.id)
              .single();

            console.log('👥 Profile data:', profile);

            if (profileError) {
              console.error('❌ Profile fetch error:', profileError);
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
          console.error('❌ Unexpected login error:', error);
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

      isPublicRoute: (path: string) => {
        const publicRoutes = [
          '/',
          '/games',
          '/play',
          '/login',
          '/register',
          '/about',
          '/reset-password'
        ];
        return publicRoutes.some(route => path.startsWith(route));
      },
    }),
    {
      name: 'enigma-auth',
      partialize: (state) => {
        const persistedState = {
          isAuthenticated: state.isAuthenticated,
          // Ne stocker que si l'utilisateur est réellement authentifié
          user: state.isAuthenticated ? state.user : null,
          profile: state.isAuthenticated ? state.profile : null,
        };
        console.log('💾 Persisting auth state:', persistedState);
        return persistedState;
      },
    }
  )
);

console.log('📱 Auth store created');
useAuthStore.getState().initialize();