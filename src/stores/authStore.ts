import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import type { Profile } from "../types";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (
    updates: Partial<Profile>,
  ) => Promise<{ success: boolean; error?: string }>;
  initialize: () => Promise<void>;
  clearError: () => void;
  refreshSession: () => Promise<void>;
}

const SIGNED_OUT = {
  user: null,
  profile: null,
  isAuthenticated: false,
  error: null,
} as const;

const PROFILE_LOAD_ERROR = "Failed to load profile data";

const fetchProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error) console.error("❌ Profile fetch error:", error);
  return (error ? null : data) as Profile | null;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      ...SIGNED_OUT,
      isLoading: true,

      clearError: () => set({ error: null }),

      refreshSession: async () => {
        try {
          const {
            data: { session },
            error,
          } = await supabase.auth.getSession();

          if (error) {
            console.error("❌ Session refresh error:", error);
            set({ ...SIGNED_OUT, error: "Session expired. Please log in again." });
            return;
          }

          // Skip update if session matches current state
          if (!session?.user || get().user?.id === session.user.id) return;

          const profile = await fetchProfile(session.user.id);
          if (!profile) {
            set({ error: PROFILE_LOAD_ERROR });
            return;
          }
          set({ user: session.user, profile, isAuthenticated: true, error: null });
        } catch (error) {
          console.error("❌ Refresh session catch error:", error);
          set({
            ...SIGNED_OUT,
            error: "Connection error. Please check your internet connection.",
          });
        }
      },

      initialize: async () => {
        try {
          set({ isLoading: true, error: null });

          const {
            data: { session },
            error: sessionError,
          } = await supabase.auth.getSession();

          if (sessionError || !session?.user) {
            if (sessionError) {
              console.error("❌ Session initialization error:", sessionError);
            }
            // No error shown: anonymous visitors can still browse public pages
            set({ ...SIGNED_OUT, isLoading: false });
            return;
          }

          // The profile row can lag behind a fresh session: retry a few times
          let profile: Profile | null = null;
          for (let attempt = 0; attempt < 3 && !profile; attempt++) {
            if (attempt > 0) await new Promise((r) => setTimeout(r, 1000));
            profile = await fetchProfile(session.user.id);
          }

          if (!profile) {
            set({
              isLoading: false,
              error: "Failed to load profile. Please try refreshing the page.",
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

          supabase.auth.onAuthStateChange(async (event, session) => {
            // INITIAL_SESSION is already handled above
            if (event === "SIGNED_IN" && session?.user) {
              if (get().user?.id === session.user.id) return;
              const profile = await fetchProfile(session.user.id);
              if (!profile) {
                set({ error: PROFILE_LOAD_ERROR });
                return;
              }
              set({ user: session.user, profile, isAuthenticated: true, error: null });
            } else if (event === "SIGNED_OUT") {
              set(SIGNED_OUT);
            } else if (event === "TOKEN_REFRESHED" && session?.user && !get().user) {
              get().refreshSession();
            }
          });
        } catch (error) {
          console.error("❌ Auth initialization error:", error);
          set({ ...SIGNED_OUT, isLoading: false });
        }
      },

      login: async (email, password) => {
        try {
          set({ error: null });

          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (error) {
            console.error("❌ Login error:", error);
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          if (data.user) {
            const profile = await fetchProfile(data.user.id);
            if (!profile) {
              set({ error: PROFILE_LOAD_ERROR });
              return { success: false, error: PROFILE_LOAD_ERROR };
            }
            set({ user: data.user, profile, isAuthenticated: true, error: null });
          }

          return { success: true };
        } catch (error) {
          console.error("❌ Unexpected login error:", error);
          const errorMessage = "An unexpected error occurred";
          set({ error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      logout: async () => {
        try {
          await supabase.auth.signOut();
        } catch (error) {
          console.error("Logout error:", error);
        }
        // Always clear local state, even if the server call failed
        set(SIGNED_OUT);
      },

      updateProfile: async (updates) => {
        try {
          set({ error: null });

          const currentProfile = get().profile;
          if (!currentProfile) {
            return { success: false, error: "No profile found" };
          }

          const { error } = await supabase
            .from("profiles")
            .update(updates)
            .eq("id", currentProfile.id);

          if (error) {
            set({ error: error.message });
            return { success: false, error: error.message };
          }

          set({ profile: { ...currentProfile, ...updates } });
          return { success: true };
        } catch {
          const errorMessage = "An unexpected error occurred";
          set({ error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },
    }),
    {
      name: "enigma-auth",
      // Only persist the user when actually authenticated
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.isAuthenticated ? state.user : null,
        profile: state.isAuthenticated ? state.profile : null,
      }),
    },
  ),
);

useAuthStore.getState().initialize();
