import React, { useState, useCallback, useEffect } from 'react';
import { ArrowLeft, Package, MessageCircle, X } from 'lucide-react';
import { usePlayerStore } from '../../stores/playerStore';
import { useAuthStore } from '../../stores/authStore';
import { Game, Scene, InteractiveObject, InventoryItem } from '../../types';
import confetti from 'canvas-confetti';

interface GameEngineProps {
  game: Game;
  onExit: () => void;
}

export const GameEngine: React.FC<GameEngineProps> = ({ game, onExit }) => {
  const { profile } = useAuthStore();

  // Local state for the game session - no auto-save conflicts
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [gameState, setGameState] = useState<Record<string, any>>({});
  const [currentSceneId, setCurrentSceneId] = useState(game.scenes[0]?.id || '');
  const [showInventory, setShowInventory] = useState(false);
  const [dialog, setDialog] = useState<{ message: string; title: string } | null>(null);
  const [collectedObjects, setCollectedObjects] = useState<Set<string>>(new Set());
  const [gameInitialized, setGameInitialized] = useState(false);

  // Initialize game once when component mounts
  useEffect(() => {
    if (game.id && !gameInitialized) {
      console.log('Initializing game with empty inventory:', game.id);
      
      // Always start with empty inventory for a fresh game experience
      setInventory([]);
      setGameState({});
      setCollectedObjects(new Set());
      
      // Set the starting scene
      const startingSceneId = game.scenes[0]?.id || '';
      if (startingSceneId) {
        setCurrentSceneId(startingSceneId);
      }
      
      setGameInitialized(true);
      console.log('Game initialized with empty state');
    }
  }, [game.id, gameInitialized]);

  const currentScene = game.scenes.find(s => s.id === currentSceneId);

  // Local inventory management functions
  const addToInventory = useCallback((item: InventoryItem) => {
    if (!item || !item.id || !item.name) {
      console.warn('Invalid item passed to addToInventory:', item);
      return;
    }

    setInventory(currentInventory => {
      // Check if item already exists
      const exists = currentInventory.some(existingItem => 
        existingItem && existingItem.id === item.id
      );
      
      if (!exists) {
        const newItem = {
          id: item.id,
          name: item.name,
          description: item.description || '',
          icon: item.icon || '📦'
        };
        
        console.log('Adding item to inventory:', newItem);
        return [...currentInventory, newItem];
      }
      
      console.log('Item already exists in inventory:', item.id);
      return currentInventory; // No change if item already exists
    });
  }, []);

  const hasItem = useCallback((itemId: string) => {
    if (!itemId) return false;
    return inventory.some(item => item && item.id === itemId);
  }, [inventory]);

  const updateGameState = useCallback((key: string, value: any) => {
    if (!key) return;
    setGameState(current => ({ ...current, [key]: value }));
  }, []);

  const handleObjectClick = useCallback((obj: InteractiveObject) => {
    // Check if object was already collected
    if (obj.properties.actionType === 'collect' && collectedObjects.has(obj.id)) {
      setDialog({ 
        title: 'Already collected', 
        message: `You already collected: ${obj.properties.name}` 
      });
      return;
    }

    // Check conditions
    if (obj.conditions?.requiredItems) {
      const hasAllItems = obj.conditions.requiredItems.every(itemId => hasItem(itemId));
      if (!hasAllItems) {
        setDialog({
          title: 'Cannot interact',
          message: 'You need certain items to interact with this object.',
        });
        return;
      }
    }

    // Execute action
    switch (obj.properties.actionType) {
      case 'message':
        setDialog({
          title: obj.properties.name,
          message: obj.properties.dialogText || 'No message set.',
        });
        break;

      case 'collect':
        const itemId = obj.properties.collectibleId || obj.id;
        const itemName = obj.properties.name;
        
        // Double check if item is already in inventory
        if (hasItem(itemId)) {
          setDialog({ 
            title: 'Already collected', 
            message: `You already have: ${itemName}` 
          });
          return;
        }
        
        const item: InventoryItem = {
          id: itemId,
          name: itemName,
          description: obj.properties.description || '',
          icon: '📦',
        };
        
        // Add to inventory and mark as collected
        addToInventory(item);
        setCollectedObjects(prev => new Set([...prev, obj.id]));
        
        setDialog({
          title: 'Item collected!',
          message: `You found: ${itemName}`,
        });
        
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 }
        });
        break;

      case 'scene_change':
        if (obj.properties.targetSceneId) {
          const targetScene = game.scenes.find(s => s.id === obj.properties.targetSceneId);
          if (targetScene) {
            setCurrentSceneId(obj.properties.targetSceneId);
          } else {
            setDialog({
              title: 'Error',
              message: 'Target scene not found.',
            });
          }
        } else {
          setDialog({
            title: 'Error',
            message: 'No target scene specified.',
          });
        }
        break;

      case 'dialog':
        setDialog({
          title: obj.properties.name,
          message: obj.properties.dialogText || 'Hello! How can I help you?',
        });
        break;

      default:
        setDialog({
          title: obj.properties.name,
          message: 'This object doesn\'t have a configured action.',
        });
        break;
    }

    // Update game state
    updateGameState(`clicked_${obj.id}`, true);
  }, [hasItem, addToInventory, updateGameState, collectedObjects, game.scenes]);

  if (!currentScene) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-white text-xl mb-4">Game has no scenes!</p>
          <button
            onClick={onExit}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Exit Game
          </button>
        </div>
      </div>
    );
  }

  // Filter out any null/invalid items from inventory
  const validInventory = inventory.filter(item => item && item.id && item.name);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Game Header */}
      <div className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={onExit}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              title="Exit Game"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-bold text-white">{game.title}</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setShowInventory(!showInventory)}
              className="flex items-center space-x-2 px-3 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              <Package className="h-4 w-4" />
              <span>Inventory ({validInventory.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Game Area */}
      <div className="flex-1 flex">
        {/* Game Canvas */}
        <div className="flex-1 flex items-center justify-center p-4">
          <div
            className="relative bg-gray-800 rounded-lg shadow-2xl"
            style={{
              width: Math.min(currentScene.width, window.innerWidth - 100),
              height: Math.min(currentScene.height, window.innerHeight - 200),
              backgroundImage: currentScene.backgroundImage ? `url(${currentScene.backgroundImage})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* Interactive Objects */}
            {currentScene.interactiveObjects.map((obj) => {
              const isCollected = obj.properties.actionType === 'collect' && collectedObjects.has(obj.id);
              
              return (
                <button
                  key={obj.id}
                  className={`absolute transition-all hover:bg-primary-500/20 ${
                    obj.shape === 'circle' ? 'rounded-full' : 'rounded'
                  } cursor-pointer ${
                    isCollected ? 'opacity-30 pointer-events-none' : ''
                  }`}
                  style={{
                    left: obj.x,
                    top: obj.y,
                    width: obj.width,
                    height: obj.height,
                  }}
                  onClick={() => handleObjectClick(obj)}
                  title={isCollected ? `${obj.properties.name} (collected)` : obj.properties.name}
                  disabled={isCollected}
                />
              );
            })}
            
            {/* Scene Name */}
            <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-lg">
              {currentScene.name}
            </div>
          </div>
        </div>

        {/* Inventory Sidebar */}
        {showInventory && (
          <div className="w-80 bg-gray-800 border-l border-gray-700 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Inventory</h3>
              <button
                onClick={() => setShowInventory(false)}
                className="p-1 text-gray-400 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="space-y-2">
              {validInventory.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No items collected yet</p>
              ) : (
                validInventory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    <span className="text-2xl">{item.icon}</span>
                    <div>
                      <p className="text-white font-medium">{item.name}</p>
                      {item.description && (
                        <p className="text-gray-400 text-sm">{item.description}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Dialog Modal */}
      {dialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 animate-bounce-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {dialog.title}
              </h3>
              <button
                onClick={() => setDialog(null)}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <p className="text-gray-700 dark:text-gray-300 mb-6 leading-relaxed">
              {dialog.message}
            </p>
            
            <div className="flex justify-end">
              <button
                onClick={() => setDialog(null)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};