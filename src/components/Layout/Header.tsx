import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Puzzle, User, LogOut, Moon, Sun, Home, Play, Settings, AlertCircle, RefreshCw, Bug } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useGameStore } from '../../stores/gameStore';
import { useTheme } from '../../hooks/useTheme';

export const Header: React.FC = () => {
  const { user, profile, isAuthenticated, logout, error: authError, clearError: clearAuthError, forceReconnect, connectionRetries } = useAuthStore();
  const { error: gameError, clearError: clearGameError } = useGameStore();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleRefresh = async () => {
    clearAuthError();
    clearGameError();
    await forceReconnect();
    window.location.reload();
  };

  const handleDiagnostics = () => {
    // Open browser console and run diagnostics
    console.log('🔍 Running Supabase diagnostics...');
    if ((window as any).supabaseDiagnostics) {
      (window as any).supabaseDiagnostics.runSessionDiagnostics().then((results: any) => {
        console.log('📊 Diagnostic Results:', results);
        alert(`Diagnostics complete! Check console for details.\n\nStatus: ${results.sessionStatus}\nRecommendations: ${results.recommendations.length}`);
      });
    } else {
      console.error('❌ Diagnostics not available');
    }
  };

  const isActive = (path: string) => location.pathname === path;

  const hasError = authError || gameError;
  const isRetrying = connectionRetries > 0;

  return (
    <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 group">
            <div className="bg-primary-600 p-2 rounded-lg group-hover:bg-primary-700 transition-colors">
              <Puzzle className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">
              Enigma Creator
            </span>
          </Link>

          {/* Error indicator with enhanced info */}
          {(hasError || isRetrying) && (
            <div className="flex items-center space-x-2 px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>
                {isRetrying ? `Reconnecting... (${connectionRetries}/3)` : 'Connection issue'}
              </span>
              <button
                onClick={handleRefresh}
                className="p-1 hover:bg-red-100 dark:hover:bg-red-800/30 rounded transition-colors"
                title="Force reconnect"
                disabled={isRetrying}
              >
                <RefreshCw className={`h-3 w-3 ${isRetrying ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={handleDiagnostics}
                className="p-1 hover:bg-red-100 dark:hover:bg-red-800/30 rounded transition-colors"
                title="Run diagnostics"
              >
                <Bug className="h-3 w-3" />
              </button>
            </div>
          )}

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link
              to="/"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/') 
                  ? 'text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/20' 
                  : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400'
              }`}
            >
              <Home className="h-4 w-4" />
              <span>Home</span>
            </Link>
            
            <Link
              to="/games"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/games') 
                  ? 'text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/20' 
                  : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400'
              }`}
            >
              <Play className="h-4 w-4" />
              <span>Games</span>
            </Link>
            
            {isAuthenticated && profile?.role === 'creator' && (
              <Link
                to="/dashboard"
                className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/dashboard') 
                    ? 'text-primary-600 bg-primary-50 dark:text-primary-400 dark:bg-primary-900/20' 
                    : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400'
                }`}
              >
                <Settings className="h-4 w-4" />
                <span>Dashboard</span>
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
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* User menu */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <div className="bg-primary-600 p-2 rounded-full">
                    <User className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {profile?.username || user?.email}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  aria-label="Logout"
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
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};