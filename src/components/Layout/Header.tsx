import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Puzzle,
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
} from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { useGameStore } from "../../stores/gameStore";
import { useTheme } from "../../hooks/useTheme";
import { AccountSettingsDialog } from "./AccountSettingsDialog";
import loutreImage from "../../loutre.png";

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
  const location = useLocation();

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

  const isActive = (path: string) => location.pathname === path;

  const hasError = authError || gameError;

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
                className="w-full h-full object-cover rounded-lg"
                style={{ display: "block" }}
              />
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">
              Enigma Creator
            </span>
          </Link>

          {/* Error indicator */}
          {hasError && (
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

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link
              to="/"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive("/")
                  ? "text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/20"
                  : "text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400"
              }`}
            >
              <Home className="h-4 w-4" />
              <span>Accueil</span>
            </Link>

            <Link
              to="/games"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive("/games")
                  ? "text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/20"
                  : "text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400"
              }`}
            >
              <Play className="h-4 w-4" />
              <span>Jeux</span>
            </Link>

            {isAuthenticated &&
              (profile?.role === "creator" || profile?.role === "admin") && (
                <Link
                  to="/dashboard"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive("/dashboard")
                      ? "text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/20"
                      : "text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400"
                  }`}
                >
                  <Settings className="h-4 w-4" />
                  <span>Tableau de bord</span>
                </Link>
              )}

            {isAuthenticated && profile?.role === "admin" && (
              <Link
                to="/admin"
                className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive("/admin")
                    ? "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20"
                    : "text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                }`}
              >
                <Shield className="h-4 w-4" />
                <span>Administration</span>
              </Link>
            )}
          </nav>

          {/* Right side */}
          <div className="flex items-center space-x-4">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            {/* User menu */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowAccountSettings(true)}
                  className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  title="Paramètres du compte"
                >
                  <div
                    className={`p-2 rounded-full ${
                      profile?.role === "admin"
                        ? "bg-red-600"
                        : "bg-primary-600"
                    }`}
                  >
                    {profile?.role === "admin" ? (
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
                        profile?.role === "admin"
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
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  Se Connecter
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Account Settings Dialog */}
      <AccountSettingsDialog
        isOpen={showAccountSettings}
        onClose={() => setShowAccountSettings(false)}
      />
    </header>
  );
};
