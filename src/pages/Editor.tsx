import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Eye, Layers, Settings, Image, AlertCircle } from 'lucide-react';
import { useGameStore } from '../stores/gameStore';
import { useAuthStore } from '../stores/authStore';
import { SceneEditor } from '../components/Editor/SceneEditor';

export const Editor: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { profile } = useAuthStore();
  const { currentGame, currentScene, loadGame, createScene, setCurrentScene, updateGame, publishGame, isLoading } = useGameStore();
  const [showCreateSceneModal, setShowCreateSceneModal] = useState(false);
  const [newSceneData, setNewSceneData] = useState({ name: '', backgroundImage: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    const loadGameData = async () => {
      if (gameId) {
        const game = await loadGame(gameId);
        if (!game) {
          navigate('/dashboard');
          return;
        }
        
        if (game.creatorId !== profile?.id) {
          navigate('/dashboard');
          return;
        }
      }
    };

    loadGameData();
  }, [gameId, loadGame, navigate, profile]);

  const handleCreateScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameId || !newSceneData.name.trim()) return;

    setError('');
    const scene = await createScene(gameId, newSceneData.name.trim(), newSceneData.backgroundImage);
    
    if (scene) {
      setCurrentScene(scene);
      setNewSceneData({ name: '', backgroundImage: '' });
      setShowCreateSceneModal(false);
    } else {
      setError('Failed to create scene. Please try again.');
    }
  };

  const handlePublish = async () => {
    if (!currentGame) return;
    
    if (currentGame.scenes.length === 0) {
      alert('Your game needs at least one scene before publishing.');
      return;
    }

    const success = await publishGame(currentGame.id);
    if (success) {
      alert('Game published successfully!');
    } else {
      setError('Failed to publish game. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading game...</p>
        </div>
      </div>
    );
  }

  if (!currentGame) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">Game not found</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                {currentGame.title}
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {currentGame.published ? 'Published' : 'Draft'} • {currentGame.scenes.length} scenes
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigate(`/play/${currentGame.id}`)}
              className="flex items-center space-x-1 px-3 py-2 text-secondary-600 dark:text-secondary-400 hover:bg-secondary-50 dark:hover:bg-secondary-900/20 rounded-lg transition-colors"
            >
              <Eye className="h-4 w-4" />
              <span>Test Play</span>
            </button>
            <button
              onClick={handlePublish}
              className="flex items-center space-x-1 px-4 py-2 bg-accent-600 text-white rounded-lg hover:bg-accent-700 transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>{currentGame.published ? 'Update' : 'Publish'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-center space-x-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="flex-1 flex">
        {/* Sidebar */}
        <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
          {/* Scenes Panel */}
          <div className="flex-1 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-white flex items-center">
                <Layers className="h-4 w-4 mr-2" />
                Scenes
              </h3>
              <button
                onClick={() => setShowCreateSceneModal(true)}
                className="p-1 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            
            <div className="space-y-2">
              {currentGame.scenes.length === 0 ? (
                <div className="text-center py-8">
                  <Image className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
                    No scenes yet
                  </p>
                  <button
                    onClick={() => setShowCreateSceneModal(true)}
                    className="text-primary-600 dark:text-primary-400 hover:underline text-sm"
                  >
                    Create your first scene
                  </button>
                </div>
              ) : (
                currentGame.scenes.map((scene) => (
                  <button
                    key={scene.id}
                    onClick={() => setCurrentScene(scene)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      currentScene?.id === scene.id
                        ? 'bg-primary-100 dark:bg-primary-900/20 text-primary-900 dark:text-primary-100'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <div className="font-medium">{scene.name}</div>
                    <div className="text-sm opacity-75">
                      {scene.interactiveObjects.length} objects
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Game Settings */}
          <div className="border-t border-gray-200 dark:border-gray-700 p-4">
            <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center">
              <Settings className="h-4 w-4 mr-2" />
              Game Settings
            </h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={currentGame.title}
                  onChange={(e) => updateGame(currentGame.id, { title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={currentGame.description}
                  onChange={(e) => updateGame(currentGame.id, { description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={3}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Main Editor Area */}
        <div className="flex-1 flex flex-col">
          {currentScene ? (
            <SceneEditor sceneId={currentScene.id} />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Image className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No Scene Selected
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Create or select a scene to start editing your game.
                </p>
                <button
                  onClick={() => setShowCreateSceneModal(true)}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Create Scene
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Scene Modal */}
      {showCreateSceneModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-bounce-in">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Create New Scene
            </h3>
            <form onSubmit={handleCreateScene} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Scene Name *
                </label>
                <input
                  type="text"
                  required
                  value={newSceneData.name}
                  onChange={(e) => setNewSceneData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter scene name..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Background Image URL
                </label>
                <input
                  type="url"
                  value={newSceneData.backgroundImage}
                  onChange={(e) => setNewSceneData(prev => ({ ...prev, backgroundImage: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="https://example.com/background.jpg"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Or leave empty for a plain background
                </p>
              </div>
              <div className="flex items-center space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Create Scene
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateSceneModal(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};