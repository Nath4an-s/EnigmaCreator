import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Play,
  User,
  Calendar,
  Star,
  AlertCircle,
  RefreshCw,
  X,
  Info,
} from "lucide-react";
import { useGameStore } from "../stores/gameStore";
import { useAuthStore } from "../stores/authStore";

export const Games: React.FC = () => {
  const { games, loadPublishedGames, isLoading, error, clearError } =
    useGameStore();
  const { refreshSession, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [localError, setLocalError] = useState("");
  const [selectedGame, setSelectedGame] = useState<any>(null);

  useEffect(() => {
    const loadData = async () => {
      clearError();
      setLocalError("");
      await loadPublishedGames();
    };

    loadData();
  }, [loadPublishedGames, clearError]);

  const handleRetry = async () => {
    setLocalError("");
    clearError();
    await refreshSession();
    await loadPublishedGames();
  };

  const publishedGames = games.filter((game) => game.published);
  const displayError = error || localError;

  const getGameThumbnail = (game: any) => {
    // Check if game has scenes
    if (game.scenes && game.scenes.length > 0) {
      // Sort scenes by position to get the actual first scene
      const sortedScenes = [...game.scenes].sort(
        (a, b) => (a.position || 0) - (b.position || 0),
      );

      // Find the first scene with a valid background image
      for (const scene of sortedScenes) {
        if (scene.backgroundImage && scene.backgroundImage.trim() !== "") {
          return scene.backgroundImage;
        }
      }
    }

    // Fallback to thumbnail if no valid scene background found
    return game.thumbnail;
  };

  const openGameModal = (game: any) => {
    setSelectedGame(game);
  };

  const closeGameModal = () => {
    setSelectedGame(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">
            Chargement des jeux...
          </p>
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
            Découvrez d'incroyables jeux
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Explorez une collection d'aventures point-and-click créatives créées
            par notre communauté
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
              <span>Réessayer</span>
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
              Aucun jeu n'a été publié encore
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-8">
              Soyez le premier à créer et à publier une incroyable aventure en
              point-and-click !
            </p>
            <button
              onClick={() => navigate("/register")}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
            >
              Commencer à créer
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
                  {getGameThumbnail(game) ? (
                    <img
                      src={getGameThumbnail(game)}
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
                    {game.description ||
                      "Une aventure point-and-click passionnante vous attend !"}
                  </p>

                  {/* Game Stats */}
                  <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        <span>{game.creator?.username || "Anonyme"}</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>
                          {new Date(game.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-accent-500 mr-1" />
                      <span>Nouveau</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    <button
                      onClick={() => navigate(`/play/${game.id}`)}
                      className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                    >
                      <Play className="h-4 w-4" />
                      <span>Jouer</span>
                    </button>
                    <button
                      onClick={() => openGameModal(game)}
                      className="px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Featured Section */}
        {publishedGames.length > 0 && !isAuthenticated && (
          <div className="mt-16">
            <div className="bg-gradient-to-r from-primary-600 to-purple-700 rounded-2xl p-8 text-center text-white">
              <h2 className="text-3xl font-bold mb-4">
                Prêt à créer le vôtre ?
              </h2>
              <p className="text-primary-100 mb-6 text-lg">
                Rejoignez notre communauté de créateurs et construisez des
                aventures incroyables en point-and-click
              </p>
              <button
                onClick={() => navigate("/register")}
                className="px-8 py-3 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors font-semibold"
              >
                Commencer à créer gratuitement
              </button>
            </div>
          </div>
        )}

        {/* Game Details Modal */}
        {selectedGame && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
              {/* Modal Header */}
              <div className="relative">
                <div className="aspect-video bg-gradient-to-br from-primary-500 to-purple-600 relative overflow-hidden">
                  {getGameThumbnail(selectedGame) ? (
                    <img
                      src={getGameThumbnail(selectedGame)}
                      alt={selectedGame.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="h-16 w-16 text-white/80" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/20"></div>
                </div>
                <button
                  onClick={closeGameModal}
                  className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
                  {selectedGame.title}
                </h2>

                {/* Game Stats */}
                <div className="flex items-center space-x-6 text-sm text-gray-500 dark:text-gray-400 mb-4">
                  <div className="flex items-center">
                    <User className="h-4 w-4 mr-2" />
                    <span>{selectedGame.creator?.username || "Anonyme"}</span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-2" />
                    <span>
                      {new Date(selectedGame.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Star className="h-4 w-4 text-accent-500 mr-2" />
                    <span>Nouveau</span>
                  </div>
                </div>

                {/* Game Description */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Description
                  </h3>
                  <div className="max-h-40 overflow-y-auto">
                    <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                      {selectedGame.description ||
                        "Une aventure point-and-click passionnante vous attend ! Explorez un monde mystérieux, résolvez des énigmes captivantes et découvrez une histoire unique créée avec passion par notre communauté de créateurs."}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      navigate(`/play/${selectedGame.id}`);
                      closeGameModal();
                    }}
                    className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                  >
                    <Play className="h-5 w-5" />
                    <span>Jouer au jeu</span>
                  </button>
                  <button
                    onClick={closeGameModal}
                    className="px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors font-medium"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
