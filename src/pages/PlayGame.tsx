import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useGameStore } from "../stores/gameStore";
import { usePlayerStore } from "../stores/playerStore";
import { useAuthStore } from "../stores/authStore";
import { GameEngine } from "../components/Game/GameEngine";
import { AlertCircle, RefreshCw } from "lucide-react";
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
  const [currentSceneId, setCurrentSceneId] = useState<string | null>(null);

  // Determine if we're coming from editor or games
  const isFromEditor = location.state?.from === "editor";
  const isFromDashboard = location.state?.from === "dashboard";
  const editorState = location.state?.editorState;

  useEffect(() => {
    // Scroll to top when component mounts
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

        // Always reset game state for fresh start
        resetGameState();

        const foundGame = await loadGame(gameId);

        if (!foundGame) {
          setError("Jeu introuvable ou échec du chargement");
          setLoading(false);
          return;
        }

        // Check if game is published or user is the creator
        if (
          !foundGame.published &&
          foundGame.creatorId !== profile?.id &&
          profile?.role !== 'admin' &&
          location.state?.from !== "editor"
        ) {
          setError("Ce jeu n'est pas encore publié");
          setLoading(false);
          return;
        }

        setGame(foundGame);
        setLoading(false);
      } catch (error) {
        console.error("Error loading game:", error);
        setError("Échec du chargement du jeu. Veuillez réessayer.");
        setLoading(false);
      }
    };

    loadGameData();
  }, [gameId, profile?.id, loadGame, clearError, resetGameState, navigate]);

  useEffect(() => {
    if (game) {
      // On récupère la scène de départ (preview ou première scène)
      const startSceneId =
        location.state?.startSceneId || game.scenes[0]?.id || null;
      setCurrentSceneId(startSceneId);
    }
  }, [game, location.state]);

  const handleExit = () => {
    resetGameState();
    // Navigate back based on where we came from
    if (isFromEditor) {
      navigate(`/editor/${gameId}`, {
        state: { editorState },
      });
    } else if (isFromDashboard) {
      navigate("/dashboard");
    } else {
      navigate("/games");
    }
  };

  const handleRetry = () => {
    setError("");
    setLoading(true);
    // Trigger reload by changing a dependency
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-white">Chargement des jeux...</p>
        </div>
      </div>
    );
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
                onClick={handleRetry}
                className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Réessayer</span>
              </button>
              <button
                onClick={() =>
                  isFromDashboard ? navigate("/dashboard") : navigate("/games")
                }
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Retour aux {isFromDashboard ? "Tableau de bord" : "Jeux"}
              </button>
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
          <button
            onClick={() =>
              isFromDashboard ? navigate("/dashboard") : navigate("/games")
            }
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Retour aux {isFromDashboard ? "Tableau de bord" : "Jeux"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <GameEngine
      game={game}
      onExit={handleExit}
      onSceneChange={setCurrentSceneId}
    />
  );
};
