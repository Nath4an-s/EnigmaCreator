import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ThemeState {
  isDark: boolean;
  toggleTheme: () => void;
}

const applyTheme = (isDark: boolean) =>
  document.documentElement.classList.toggle("dark", isDark);

export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      isDark: false,
      toggleTheme: () => {
        const isDark = !get().isDark;
        set({ isDark });
        applyTheme(isDark);
      },
    }),
    {
      name: "enigma-theme",
      // Runs synchronously on load, before the first render: no theme flash
      onRehydrateStorage: () => (state) => applyTheme(!!state?.isDark),
    },
  ),
);
