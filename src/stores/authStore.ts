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
  lastActivity: number;
  connectionRetries: number;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string, role: 'creator' | 'player') => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ success: boolean; error?: string }>;
  initialize: () => Promise<void>;
  clearError: () => void;
  refreshSession: () => Promise<void>;
  forceReconnect: () => Promise<void>;
  checkConnection: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,
      lastActivity: Date.now(),
      connectionRetries: 0,

      clearError: () => set({ error: null }),

      checkConnection: async () => {
        try {
          console.log('🔍 Checking Supabase connection...');
          
          // Test basic connectivity
          const response = await fetch(import.meta.env.VITE_SUPABASE_URL + '/rest/v1/', {
            method: 'HEAD',
            headers: {
              'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            },
          });
          
          if (!response.ok) {
            console.error('❌ Supabase connectivity test failed:', response.status);
            return false;
          }
          
          console.log('✅ Supabase connectivity test passed');
          return true;
        } catch (error) {
          console.error('❌ Supabase connectivity error:', error);
          return false;
        }
      },

      forceReconnect: async () => {
        try {
          console.log('🔄 Force reconnecting to Supabase...');
          set({ isLoading: true, error: null, connectionRetries: get().connectionRetries + 1 });
          
          // Step 1: Check basic connectivity
          const isConnected = await get().checkConnection();
          if (!isConnected) {
            throw new Error('Cannot connect to Supabase servers');
          }
          
          // Step 2: Clear any existing session state
          console.log('🧹 Clearing session state...');
          
          // Step 3: Get fresh session
          console.log('🔄 Getting fresh session...');
          const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError) {
            console.error('❌ Session error:', sessionError);
            throw sessionError;
          }
          
          if (!sessionData.session) {
            console.log('❌ No session found - user needs to log in');
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: 'Session expired. Please log in again.',
              isLoading: false,
              lastActivity: Date.now()
            });
            return;
          }
          
          // Step 4: Validate session by getting user
          console.log('👤 Validating session...');
          const { data: userData, error: userError } = await supabase.auth.getUser();
          
          if (userError || !userData.user) {
            console.error('❌ User validation failed:', userError);
            throw new Error('Session validation failed');
          }
          
          // Step 5: Load profile with retries
          await get().loadUserProfile(userData.user);
          
          console.log('✅ Force reconnect successful');
          set({ connectionRetries: 0, lastActivity: Date.now() });
          
        } catch (error) {
          console.error('❌ Force reconnect failed:', error);
          const retries = get().connectionRetries;
          
          if (retries < 3) {
            console.log(`🔄 Retrying connection (attempt ${retries + 1}/3)...`);
            setTimeout(() => get().forceReconnect(), 1000 * Math.pow(2, retries));
          } else {
            set({ 
              error: 'Connection failed after multiple attempts. Please refresh the page.',
              isLoading: false,
              connectionRetries: 0
            });
          }
        }
      },

      refreshSession: async () => {
        try {
          console.log('🔄 Refreshing session...');
          set({ lastActivity: Date.now() });
          
          // Check if we've had recent activity to avoid unnecessary refreshes
          const timeSinceLastActivity = Date.now() - get().lastActivity;
          if (timeSinceLastActivity < 5000) { // Less than 5 seconds
            console.log('⏭️ Skipping refresh - recent activity detected');
            return;
          }
          
          // Step 1: Try to refresh the session
          const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
          
          if (refreshError) {
            console.error('❌ Session refresh error:', refreshError);
            
            // If refresh fails, try to get current session
            const { data: currentSession, error: currentError } = await supabase.auth.getSession();
            
            if (currentError || !currentSession.session) {
              console.log('❌ No valid session found, forcing reconnect...');
              await get().forceReconnect();
              return;
            }
            
            // Use current session if refresh failed but session exists
            if (currentSession.session?.user) {
              console.log('⚠️ Using current session after refresh failure');
              await get().loadUserProfile(currentSession.session.user);
            }
            return;
          }

          if (refreshData.session?.user) {
            console.log('✅ Session refreshed successfully');
            await get().loadUserProfile(refreshData.session.user);
          } else {
            console.log('❌ No session after refresh');
            set({ 
              user: null, 
              profile: null, 
              isAuthenticated: false, 
              error: null,
              isLoading: false
            });
          }
        } catch (error) {
          console.error('❌ Refresh session error:', error);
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
          let retries = 5;
          let profile = null;
          
          while (retries > 0 && !profile) {
            try {
              const { data, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

              if (profileError) {
                console.error(`❌ Profile fetch error (${6 - retries}/5):`, profileError);
                
                if (profileError.code === 'PGRST116') {
                  // Profile not found - this is a critical error
                  throw new Error('Profile not found. Please contact support.');
                }
                
                retries--;
                if (retries > 0) {
                  const delay = 1000 * Math.pow(2, 5 - retries); // Exponential backoff
                  console.log(`🔄 Retrying profile fetch in ${delay}ms... (${retries} attempts left)`);
                  await new Promise(resolve => setTimeout(resolve, delay));
                }
              } else {
                profile = data;
                console.log('✅ Profile loaded successfully');
              }
            } catch (fetchError) {
              console.error('❌ Profile fetch exception:', fetchError);
              retries--;
              if (retries > 0) {
                await new Promise(resolve => setTimeout(resolve, 1000 * (6 - retries)));
              }
            }
          }

          if (!profile) {
            console.error('❌ Failed to load profile after all retries');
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
            lastActivity: Date.now(),
            connectionRetries: 0,
          });
        } catch (error) {
          console.error('❌ Error loading user profile:', error);
          set({ 
            isLoading: false, 
            error: error instanceof Error ? error.message : 'Failed to load user data' 
          });
        }
      },

      initialize: async () => {
        try {
          set({ isLoading: true, error: null });
          console.log('🚀 Initializing auth...');
          
          // Check basic connectivity first
          const isConnected = await get().checkConnection();
          if (!isConnected) {
            set({ 
              isLoading: false, 
              error: 'Cannot connect to authentication service. Please check your internet connection.' 
            });
            return;
          }
          
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError) {
            console.error('❌ Session error:', sessionError);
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

          // Enhanced auth state listener with better error handling
          supabase.auth.onAuthStateChange(async (event, session) => {
            console.log(`🔔 Auth state change: ${event}`, {
              event,
              hasSession: !!session,
              userId: session?.user?.id,
              timestamp: new Date().toISOString(),
            });
            
            try {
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
                  lastActivity: Date.now(),
                });
              } else if (event === 'TOKEN_REFRESHED' && session?.user) {
                console.log('🔄 Token refreshed');
                // Update user data if needed
                const currentUser = get().user;
                if (!currentUser || currentUser.id !== session.user.id) {
                  await get().loadUserProfile(session.user);
                } else {
                  // Just update the timestamp
                  set({ lastActivity: Date.now() });
                }
              }
            } catch (error) {
              console.error('❌ Auth state change handler error:', error);
              set({ 
                error: 'Authentication state error. Please refresh the page.',
                isLoading: false 
              });
            }
          });
        } catch (error) {
          console.error('❌ Auth initialization error:', error);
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
            console.error('❌ Login error:', error);
            set({ error: error.message, isLoading: false });
            return { success: false, error: error.message };
          }

          if (data.user) {
            console.log('✅ Login successful');
            await get().loadUserProfile(data.user);
          }

          return { success: true };
        } catch (error) {
          console.error('❌ Login exception:', error);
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
            console.error('❌ Registration error:', error);
            set({ error: error.message, isLoading: false });
            return { success: false, error: error.message };
          }

          if (data.user) {
            console.log('✅ Registration successful');
            // Wait a bit for the trigger to create the profile
            await new Promise(resolve => setTimeout(resolve, 2000));
            await get().loadUserProfile(data.user);
          }

          return { success: true };
        } catch (error) {
          console.error('❌ Registration exception:', error);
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
            lastActivity: Date.now(),
            connectionRetries: 0,
          });
        } catch (error) {
          console.error('❌ Logout error:', error);
          // Force logout even if there's an error
          set({
            user: null,
            profile: null,
            isAuthenticated: false,
            error: null,
            isLoading: false,
            lastActivity: Date.now(),
            connectionRetries: 0,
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
        lastActivity: state.lastActivity,
      }),
    }
  )
);

// Initialize auth on app start
useAuthStore.getState().initialize();