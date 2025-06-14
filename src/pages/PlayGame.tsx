import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameStore } from '../stores/gameStore';
import { usePlayerStore } from '../stores/playerStore';
import { useAuthStore } from '../stores/authStore';
import { GameEngine } from '../components/Game/GameEngine';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { Game } from '../types';

export const PlayGame: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { loadGame, clearError } = useGameStore();
  const { startGame } = usePlayerStore();
  const { profile } = useAuthStore();
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadGameData = async () => {
      if (!gameId) {
        navigate('/games');
        return;
      }

      try {
        setLoading(true);
        setError('');
        clearError();
        
        const foundGame = await loadGame(gameId);
        
        if (!foundGame) {
          setError('Game not found or failed to load');
          setLoading(false);
          return;
        }

        // Check if game is published or user is the creator
        if (!foundGame.published && foundGame.creatorId !== profile?.id) {
          setError('This game is not published yet');
          setLoading(false);
          return;
        }

        // On démarre le jeu et on récupère la scène de départ
        const startingSceneId = await startGame(gameId, profile.id);
        
        // Initialiser le jeu avec la bonne scène
        const gameWithStartingScene = {
          ...foundGame,
          // Si une scène est sauvegardée, on l'utilise, sinon on prend la première
          initialSceneId: startingSceneId || foundGame.scenes[0]?.id || ''
        };

        setGame(gameWithStartingScene as any); // Le "as any" est pour gérer l'ajout de initialSceneId
        
      } catch (error) {
        console.error('Error loading game:', error);
        setError('Failed to load game. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadGameData();
  }, [gameId, profile?.id, loadGame, navigate, startGame, clearError]);

  const handleExit = () => {
    navigate('/games');
  };

  const handleRetry = () => {
    setError('');
    setLoading(true);
    // Trigger reload by changing a dependency
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-white">Loading game...</p>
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
                <span>Retry</span>
              </button>
              <button
                onClick={() => navigate('/games')}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Back to Games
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
          <p className="text-white text-xl mb-4">Game not found</p>
          <button
            onClick={() => navigate('/games')}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Back to Games
          </button>
        </div>
      </div>
    );
  }

  return <GameEngine game={game} onExit={handleExit} />;
};