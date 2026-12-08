import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Edit,
  Play,
  Trash2,
  Eye,
  Settings,
  Calendar,
  Clock,
  User,
  type LucideIcon,
} from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { useGameStore } from "../stores/gameStore";
import { Modal } from "../components/common/Modal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ErrorBanner, LoadingScreen } from "../components/common/Feedback";

type PublishFilter = "all" | "published" | "unpublished";

const INPUT_CLASS =
  "w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent";

const StatCard: React.FC<{
  icon: LucideIcon;
  value: number;
  label: string;
  /** Background and text classes of the icon. */
  colors: string;
}> = ({ icon: Icon, value, label, colors }) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
    <div className="flex items-center">
      <div className={`p-3 rounded-lg ${colors}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div className="ml-4">
        <p className="text-2xl font-semibold text-gray-900 dark:text-white">
          {value}
        </p>
        <p className="text-gray-600 dark:text-gray-300 text-sm">{label}</p>
      </div>
    </div>
  </div>
);

const EMPTY_GAME = { title: "", description: "" };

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
  const [newGameData, setNewGameData] = useState(EMPTY_GAME);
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
  const [searchTerm, setSearchTerm] = useState("");
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("all");

  const isAdmin = profile?.role === "admin";

  const loadData = useCallback(async () => {
    if (!profile) return;
    clearError();
    setLocalError("");
    // Admins see every game, including unpublished ones; creators only their own
    if (profile.role === "admin") {
      await loadGames(undefined, { all: true });
    } else {
      await loadGames(profile.id);
    }
  }, [profile, loadGames, clearError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setLocalError("");
    setNewGameData(EMPTY_GAME);
  };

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
        closeCreateModal();
        navigate(`/editor/${game.id}`);
      } else {
        setLocalError("Échec de la création du jeu. Veuillez réessayer.");
      }
    } catch {
      setLocalError("Erreur de réseau. Veuillez vérifier votre connexion.");
    } finally {
      setIsCreatingGame(false);
    }
  };

  const handleRetry = async () => {
    await refreshSession();
    await loadData();
  };

  const handleConfirmPublish = async () => {
    if (!publishConfirmation) return;
    const { gameId, currentStatus } = publishConfirmation;
    setPublishConfirmation(null);
    clearError();
    setLocalError("");

    // updateGame also updates the games list in the store
    const success = await updateGame(gameId, { published: !currentStatus });
    if (!success) {
      setLocalError(
        `Échec de ${currentStatus ? "dépublication" : "publication"} du jeu. Veuillez réessayer.`,
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmation) return;
    const { gameId } = deleteConfirmation;
    setDeleteConfirmation(null);
    clearError();
    setLocalError("");
    const success = await deleteGame(gameId);
    if (!success) {
      setLocalError("Échec de la suppression du jeu. Veuillez réessayer.");
    }
  };

  const userGames = isAdmin
    ? games
    : games.filter((game) => game.creatorId === profile?.id);
  const publishedCount = userGames.filter((g) => g.published).length;
  const displayError = error || localError;

  const filteredGames = userGames.filter((game) => {
    const matchesSearch = game.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesFilter =
      publishFilter === "all" ||
      (publishFilter === "published") === game.published;
    return matchesSearch && matchesFilter;
  });

  if (isLoading) {
    return <LoadingScreen message="Chargement de vos jeux..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Tableau de bord de {profile?.username}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Bienvenue, {profile?.username}! Gérez vos jeux, créez-en de nouveaux
            et explorez vos statistiques.
          </p>
        </div>

        {displayError && (
          <ErrorBanner
            message={displayError}
            onRetry={handleRetry}
            className="mb-6"
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={Play}
            value={userGames.length}
            label="Nombre de jeux"
            colors="bg-primary-100 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400"
          />
          <StatCard
            icon={Eye}
            value={publishedCount}
            label="Publiés"
            colors="bg-secondary-100 dark:bg-secondary-900/20 text-secondary-600 dark:text-secondary-400"
          />
          <StatCard
            icon={Edit}
            value={userGames.length - publishedCount}
            label="En cours"
            colors="bg-accent-100 dark:bg-accent-900/20 text-accent-600 dark:text-accent-400"
          />
          <StatCard
            icon={Clock}
            value={Math.round(
              userGames.reduce((acc, game) => acc + game.scenes.length, 0) /
                Math.max(userGames.length, 1),
            )}
            label="Moy. de scènes"
            colors="bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400"
          />
        </div>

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

          <div className="flex flex-row items-center gap-4 mb-6">
            <input
              type="text"
              placeholder="Rechercher un jeu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`flex-1 h-12 ${INPUT_CLASS}`}
            />
            <select
              value={publishFilter}
              onChange={(e) => setPublishFilter(e.target.value as PublishFilter)}
              className={`!w-48 h-12 ${INPUT_CLASS}`}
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
                          setPublishConfirmation({
                            gameId: game.id,
                            currentStatus: game.published,
                          })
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
                    {isAdmin && (
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {game.creator?.username || "Anonyme"}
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
                      onClick={() =>
                        setDeleteConfirmation({
                          gameId: game.id,
                          title: game.title,
                        })
                      }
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

      {showCreateModal && (
        <Modal onClose={closeCreateModal}>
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
                  setNewGameData((prev) => ({ ...prev, title: e.target.value }))
                }
                className={INPUT_CLASS}
                placeholder="Entrez le titre du jeu..."
                disabled={isCreatingGame}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                maxLength={200}
                value={newGameData.description}
                onChange={(e) =>
                  setNewGameData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                className={INPUT_CLASS}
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
                onClick={closeCreateModal}
                disabled={isCreatingGame}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors disabled:opacity-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={!!publishConfirmation}
        variant="warning"
        title={
          publishConfirmation?.currentStatus
            ? "Dépublier le jeu"
            : "Publier le jeu"
        }
        message={
          publishConfirmation?.currentStatus
            ? "Êtes-vous sûr de vouloir dépublier ce jeu? Il ne sera plus visible aux autres utilisateurs."
            : "Êtes-vous sûr de vouloir publier ce jeu? Il sera visible à tous les utilisateurs."
        }
        confirmLabel={publishConfirmation?.currentStatus ? "Dépublier" : "Publier"}
        onConfirm={handleConfirmPublish}
        onCancel={() => setPublishConfirmation(null)}
      />

      <ConfirmDialog
        isOpen={!!deleteConfirmation}
        title="Supprimer le jeu"
        message={
          <>
            Êtes-vous sûr de vouloir supprimer{" "}
            <span className="font-medium">{deleteConfirmation?.title}</span>?
            Cette action ne peut pas être annulée et toutes les données du jeu
            seront perdues définitivement.
          </>
        }
        confirmLabel="Supprimer le jeu"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmation(null)}
      />
    </div>
  );
};
