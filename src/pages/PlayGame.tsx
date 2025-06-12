import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameStore } from '../stores/gameStore';
import { usePlayerStore } from '../stores/playerStore';
import { useAuthStore } from '../stores/authStore';
import { GameEngine } from '../components/Game/GameEngine';

export const PlayGame: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { games } = useGameStore();
  const { startGame } = usePlayerStore();
  const { user } = useAuthStore();
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadGame = async () => {
      if (!gameId) {
        navigate('/games');
        return;
      }

      // Find the specific game
      const foundGame = games.find(g => g.id === gameId);
      if (!foundGame) {
        // If not found in current games, try loading from localStorage
        const savedGames = localStorage.getItem('enigma_games');
        if (savedGames) {
          const allGames = JSON.parse(savedGames);
          const gameFromStorage = allGames.find(g => g.id === gameId);
          if (gameFromStorage) {
            setGame(gameFromStorage);
          } else {
            navigate('/games');
            return;
          }
        } else {
          navigate('/games');
          return;
        }
      } else {
        setGame(foundGame);
      }

      // Initialize player state
      if (user) {
        startGame(gameId, user.id);
      }

      setLoading(false);
    };

    loadGame();
  }, [gameId, games, navigate, startGame, user]);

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