import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, User, Calendar, Star, AlertCircle, RefreshCw } from 'lucide-react';
import { useGameStore } from '../stores/gameStore';
import { useAuthStore } from '../stores/authStore';

export const Games: React.FC = () => {
  const { games, loadPublishedGames, isLoading, error, clearError } = useGameStore();
  const { refreshSession, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      clearError();
      setLocalError('');
      await loadPublishedGames();
    };
    
    loadData();
  }, [loadPublishedGames, clearError]);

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
          <p className="text-gray-600 dark:text-gray-300">Chargement des jeux...</p>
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
            D&eacute;couvrez d'incroyables jeux
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Explorez une collection d'aventures point-and-click cr&eacute;atives cr&eacute;&eacute;es par notre communaut&eacute;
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
              Aucun jeu n'a &eacute;t&eacute; publi&eacute; encore
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-8">
              Soyez le premier &agrave; cr&eacute;er et &agrave; publier une incroyable aventure en point-and-click !
            </p>
            <button
              onClick={() => navigate('/register')}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
            >
              Commencer &agrave; cr&eacute;er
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
                        <span>{game.creator?.username || 'Anonyme'}</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>{new Date(game.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-accent-500 mr-1" />
                      <span>Nouveau</span>
                    </div>
                  </div>

                  {/* Play Button */}
                  <button
                    onClick={() => navigate(`/play/${game.id}`)}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                  >
                    <Play className="h-4 w-4" />
                    <span>Jouer au jeu</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Featured Section */}
        {publishedGames.length > 0 && !isAuthenticated && (
          <div className="mt-16">
            <div className="bg-gradient-to-r from-primary-600 to-purple-700 rounded-2xl p-8 text-center text-white">
              <h2 className="text-3xl font-bold mb-4">Ready to Create Your Own?</h2>
              <p className="text-primary-100 mb-6 text-lg">
                Rejoignez notre communaut&eacute; de cr&eacute;ateurs et construisez des aventures incroyables en point-and-click
              </p>
              <button
                onClick={() => navigate('/register')}
                className="px-8 py-3 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-semibold"
              >
                Commencer &agrave; cr&eacute;er gratuitement
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};