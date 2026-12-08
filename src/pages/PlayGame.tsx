import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useGameStore } from "../stores/gameStore";
import { usePlayerStore } from "../stores/playerStore";
import { useAuthStore } from "../stores/authStore";
import { GameEngine } from "../components/Game/GameEngine";
import { LoadingScreen } from "../components/common/Feedback";
import type { Game } from "../types";

export const PlayGame: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { loadGame, clearError } = useGameStore();
  const { resetGameState } = usePlayerStore();
  const { profile } = useAuthStore();
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Where we came from decides where "exit" goes
  const isFromEditor = location.state?.from === "editor";
  const isFromDashboard = location.state?.from === "dashboard";
  const editorState = location.state?.editorState;

  useEffect(() => {
    window.scrollTo(0, 0);

    const loadGameData = async () => {
      if (!gameId) {
        navigate("/games");
        return;
      }

      try {
        setLoading(true);
        setError("");
        clearError();
        resetGameState();

        const foundGame = await loadGame(gameId);
        if (!foundGame) {
          setError("Jeu introuvable ou échec du chargement");
          return;
        }

        // Unpublished games are only playable by their creator, admins, or from the editor
        if (
          !foundGame.published &&
          foundGame.creatorId !== profile?.id &&
          profile?.role !== "admin" &&
          !isFromEditor
        ) {
          setError("Ce jeu n'est pas encore publié");
          return;
        }

        setGame(foundGame);
      } catch (error) {
        console.error("Error loading game:", error);
        setError("Échec du chargement du jeu. Veuillez réessayer.");
      } finally {
        setLoading(false);
      }
    };

    loadGameData();
  }, [
    gameId,
    profile?.id,
    profile?.role,
    isFromEditor,
    loadGame,
    clearError,
    resetGameState,
    navigate,
  ]);

  const handleExit = () => {
    resetGameState();
    if (isFromEditor) {
      navigate(`/editor/${gameId}`, { state: { editorState } });
    } else {
      navigate(isFromDashboard ? "/dashboard" : "/games");
    }
  };

  const backButton = (className: string) => (
    <button
      onClick={() => navigate(isFromDashboard ? "/dashboard" : "/games")}
      className={`px-4 py-2 text-white rounded-lg transition-colors ${className}`}
    >
      Retour aux {isFromDashboard ? "Tableau de bord" : "Jeux"}
    </button>
  );

  if (loading) {
    return <LoadingScreen message="Chargement des jeux..." dark />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="bg-red-900/20 p-6 rounded-lg mb-6">
            <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-400 text-lg mb-4">{error}</p>
            <div className="flex space-x-3 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Réessayer</span>
              </button>
              {backButton("bg-gray-600 hover:bg-gray-700")}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-white text-xl mb-4">Jeu introuvable</p>
          {backButton("bg-primary-600 hover:bg-primary-700")}
        </div>
      </div>
    );
  }

  return <GameEngine game={game} onExit={handleExit} />;
};
