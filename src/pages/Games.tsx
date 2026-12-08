import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, User, Calendar, Star, X, Info } from "lucide-react";
import { useGameStore } from "../stores/gameStore";
import { useAuthStore } from "../stores/authStore";
import { Modal } from "../components/common/Modal";
import { ErrorBanner, LoadingScreen } from "../components/common/Feedback";
import type { Game } from "../types";

/** Background of the first scene that has one, else the game thumbnail. */
const getGameThumbnail = (game: Game) =>
  [...game.scenes]
    .sort((a, b) => (a.position || 0) - (b.position || 0))
    .find((scene) => scene.backgroundImage?.trim())?.backgroundImage ??
  game.thumbnail;

const Thumbnail: React.FC<{ game: Game; iconClass: string }> = ({
  game,
  iconClass,
}) => {
  const src = getGameThumbnail(game);
  return src ? (
    <img src={src} alt={game.title} className="w-full h-full object-cover" />
  ) : (
    <div className="w-full h-full flex items-center justify-center">
      <Play className={`${iconClass} text-white/80`} />
    </div>
  );
};

const GameMeta: React.FC<{ game: Game; spacing: string }> = ({
  game,
  spacing,
}) => (
  <>
    <div className="flex items-center">
      <User className={`h-4 w-4 ${spacing}`} />
      <span>{game.creator?.username || "Anonyme"}</span>
    </div>
    <div className="flex items-center">
      <Calendar className={`h-4 w-4 ${spacing}`} />
      <span>{new Date(game.createdAt).toLocaleDateString()}</span>
    </div>
  </>
);

const NewBadge: React.FC<{ spacing: string }> = ({ spacing }) => (
  <div className="flex items-center">
    <Star className={`h-4 w-4 text-accent-500 ${spacing}`} />
    <span>Nouveau</span>
  </div>
);

export const Games: React.FC = () => {
  const { games, loadPublishedGames, isLoading, error, clearError } =
    useGameStore();
  const { refreshSession, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  useEffect(() => {
    clearError();
    loadPublishedGames();
  }, [loadPublishedGames, clearError]);

  const handleRetry = async () => {
    clearError();
    await refreshSession();
    await loadPublishedGames();
  };

  const publishedGames = games.filter((game) => game.published);

  if (isLoading) {
    return <LoadingScreen message="Chargement des jeux..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Découvrez d'incroyables jeux
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Explorez une collection d'aventures point-and-click créatives créées
            par notre communauté
          </p>
        </div>

        {error && (
          <ErrorBanner
            message={error}
            onRetry={handleRetry}
            className="mb-8 max-w-2xl mx-auto"
          />
        )}

        {publishedGames.length === 0 && !error ? (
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
                <div className="aspect-video bg-gradient-to-br from-primary-500 to-purple-600 relative overflow-hidden">
                  <Thumbnail game={game} iconClass="h-12 w-12" />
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

                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    {game.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
                    {game.description ||
                      "Une aventure point-and-click passionnante vous attend !"}
                  </p>

                  <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
                    <div className="flex items-center space-x-4">
                      <GameMeta game={game} spacing="mr-1" />
                    </div>
                    <NewBadge spacing="mr-1" />
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => navigate(`/play/${game.id}`)}
                      className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                    >
                      <Play className="h-4 w-4" />
                      <span>Jouer</span>
                    </button>
                    <button
                      onClick={() => setSelectedGame(game)}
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

        {selectedGame && (
          <Modal
            onClose={() => setSelectedGame(null)}
            className="max-w-2xl rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden"
          >
            <div className="relative">
              <div className="aspect-video bg-gradient-to-br from-primary-500 to-purple-600 relative overflow-hidden">
                <Thumbnail game={selectedGame} iconClass="h-16 w-16" />
                <div className="absolute inset-0 bg-black/20"></div>
              </div>
              <button
                onClick={() => setSelectedGame(null)}
                className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
                {selectedGame.title}
              </h2>

              <div className="flex items-center space-x-6 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <GameMeta game={selectedGame} spacing="mr-2" />
                <NewBadge spacing="mr-2" />
              </div>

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

              <div className="flex space-x-3">
                <button
                  onClick={() => navigate(`/play/${selectedGame.id}`)}
                  className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                >
                  <Play className="h-5 w-5" />
                  <span>Jouer au jeu</span>
                </button>
                <button
                  onClick={() => setSelectedGame(null)}
                  className="px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors font-medium"
                >
                  Fermer
                </button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
};
