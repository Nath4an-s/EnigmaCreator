import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameStore } from '../stores/gameStore';
import { usePlayerStore } from '../stores/playerStore';
import { useAuthStore } from '../stores/authStore';
import { GameEngine } from '../components/Game/GameEngine';

export const PlayGame: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { loadGame } = useGameStore();
  const { startGame } = usePlayerStore();
  const { profile } = useAuthStore();
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGameData = async () => {
      if (!gameId) {
        navigate('/games');
        return;
      }

      try {
        setLoading(true);
        const foundGame = await loadGame(gameId);
        
        if (!foundGame) {
          navigate('/games');
          return;
        }

        setGame(foundGame);

        // Initialize player state
        if (profile) {
          await startGame(gameId, profile.id);
        }
      } catch (error) {
        console.error('Error loading game:', error);
        navigate('/games');
      } finally {
        setLoading(false);
      }
    };

    loadGameData();
  }, [gameId, loadGame, navigate, startGame, profile]);

  const handleExit = () => {
    navigate('/games');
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