import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, User, Calendar, Star, AlertCircle, RefreshCw } from 'lucide-react';
import { useGameStore } from '../stores/gameStore';
import { useAuthStore } from '../stores/authStore';

export const Games: React.FC = () => {
  const { games, loadPublishedGames, isLoading, error, clearError } = useGameStore();
  const { refreshSession } = useAuthStore();
  const navigate = useNavigate();
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      console.log('🎮 Loading published games...');
      clearError();
      setLocalError('');
      await loadPublishedGames();
    };
    
    loadData();
  }, [loadPublishedGames, clearError]);

  // Refresh data when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        console.log('👁️ Games tab became visible, refreshing data...');
        clearError();
        setLocalError('');
        await refreshSession();
        await loadPublishedGames();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadPublishedGames, clearError, refreshSession]);

  const handleRetry = async () => {
    setLocalError('');
    clearError();
    await refreshSession();
    await loadPublishedGames();
  };

  const publishedGames = games.filter(game => game.published);
  const displayError = error || localError;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading games...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Discover Amazing Games
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Explore a collection of creative point-and-click adventures created by our community
          </p>
        </div>

        {displayError && (
          <div className="mb-8 flex items-center justify-between bg-red-50 dark:bg-red-900/20 p-4 rounded-lg max-w-2xl mx-auto">
            <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
              <AlertCircle className="h-5 w-5" />
              <span>{displayError}</span>
            </div>
            <button
              onClick={handleRetry}
              className="flex items-center space-x-1 px-3 py-1 bg-red-100 dark:bg-red-800/30 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-800/50 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Games Grid */}
        {publishedGames.length === 0 && !displayError ? (
          <div className="text-center py-16">
            <div className="bg-gray-100 dark:bg-gray-800 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
              <Play className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Games Published Yet
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-8">
              Be the first to create and publish an amazing point-and-click adventure!
            </p>
            <button
              onClick={() => navigate('/register')}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
            >
              Start Creating
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {publishedGames.map((game) => (
              <div
                key={game.id}
                className="group bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 border border-gray-100 dark:border-gray-700 overflow-hidden"
              >
                {/* Game Thumbnail */}
                <div className="aspect-video bg-gradient-to-br from-primary-500 to-purple-600 relative overflow-hidden">
                  {game.thumbnail ? (
                    <img
                      src={game.thumbnail}
                      alt={game.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="h-12 w-12 text-white/80" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors"></div>
                  <button
                    onClick={() => navigate(`/play/${game.id}`)}
                    className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <div className="bg-white/90 p-4 rounded-full transform scale-75 group-hover:scale-100 transition-transform">
                      <Play className="h-6 w-6 text-primary-600" />
                    </div>
                  </button>
                </div>

                {/* Game Info */}
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    {game.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
                    {game.description || 'An exciting point-and-click adventure awaits!'}
                  </p>

                  {/* Game Stats */}
                  <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        <span>Creator</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>{new Date(game.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-accent-500 mr-1" />
                      <span>New</span>
                    </div>
                  </div>

                  {/* Play Button */}
                  <button
                    onClick={() => navigate(`/play/${game.id}`)}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                  >
                    <Play className="h-4 w-4" />
                    <span>Play Game</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Featured Section */}
        {publishedGames.length > 0 && (
          <div className="mt-16">
            <div className="bg-gradient-to-r from-primary-600 to-purple-700 rounded-2xl p-8 text-center text-white">
              <h2 className="text-3xl font-bold mb-4">Ready to Create Your Own?</h2>
              <p className="text-primary-100 mb-6 text-lg">
                Join our community of creators and build amazing point-and-click adventures
              </p>
              <button
                onClick={() => navigate('/register')}
                className="px-8 py-3 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-semibold"
              >
                Start Creating Free
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};