import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  User,
  LogOut,
  Moon,
  Sun,
  Home,
  Play,
  Settings,
  AlertCircle,
  RefreshCw,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { useGameStore } from "../../stores/gameStore";
import { useTheme } from "../../hooks/useTheme";
import { canCreateGames } from "../../types";
import { AccountSettingsDialog } from "./AccountSettingsDialog";
import loutreImage from "../../loutre.png";

const NavItem: React.FC<{
  to: string;
  icon: LucideIcon;
  label: string;
  danger?: boolean;
}> = ({ to, icon: Icon, label, danger = false }) => {
  const isActive = useLocation().pathname === to;
  const colors = danger
    ? isActive
      ? "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20"
      : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
    : isActive
      ? "text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/20"
      : "text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400";

  return (
    <Link
      to={to}
      className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${colors}`}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </Link>
  );
};

export const Header: React.FC = () => {
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const {
    user,
    profile,
    isAuthenticated,
    logout,
    error: authError,
    clearError: clearAuthError,
    refreshSession,
  } = useAuthStore();
  const { error: gameError, clearError: clearGameError } = useGameStore();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const isAdmin = isAuthenticated && profile?.role === "admin";

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const handleRefresh = async () => {
    clearAuthError();
    clearGameError();
    await refreshSession();
    window.location.reload();
  };

  return (
    <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 group">
            <div className="flex items-center justify-center w-10 h-10">
              <img
                src={loutreImage}
                alt="Loutre Logo"
                className="block w-full h-full object-cover rounded-lg"
              />
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">
              Enigma Creator
            </span>
          </Link>

          {(authError || gameError) && (
            <div className="flex items-center space-x-2 px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>Problème de connexion</span>
              <button
                onClick={handleRefresh}
                className="p-1 hover:bg-red-100 dark:hover:bg-red-800/30 rounded transition-colors"
                title="Actualiser la connexion"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
            </div>
          )}

          <nav className="hidden md:flex items-center space-x-8">
            <NavItem to="/" icon={Home} label="Accueil" />
            <NavItem to="/games" icon={Play} label="Jeux" />
            {isAuthenticated && canCreateGames(profile?.role) && (
              <NavItem to="/dashboard" icon={Settings} label="Tableau de bord" />
            )}
            {isAdmin && (
              <NavItem to="/admin" icon={Shield} label="Administration" danger />
            )}
          </nav>

          <div className="flex items-center space-x-4">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowAccountSettings(true)}
                  className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  title="Paramètres du compte"
                >
                  <div
                    className={`p-2 rounded-full ${isAdmin ? "bg-red-600" : "bg-primary-600"}`}
                  >
                    {isAdmin ? (
                      <Shield className="h-4 w-4 text-white" />
                    ) : (
                      <User className="h-4 w-4 text-white" />
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-medium text-gray-900 dark:text-white block">
                      {profile?.username || user?.email}
                    </span>
                    <span
                      className={`text-xs ${
                        isAdmin
                          ? "text-red-600 dark:text-red-400"
                          : "text-gray-500 dark:text-gray-400"
                      }`}
                    >
                      {profile?.role}
                    </span>
                  </div>
                </button>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  aria-label="Se déconnecter"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              >
                Se Connecter
              </Link>
            )}
          </div>
        </div>
      </div>

      <AccountSettingsDialog
        isOpen={showAccountSettings}
        onClose={() => setShowAccountSettings(false)}
      />
    </header>
  );
};
