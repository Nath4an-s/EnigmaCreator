import React, { useState, useEffect } from "react";
import {
  Plus,
  Edit,
  Play,
  Trash2,
  Eye,
  Settings,
  Calendar,
  Clock,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
  User,
} from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { useGameStore } from "../stores/gameStore";
import { useNavigate } from "react-router-dom";

export const Dashboard: React.FC = () => {
  const { profile, refreshSession } = useAuthStore();
  const {
    games,
    createGame,
    deleteGame,
    loadGames,
    isLoading,
    error,
    clearError,
    updateGame,
  } = useGameStore();
  const navigate = useNavigate();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGameData, setNewGameData] = useState({
    title: "",
    description: "",
  });
  const [localError, setLocalError] = useState("");
  const [isCreatingGame, setIsCreatingGame] = useState(false);
  const [publishConfirmation, setPublishConfirmation] = useState<{
    gameId: string;
    currentStatus: boolean;
  } | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    gameId: string;
    title: string;
  } | null>(null);

  // --- Search and Filter State ---
  const [searchTerm, setSearchTerm] = useState('');
  const [publishFilter, setPublishFilter] = useState<'all' | 'published' | 'unpublished'>('all');

  useEffect(() => {
    const loadData = async () => {
      if (profile) {
        clearError();
        setLocalError("");
        if (profile.role === 'admin') {
          await loadGames(undefined, { all: true }); // Loads all games for admin, including unpublished
        } else {
          await loadGames(profile.id); // Loads only user's games for creators
        }
      }
    };

    loadData();
  }, [profile, loadGames, clearError]);

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newGameData.title.trim() || isCreatingGame) return;

    setLocalError("");
    clearError();
    setIsCreatingGame(true);

    try {
      const game = await createGame(
        newGameData.title.trim(),
        newGameData.description.trim(),
        profile.id,
      );

      if (game) {
        setNewGameData({ title: "", description: "" });
        setShowCreateModal(false);
        navigate(`/editor/${game.id}`);
      } else {
        setLocalError("Échec de la création du jeu. Veuillez réessayer.");
      }
    } catch (err) {
      setLocalError("Erreur de réseau. Veuillez vérifier votre connexion.");
    } finally {
      setIsCreatingGame(false);
    }
  };

  const handleDeleteGame = async (gameId: string, title: string) => {
    setDeleteConfirmation({ gameId, title });
  };

  const handleRetry = async () => {
    setLocalError("");
    clearError();
    await refreshSession();
    if (profile) {
      await loadGames(profile.id);
    }
  };

  const handleTogglePublish = async (
    gameId: string,
    currentStatus: boolean,
  ) => {
    setPublishConfirmation({ gameId, currentStatus });
  };

  const handleConfirmPublish = async () => {
    if (!publishConfirmation) return;

    clearError();
    setLocalError("");

    const success = await updateGame(publishConfirmation.gameId, {
      published: !publishConfirmation.currentStatus,
    });

    if (success) {
      // Update the game's published status locally
      const updatedGames = games.map((game) => {
        if (game.id === publishConfirmation.gameId) {
          return { ...game, published: !publishConfirmation.currentStatus };
        }
        return game;
      });

      // Update the games state in the store
      useGameStore.setState({ games: updatedGames });
    } else {
      setLocalError(
        `Échec de ${publishConfirmation.currentStatus ? "dépublication" : "publication"} du jeu. Veuillez réessayer.`,
      );
    }

    setPublishConfirmation(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmation) return;

    clearError();
    setLocalError("");
    const success = await deleteGame(deleteConfirmation.gameId);
    if (!success) {
      setLocalError("Échec de la suppression du jeu. Veuillez réessayer.");
    }
    setDeleteConfirmation(null);
  };

  const userGames = profile?.role === 'admin' ? games : games.filter((game) => game.creatorId === profile?.id);
  const displayError = error || localError;

  // --- Filtered Games based on search and publish filter ---
  const filteredGames = userGames.filter(game => {
    const matchesSearch = game.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter =
      publishFilter === 'all'
        ? true
        : publishFilter === 'published'
        ? game.published
        : !game.published;
    return matchesSearch && matchesFilter;
  });

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showCreateModal) {
        setShowCreateModal(false);
        setLocalError("");
        setNewGameData({ title: "", description: "" });
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showCreateModal]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && deleteConfirmation) {
        setDeleteConfirmation(null);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [deleteConfirmation]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">
            Chargement de vos jeux...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Tableau de bord de {profile?.username}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Bienvenue, {profile?.username}! Gérez vos jeux,
            créez-en de nouveaux et explorez vos statistiques.
          </p>
        </div>

        {displayError && (
          <div className="mb-6 flex items-center justify-between bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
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

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-primary-100 dark:bg-primary-900/20 rounded-lg">
                <Play className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {userGames.length}
                </p>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Nombre de jeux
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-secondary-100 dark:bg-secondary-900/20 rounded-lg">
                <Eye className="h-6 w-6 text-secondary-600 dark:text-secondary-400" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {userGames.filter((g) => g.published).length}
                </p>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Publiés
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-accent-100 dark:bg-accent-900/20 rounded-lg">
                <Edit className="h-6 w-6 text-accent-600 dark:text-accent-400" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {userGames.filter((g) => !g.published).length}
                </p>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  En cours
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <Clock className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {Math.round(
                    userGames.reduce(
                      (acc, game) => acc + game.scenes.length,
                      0,
                    ) / Math.max(userGames.length, 1),
                  )}
                </p>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Moy. de scènes
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Games Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Vos jeux
            </h2>
            <button
              onClick={() => setShowCreateModal(true)}
              disabled={isCreatingGame}
              className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="h-4 w-4" />
              <span>{isCreatingGame ? "Création..." : "Nouveau jeu"}</span>
            </button>
          </div>

          {/* Search and Filter Controls */}
          <div className="flex flex-row items-center gap-4 mb-6">
            <input
              type="text"
              placeholder="Rechercher un jeu..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="flex-1 h-12 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <select
              value={publishFilter}
              onChange={e => setPublishFilter(e.target.value as any)}
              className="w-48 h-12 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">Tous les jeux</option>
              <option value="published">Publiés</option>
              <option value="unpublished">Non publiés</option>
            </select>
          </div>

          {filteredGames.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-gray-100 dark:bg-gray-700 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4">
                <Play className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Aucun jeu trouvé
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                {userGames.length === 0
                  ? "Créez votre premier jeu d'aventure en point-and-click."
                  : "Aucun jeu ne correspond à votre recherche ou filtre."}
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                disabled={isCreatingGame}
                className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreatingGame ? "Création..." : "Créer votre premier jeu"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGames.map((game) => (
                <div
                  key={game.id}
                  className="group bg-gray-50 dark:bg-gray-700 p-6 rounded-lg hover:shadow-md transition-all duration-200 border border-gray-100 dark:border-gray-600"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors truncate">
                        {game.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-300 text-sm mt-1 line-clamp-2">
                        {game.description || "Aucune description"}
                      </p>
                    </div>
                    <div className="flex items-center space-x-1 ml-2">
                      <button
                        onClick={() =>
                          handleTogglePublish(game.id, game.published)
                        }
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          game.published
                            ? "bg-secondary-100 text-secondary-800 dark:bg-secondary-900/20 dark:text-secondary-400"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400"
                        } hover:opacity-80 transition-opacity`}
                      >
                        {game.published ? "Publié" : "Brouillon"}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {profile?.role === 'admin' && (
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {game.creator?.username || 'Anonyme'}
                      </div>
                    )}
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {new Date(game.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center">
                      <Settings className="h-4 w-4 mr-1" />
                      {game.scenes.length} scènes
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => navigate(`/editor/${game.id}`)}
                      className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm"
                    >
                      <Edit className="h-4 w-4" />
                      <span>Modifier</span>
                    </button>
                    <button
                      onClick={() =>
                        navigate(`/play/${game.id}`, {
                          state: { from: "dashboard" },
                        })
                      }
                      className="flex items-center justify-center px-3 py-2 bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors"
                      title="Jouer au jeu"
                    >
                      <Play className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteGame(game.id, game.title)}
                      className="flex items-center justify-center px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                      title="Supprimer le jeu"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Game Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-bounce-in">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Créer un nouveau jeu
            </h3>
            <form onSubmit={handleCreateGame} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Titre du jeu *
                </label>
                <input
                  type="text"
                  required
                  value={newGameData.title}
                  onChange={(e) =>
                    setNewGameData((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Entrez le titre du jeu..."
                  disabled={isCreatingGame}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  maxLength={200} // added character limit
                  value={newGameData.description}
                  onChange={(e) =>
                    setNewGameData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={3}
                  placeholder="Décrivez votre jeu..."
                  disabled={isCreatingGame}
                />
                <div className="text-right text-sm text-gray-600 dark:text-gray-300">
                  {newGameData.description.length} / 200
                </div>
              </div>

              {localError && (
                <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
                  {localError}
                </div>
              )}

              <div className="flex items-center space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={isCreatingGame || !newGameData.title.trim()}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreatingGame ? "Création..." : "Créer le jeu"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setLocalError("");
                    setNewGameData({ title: "", description: "" });
                  }}
                  disabled={isCreatingGame}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors disabled:opacity-50"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {publishConfirmation && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div
            className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-bounce-in"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleConfirmPublish();
              } else if (e.key === "Escape") {
                setPublishConfirmation(null);
              }
            }}
            tabIndex={0}
            ref={(el) => el?.focus()}
          >
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                {publishConfirmation.currentStatus
                  ? "Dépublier le jeu"
                  : "Publier le jeu"}
              </h3>
            </div>

            <p className="text-gray-600 dark:text-gray-300 mb-6">
              {publishConfirmation.currentStatus
                ? "Êtes-vous sûr de vouloir dépublier ce jeu? Il ne sera plus visible aux autres utilisateurs."
                : "Êtes-vous sûr de vouloir publier ce jeu? Il sera visible à tous les utilisateurs."}
            </p>

            <div className="flex items-center space-x-3">
              <button
                onClick={handleConfirmPublish}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                {publishConfirmation.currentStatus ? "Dépublier" : "Publier"}
              </button>
              <button
                onClick={() => setPublishConfirmation(null)}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmation && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-bounce-in"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleConfirmDelete();
              } else if (e.key === "Escape") {
                setDeleteConfirmation(null);
              }
            }}
            tabIndex={0}
            ref={(el) => el?.focus()}
          >
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Supprimer le jeu
              </h3>
            </div>

            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Êtes-vous sûr de vouloir supprimer{" "}
              <span className="font-medium">{deleteConfirmation.title}</span>?
              Cette action ne peut pas être annulée et toutes les
              données du jeu seront perdues définitivement.
            </p>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleConfirmDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Supprimer le jeu
              </button>
              <button
                onClick={() => setDeleteConfirmation(null)}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
