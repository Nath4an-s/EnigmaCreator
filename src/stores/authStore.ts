import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string, role: 'creator' | 'player') => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,

      login: async (email: string, password: string) => {
        // Simulate API call
        const users = JSON.parse(localStorage.getItem('enigma_users') || '[]');
        const user = users.find((u: any) => u.email === email && u.password === password);
        
        if (user) {
          const { password: _, ...userWithoutPassword } = user;
          set({ user: userWithoutPassword, isAuthenticated: true });
          return true;
        }
        return false;
      },

      register: async (username: string, email: string, password: string, role: 'creator' | 'player') => {
        const users = JSON.parse(localStorage.getItem('enigma_users') || '[]');
        
        if (users.some((u: any) => u.email === email)) {
          return false; // User already exists
        }

        const newUser: User & { password: string } = {
          id: crypto.randomUUID(),
          username,
          email,
          password,
          role,
          createdAt: new Date().toISOString(),
        };

        users.push(newUser);
        localStorage.setItem('enigma_users', JSON.stringify(users));

        const { password: _, ...userWithoutPassword } = newUser;
        set({ user: userWithoutPassword, isAuthenticated: true });
        return true;
      },

      logout: () => {
        set({ user: null, isAuthenticated: false });
      },
    }),
    {
      name: 'enigma-auth',
    }
  )
);