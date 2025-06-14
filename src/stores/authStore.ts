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
  isCheckingSession: boolean; // Add flag to prevent multiple checks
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
      isCheckingSession: false,

      clearError: () => set({ error: null }),

      checkSession: async () => {
        const state = get();
        
        // Prevent multiple simultaneous checks
        if (state.isCheckingSession) {
          console.log('🔄 Session check already in progress, skipping...');
          return state.isAuthenticated;
        }

        try {
          console.log('🔍 Checking session validity...');
          set({ isCheckingSession: true });
          
          const { data: { session }, error } = await supabase.auth.getSession();
          
          if (error) {
            console.error('❌ Session check error:', error);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.',
              sessionChecked: true,
              isLoading: false,
              isCheckingSession: false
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
              error: null,
              isCheckingSession: false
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
                sessionChecked: true,
                isLoading: false,
                isCheckingSession: false
              });
              return false;
            }
            
            if (refreshData.session) {
              console.log('✅ Session refreshed successfully');
              // Update session reference
              session = refreshData.session;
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
              sessionChecked: true,
              isLoading: false,
              isCheckingSession: false
            });
            return false;
          }

          console.log('✅ Session is valid');
          set({
            user: session.user,
            profile,
            isAuthenticated: true,
            error: null,
            sessionChecked: true,
            isLoading: false,
            isCheckingSession: false
          });
          
          return true;
        } catch (error) {
          console.error('❌ Session check failed:', error);
          set({ 
            user: null, 
            profile: null, 
            isAuthenticated: false, 
            error: 'Connection error. Please check your internet connection.',
            sessionChecked: true,
            isLoading: false,
            isCheckingSession: false
          });
          return false;
        }
      },

      refreshSession: async () => {
        const state = get();
        
        // Prevent multiple simultaneous refreshes
        if (state.isCheckingSession) {
          console.log('🔄 Session operation already in progress, skipping refresh...');
          return;
        }

        try {
          console.log('🔄 Manually refreshing session...');
          set({ isCheckingSession: true });
          
          const { data: { session }, error } = await supabase.auth.refreshSession();
          
          if (error) {
            console.error('❌ Manual session refresh error:', error);
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.',
              isLoading: false,
              isCheckingSession: false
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
              set({ 
                error: 'Failed to load profile data',
                isCheckingSession: false
              });
              return;
            }

            console.log('✅ Session refreshed manually');
            set({
              user: session.user,
              profile,
              isAuthenticated: true,
              error: null,
              isLoading: false,
              isCheckingSession: false
            });
          }
        } catch (error) {
          console.error('❌ Manual refresh session error:', error);
          set({ 
            user: null, 
            profile: null, 
            isAuthenticated: false, 
            error: 'Connection error. Please check your internet connection.',
            isLoading: false,
            isCheckingSession: false
          });
        }
      },

      initialize: async () => {
        try {
          console.log('🚀 Initializing authentication...');
          set({ isLoading: true, error: null, isCheckingSession: false });
          
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          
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
                  console.log(`🔄 Retrying profile fetch... (${retries} attempts left)`);
                  await new Promise(resolve => setTimeout(resolve, 1000));
                }
              } else {
                profile = data;
              }
            }

            if (!profile) {
              console.error('❌ Failed to load profile after retries');
              set({ 
                isLoading: false, 
                error: 'Failed to load profile. Please try refreshing the page.',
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
                isLoading: false,
                isCheckingSession: false
              });
            } else if (event === 'TOKEN_REFRESHED') {
              console.log('✅ Token refreshed automatically');
              // Session was refreshed, update if needed
              if (session?.user && !get().user) {
                get().refreshSession();
              }
            }
          });

          // Set up visibility change listener with debouncing
          let visibilityTimeout: NodeJS.Timeout | null = null;
          
          const handleVisibilityChange = () => {
            if (!document.hidden && get().isAuthenticated && !get().isCheckingSession) {
              // Clear any existing timeout
              if (visibilityTimeout) {
                clearTimeout(visibilityTimeout);
              }
              
              // Debounce the session check
              visibilityTimeout = setTimeout(() => {
                console.log('👁️ Tab became visible, checking session...');
                get().checkSession();
              }, 500); // Wait 500ms before checking
            }
          };
          
          document.addEventListener('visibilitychange', handleVisibilityChange);

          // Set up periodic session check (every 10 minutes instead of 5)
          const intervalId = setInterval(() => {
            const state = get();
            if (state.isAuthenticated && !state.isCheckingSession) {
              console.log('⏰ Periodic session check...');
              get().checkSession();
            }
          }, 10 * 60 * 1000); // 10 minutes

          // Cleanup function (though it won't be called in this context)
          return () => {
            subscription?.unsubscribe();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (visibilityTimeout) {
              clearTimeout(visibilityTimeout);
            }
            clearInterval(intervalId);
          };

        } catch (error) {
          console.error('❌ Auth initialization error:', error);
          set({ 
            isLoading: false, 
            error: 'Failed to initialize authentication',
            sessionChecked: true,
            user: null,
            profile: null,
            isAuthenticated: false,
            isCheckingSession: false
          });
        }
      },

      login: async (email: string, password: string) => {
        try {
          set({ error: null, isLoading: true });
          
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            set({ error: error.message, isLoading: false });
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
        } catch (error) {
          const errorMessage = 'An unexpected error occurred';
          set({ error: errorMessage, isLoading: false });
          return { success: false, error: errorMessage };
        }
      },

      register: async (username: string, email: string, password: string, role: 'creator' | 'player') => {
        try {
          set({ error: null, isLoading: true });
          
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
            set({ error: error.message, isLoading: false });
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
        } catch (error) {
          const errorMessage = 'An unexpected error occurred during registration';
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
            isLoading: false,
            isCheckingSession: false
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
            isLoading: false,
            isCheckingSession: false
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
        sessionChecked: state.sessionChecked,
      }),
    }
  )
);

// Initialize auth immediately when the store is created
let initializationPromise: Promise<void> | null = null;

export const initializeAuth = () => {
  if (!initializationPromise) {
    initializationPromise = useAuthStore.getState().initialize();
  }
  return initializationPromise;
};

// Auto-initialize
initializeAuth();