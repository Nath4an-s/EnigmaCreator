import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase, withRetry } from '../lib/supabase';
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
          
          const { data: { session }, error } = await withRetry(
            () => supabase.auth.getSession(),
            2,
            500
          );
          
          if (error) {
            console.error('❌ Session check error:', error);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.',
              sessionChecked: true,
              isLoading: false
            });
            return false;
          }

          if (!session?.user) {
            console.log('❌ No valid session found');
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false,
              sessionChecked: true,
              isLoading: false,
              error: null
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
            const { data: refreshData, error: refreshError } = await withRetry(
              () => supabase.auth.refreshSession(),
              2,
              500
            );
            
            if (refreshError) {
              console.error('❌ Session refresh failed:', refreshError);
              set({ 
                user: null, 
                profile: null, 
                isAuthenticated: false, 
                error: 'Session expired. Please log in again.',
                sessionChecked: true,
                isLoading: false
              });
              return false;
            }
            
            if (refreshData.session) {
              console.log('✅ Session refreshed successfully');
            }
          }

          // Verify profile still exists and is accessible with retry logic
          const { data: profile, error: profileError } = await withRetry(
            () => supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single(),
            3,
            1000
          );

          if (profileError) {
            console.error('❌ Profile fetch error during session check:', profileError);
            
            // Handle specific error cases
            if (profileError.message?.includes('NetworkError') || 
                profileError.message?.includes('Failed to fetch')) {
              set({ 
                user: null, 
                profile: null, 
                isAuthenticated: false, 
                error: 'Network connection error. Please check your internet connection and try again.',
                sessionChecked: true,
                isLoading: false
              });
            } else {
              set({ 
                user: null, 
                profile: null, 
                isAuthenticated: false, 
                error: 'Failed to load profile. Please log in again.',
                sessionChecked: true,
                isLoading: false
              });
            }
            return false;
          }

          console.log('✅ Session is valid');
          set({
            user: session.user,
            profile,
            isAuthenticated: true,
            error: null,
            sessionChecked: true,
            isLoading: false
          });
          
          return true;
        } catch (error: any) {
          console.error('❌ Session check failed:', error);
          
          let errorMessage = 'Connection error. Please check your internet connection.';
          if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
            errorMessage = 'Network connection error. Please check your internet connection and try refreshing the page.';
          }
          
          set({ 
            user: null, 
            profile: null, 
            isAuthenticated: false, 
            error: errorMessage,
            sessionChecked: true,
            isLoading: false
          });
          return false;
        }
      },

      refreshSession: async () => {
        try {
          console.log('🔄 Manually refreshing session...');
          
          const { data: { session }, error } = await withRetry(
            () => supabase.auth.refreshSession(),
            3,
            1000
          );
          
          if (error) {
            console.error('❌ Manual session refresh error:', error);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.',
              isLoading: false
            });
            return;
          }

          if (session?.user) {
            // Refresh profile data with retry logic
            const { data: profile, error: profileError } = await withRetry(
              () => supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single(),
              3,
              1000
            );

            if (profileError) {
              console.error('❌ Profile fetch error during refresh:', profileError);
              set({ 
                error: 'Failed to load profile data',
                isLoading: false
              });
              return;
            }

            console.log('✅ Session refreshed manually');
            set({
              user: session.user,
              profile,
              isAuthenticated: true,
              error: null,
              isLoading: false
            });
          }
        } catch (error: any) {
          console.error('❌ Manual refresh session error:', error);
          
          let errorMessage = 'Connection error. Please check your internet connection.';
          if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
            errorMessage = 'Network connection error. Please check your internet connection and try again.';
          }
          
          set({ 
            user: null, 
            profile: null, 
            isAuthenticated: false, 
            error: errorMessage,
            isLoading: false
          });
        }
      },

      initialize: async () => {
        try {
          console.log('🚀 Initializing authentication...');
          set({ isLoading: true, error: null });
          
          // First, check if we have a valid session with retry logic
          const { data: { session }, error: sessionError } = await withRetry(
            () => supabase.auth.getSession(),
            3,
            1000
          );
          
          if (sessionError) {
            console.error('❌ Session initialization error:', sessionError);
            set({ 
              isLoading: false, 
              error: null, // Don't show error for initial load
              sessionChecked: true,
              user: null,
              profile: null,
              isAuthenticated: false
            });
            return;
          }
          
          if (session?.user) {
            console.log('✅ Found existing session, validating...');
            
            // Check token expiry
            const expiresAt = session.expires_at;
            const now = Math.floor(Date.now() / 1000);
            const timeUntilExpiry = expiresAt ? expiresAt - now : 0;
            
            if (timeUntilExpiry <= 0) {
              console.log('❌ Session already expired');
              set({ 
                isLoading: false,
                error: null,
                sessionChecked: true,
                user: null,
                profile: null,
                isAuthenticated: false
              });
              return;
            }

            // Fetch profile with enhanced retry logic
            let retries = 3;
            let profile = null;
            
            while (retries > 0 && !profile) {
              try {
                const { data, error: profileError } = await supabase
                  .from('profiles')
                  .select('*')
                  .eq('id', session.user.id)
                  .single();

                if (profileError) {
                  console.error('❌ Profile fetch error:', profileError);
                  retries--;
                  if (retries > 0) {
                    console.log(`🔄 Retrying profile fetch... (${retries} attempts left)`);
                    await new Promise(resolve => setTimeout(resolve, 2000));
                  }
                } else {
                  profile = data;
                }
              } catch (error: any) {
                console.error('❌ Profile fetch exception:', error);
                retries--;
                if (retries > 0) {
                  console.log(`🔄 Retrying profile fetch after exception... (${retries} attempts left)`);
                  await new Promise(resolve => setTimeout(resolve, 2000));
                }
              }
            }

            if (!profile) {
              console.error('❌ Failed to load profile after retries');
              set({ 
                isLoading: false, 
                error: 'Network connection error. Please check your internet connection and try refreshing the page.',
                sessionChecked: true,
                user: null,
                isAuthenticated: false
              });
              return;
            }

            console.log('✅ Authentication initialized successfully');
            set({
              user: session.user,
              profile,
              isAuthenticated: true,
              isLoading: false,
              error: null,
              sessionChecked: true
            });
          } else {
            console.log('ℹ️ No session found, user not authenticated');
            set({ 
              isLoading: false,
              error: null,
              sessionChecked: true,
              user: null,
              profile: null,
              isAuthenticated: false
            });
          }

          // Set up auth state change listener
          const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('🔄 Auth state change:', event);
            
            if (event === 'SIGNED_IN' && session?.user) {
              try {
                const { data: profile, error: profileError } = await withRetry(
                  () => supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', session.user.id)
                    .single(),
                  3,
                  1000
                );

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
                  sessionChecked: true,
                  isLoading: false
                });
              } catch (error) {
                console.error('❌ Error handling sign in:', error);
                set({ error: 'Failed to complete sign in' });
              }
            } else if (event === 'SIGNED_OUT') {
              console.log('👋 User signed out');
              set({
                user: null,
                profile: null,
                isAuthenticated: false,
                error: null,
                sessionChecked: true,
                isLoading: false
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
          const handleVisibilityChange = async () => {
            if (!document.hidden) {
              console.log('👁️ Tab became visible, checking session...');
              const currentState = get();
              
              // Always check session when tab becomes visible
              const isValid = await get().checkSession();
              
              if (!isValid && currentState.isAuthenticated) {
                // Session became invalid, force re-authentication
                console.log('🔄 Session invalid after tab switch, clearing state');
                set({
                  user: null,
                  profile: null,
                  isAuthenticated: false,
                  error: 'Session expired. Please log in again.',
                  sessionChecked: true,
                  isLoading: false
                });
              }
            }
          };
          
          document.addEventListener('visibilitychange', handleVisibilityChange);

          // Set up periodic session check (every 2 minutes)
          const intervalId = setInterval(async () => {
            const currentState = get();
            if (currentState.isAuthenticated) {
              console.log('⏰ Periodic session check...');
              const isValid = await get().checkSession();
              
              if (!isValid) {
                console.log('🔄 Periodic check failed, clearing session');
                set({
                  user: null,
                  profile: null,
                  isAuthenticated: false,
                  error: 'Session expired. Please log in again.',
                  sessionChecked: true,
                  isLoading: false
                });
              }
            }
          }, 2 * 60 * 1000); // 2 minutes

          // Cleanup function (though it won't be called in this context)
          return () => {
            subscription?.unsubscribe();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            clearInterval(intervalId);
          };

        } catch (error: any) {
          console.error('❌ Auth initialization error:', error);
          
          let errorMessage = 'Failed to initialize authentication';
          if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
            errorMessage = 'Network connection error. Please check your internet connection and try refreshing the page.';
          }
          
          set({ 
            isLoading: false, 
            error: errorMessage,
            sessionChecked: true,
            user: null,
            profile: null,
            isAuthenticated: false
          });
        }
      },

      login: async (email: string, password: string) => {
        try {
          set({ error: null, isLoading: true });
          
          const { data, error } = await withRetry(
            () => supabase.auth.signInWithPassword({
              email,
              password,
            }),
            3,
            1000
          );

          if (error) {
            set({ error: error.message, isLoading: false });
            return { success: false, error: error.message };
          }

          if (data.user) {
            const { data: profile, error: profileError } = await withRetry(
              () => supabase
                .from('profiles')
                .select('*')
                .eq('id', data.user.id)
                .single(),
              3,
              1000
            );

            if (profileError) {
              console.error('❌ Profile fetch error:', profileError);
              set({ error: 'Failed to load profile data', isLoading: false });
              return { success: false, error: 'Failed to load profile data' };
            }

            set({
              user: data.user,
              profile,
              isAuthenticated: true,
              error: null,
              sessionChecked: true,
              isLoading: false
            });
          }

          return { success: true };
        } catch (error: any) {
          let errorMessage = 'An unexpected error occurred';
          if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
            errorMessage = 'Network connection error. Please check your internet connection and try again.';
          }
          
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      register: async (username: string, email: string, password: string, role: 'creator' | 'player') => {
        try {
          set({ error: null, isLoading: true });
          
          const { data, error } = await withRetry(
            () => supabase.auth.signUp({
              email,
              password,
              options: {
                data: {
                  username,
                  role,
                },
              },
            }),
            3,
            1000
          );

          if (error) {
            set({ error: error.message, isLoading: false });
            return { success: false, error: error.message };
          }

          if (data.user) {
            // Wait a bit for the trigger to create the profile
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Try to fetch the profile with retry logic
            const { data: profile, error: profileError } = await withRetry(
              () => supabase
                .from('profiles')
                .select('*')
                .eq('id', data.user.id)
                .single(),
              3,
              1000
            );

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
                sessionChecked: true,
                isLoading: false
              });
            } else {
              set({
                user: data.user,
                profile,
                isAuthenticated: true,
                error: null,
                sessionChecked: true,
                isLoading: false
              });
            }
          }

          return { success: true };
        } catch (error: any) {
          let errorMessage = 'An unexpected error occurred during registration';
          if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
            errorMessage = 'Network connection error. Please check your internet connection and try again.';
          }
          
          set({ error: errorMessage, isLoading: false });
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
            sessionChecked: true,
            isLoading: false
          });
        } catch (error) {
          console.error('❌ Logout error:', error);
          // Force logout even if there's an error
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            error: null,
            sessionChecked: true,
            isLoading: false
          });
        }
      },

      resetPassword: async (email: string) => {
        try {
          set({ error: null });
          
          const { error } = await withRetry(
            () => supabase.auth.resetPasswordForEmail(email, {
              redirectTo: `${window.location.origin}/reset-password`,
            }),
            3,
            1000
          );

          if (error) {
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          return { success: true };
        } catch (error: any) {
          let errorMessage = 'An unexpected error occurred';
          if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
            errorMessage = 'Network connection error. Please check your internet connection and try again.';
          }
          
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

          const { error } = await withRetry(
            () => supabase
              .from('profiles')
              .update(updates)
              .eq('id', currentProfile.id),
            3,
            1000
          );

          if (error) {
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          set({
            profile: { ...currentProfile, ...updates },
          });

          return { success: true };
        } catch (error: any) {
          let errorMessage = 'An unexpected error occurred';
          if (error.message?.includes('NetworkError') || error.message?.includes('Failed to fetch')) {
            errorMessage = 'Network connection error. Please check your internet connection and try again.';
          }
          
          set({ error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },
    }),
    {
      name: 'enigma-auth',
      partialize: (state) => ({
        // Don't persist sensitive data, only basic state
        sessionChecked: state.sessionChecked,
      }),
    }
  )
);

// Initialize auth immediately when the store is created
useAuthStore.getState().initialize();