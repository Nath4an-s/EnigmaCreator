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
  sessionChecked: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string, role: 'creator' | 'player') => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ success: boolean; error?: string }>;
  initialize: () => Promise<void>;
  clearError: () => void;
  refreshSession: () => Promise<void>;
  checkSession: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,
      sessionChecked: false,

      clearError: () => set({ error: null }),

      checkSession: async () => {
        try {
          console.log('🔍 Checking session validity...');
          
          const { data: { session }, error } = await supabase.auth.getSession();
          
          if (error) {
            console.error('❌ Session check error:', error);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.',
              sessionChecked: true
            });
            return false;
          }

          if (!session?.user) {
            console.log('❌ No valid session found');
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false,
              sessionChecked: true
            });
            return false;
          }

          // Check if token is close to expiring (within 5 minutes)
          const expiresAt = session.expires_at;
          const now = Math.floor(Date.now() / 1000);
          const timeUntilExpiry = expiresAt ? expiresAt - now : 0;
          
          console.log(`⏰ Session expires in ${timeUntilExpiry} seconds`);
          
          if (timeUntilExpiry < 300) { // Less than 5 minutes
            console.log('🔄 Session expiring soon, refreshing...');
            const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
            
            if (refreshError) {
              console.error('❌ Session refresh failed:', refreshError);
              set({ 
                user: null, 
                profile: null, 
                isAuthenticated: false, 
                error: 'Session expired. Please log in again.',
                sessionChecked: true
              });
              return false;
            }
            
            if (refreshData.session) {
              console.log('✅ Session refreshed successfully');
            }
          }

          // Verify profile still exists and is accessible
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profileError) {
            console.error('❌ Profile fetch error during session check:', profileError);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Failed to load profile. Please log in again.',
              sessionChecked: true
            });
            return false;
          }

          console.log('✅ Session is valid');
          set({
            user: session.user,
            profile,
            isAuthenticated: true,
            error: null,
            sessionChecked: true
          });
          
          return true;
        } catch (error) {
          console.error('❌ Session check failed:', error);
          set({ 
            user: null, 
            profile: null, 
            isAuthenticated: false, 
            error: 'Connection error. Please check your internet connection.',
            sessionChecked: true
          });
          return false;
        }
      },

      refreshSession: async () => {
        try {
          console.log('🔄 Manually refreshing session...');
          
          const { data: { session }, error } = await supabase.auth.refreshSession();
          
          if (error) {
            console.error('❌ Manual session refresh error:', error);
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
              console.error('❌ Profile fetch error during refresh:', profileError);
              set({ error: 'Failed to load profile data' });
              return;
            }

            console.log('✅ Session refreshed manually');
            set({
              user: session.user,
              profile,
              isAuthenticated: true,
              error: null,
            });
          }
        } catch (error) {
          console.error('❌ Manual refresh session error:', error);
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
            console.error('❌ Session initialization error:', sessionError);
            set({ 
              isLoading: false, 
              error: 'Failed to initialize session',
              sessionChecked: true
            });
            return;
          }
          
          if (session?.user) {
            // Check token expiry
            const expiresAt = session.expires_at;
            const now = Math.floor(Date.now() / 1000);
            const timeUntilExpiry = expiresAt ? expiresAt - now : 0;
            
            if (timeUntilExpiry <= 0) {
              console.log('❌ Session already expired');
              set({ 
                isLoading: false,
                error: 'Session expired. Please log in again.',
                sessionChecked: true
              });
              return;
            }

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
                console.error('❌ Profile fetch error:', profileError);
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
                error: 'Failed to load profile. Please try refreshing the page.',
                sessionChecked: true
              });
              return;
            }

            set({
              user: session.user,
              profile,
              isAuthenticated: true,
              isLoading: false,
              error: null,
              sessionChecked: true
            });
          } else {
            set({ 
              isLoading: false,
              error: null,
              sessionChecked: true
            });
          }

          // Listen for auth changes with better error handling
          supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('🔄 Auth state change:', event);
            
            if (event === 'SIGNED_IN' && session?.user) {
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
                  sessionChecked: true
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
                sessionChecked: true
              });
            } else if (event === 'TOKEN_REFRESHED') {
              console.log('✅ Token refreshed automatically');
              // Session was refreshed, update if needed
              if (session?.user && !get().user) {
                get().refreshSession();
              }
            }
          });

          // Set up visibility change listener to check session when tab becomes active
          document.addEventListener('visibilitychange', () => {
            if (!document.hidden && get().isAuthenticated) {
              console.log('👁️ Tab became visible, checking session...');
              get().checkSession();
            }
          });

          // Set up periodic session check (every 5 minutes)
          setInterval(() => {
            if (get().isAuthenticated) {
              console.log('⏰ Periodic session check...');
              get().checkSession();
            }
          }, 5 * 60 * 1000); // 5 minutes

        } catch (error) {
          console.error('❌ Auth initialization error:', error);
          set({ 
            isLoading: false, 
            error: 'Failed to initialize authentication',
            sessionChecked: true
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
              console.error('❌ Profile fetch error:', profileError);
              set({ error: 'Failed to load profile data' });
              return { success: false, error: 'Failed to load profile data' };
            }

            set({
              user: data.user,
              profile,
              isAuthenticated: true,
              error: null,
              sessionChecked: true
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
              console.error('❌ Profile fetch error after registration:', profileError);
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
                sessionChecked: true
              });
            } else {
              set({
                user: data.user,
                profile,
                isAuthenticated: true,
                error: null,
                sessionChecked: true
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
            sessionChecked: true
          });
        } catch (error) {
          console.error('❌ Logout error:', error);
          // Force logout even if there's an error
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            error: null,
            sessionChecked: true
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
        sessionChecked: state.sessionChecked,
      }),
    }
  )
);

// Initialize auth on app start
useAuthStore.getState().initialize();