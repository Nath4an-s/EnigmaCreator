import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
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
  const { saveProgress, loadProgress } = usePlayerStore();
  
  // Single source of truth for game session - completely isolated
  const [gameSession, setGameSession] = useState(() => ({
    inventory: [] as InventoryItem[],
    gameState: {} as Record<string, any>,
    collectedObjects: new Set<string>(),
    currentSceneId: game.scenes[0]?.id || '',
    initialized: false
  }));
  
  const [showInventory, setShowInventory] = useState(false);
  const [dialog, setDialog] = useState<{ message: string; title: string } | null>(null);
  
  // Use ref to prevent double initialization and track save state
  const initRef = useRef(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize game session ONCE - load saved progress if available
  useEffect(() => {
    if (!initRef.current && game.id && profile) {
      console.log('🎮 Initializing game session for:', game.title);
      
      const initializeGame = async () => {
        try {
          // Try to load existing progress
          const savedProgress = await loadProgress(game.id, profile.id);
          
          if (savedProgress) {
            console.log('📁 Loading saved progress:', savedProgress);
            setGameSession({
              inventory: savedProgress.inventory || [],
              gameState: savedProgress.gameState || {},
              collectedObjects: new Set(savedProgress.gameState?.collectedObjects || []),
              currentSceneId: savedProgress.currentSceneId || game.scenes[0]?.id || '',
              initialized: true
            });
          } else {
            console.log('🆕 Starting fresh game session');
            setGameSession({
              inventory: [],
              gameState: {},
              collectedObjects: new Set(),
              currentSceneId: game.scenes[0]?.id || '',
              initialized: true
            });
          }
        } catch (error) {
          console.error('❌ Error loading progress:', error);
          // Fallback to fresh session
          setGameSession({
            inventory: [],
            gameState: {},
            collectedObjects: new Set(),
            currentSceneId: game.scenes[0]?.id || '',
            initialized: true
          });
        }
      };
      
      initializeGame();
      initRef.current = true;
    }
  }, [game.id, game.title, game.scenes, profile, loadProgress]);

  // Memoize current scene
  const currentScene = useMemo(() => {
    return game.scenes.find(s => s.id === gameSession.currentSceneId) || null;
  }, [game.scenes, gameSession.currentSceneId]);

  // Debounced save function to prevent excessive saves
  const debouncedSave = useCallback(() => {
    if (!gameSession.initialized || !profile || !gameSession.currentSceneId) return;

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await saveProgress(
          game.id,
          profile.id,
          gameSession.currentSceneId,
          gameSession.inventory,
          {
            collectedObjects: Array.from(gameSession.collectedObjects),
            ...gameSession.gameState
          }
        );
        console.log('💾 Progress saved');
      } catch (error) {
        console.error('❌ Error saving progress:', error);
      }
    }, 1000); // Save after 1 second of inactivity
  }, [gameSession, profile, game.id, saveProgress]);

  // Trigger save when game state changes
  useEffect(() => {
    if (gameSession.initialized) {
      debouncedSave();
    }
  }, [gameSession.inventory, gameSession.collectedObjects, gameSession.currentSceneId, gameSession.gameState, debouncedSave]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Stable inventory management with atomic updates
  const addToInventory = useCallback((item: InventoryItem) => {
    if (!item?.id || !item?.name) {
      console.warn('❌ Invalid item:', item);
      return;
    }

    console.log('🎒 Adding item:', item.id, item.name);

    setGameSession(current => {
      // Check if item already exists
      const exists = current.inventory.some(existingItem => existingItem.id === item.id);
      
      if (exists) {
        console.log('⚠️ Item already exists:', item.id);
        return current; // Return unchanged state
      }
      
      const newItem: InventoryItem = {
        id: item.id,
        name: item.name,
        description: item.description || '',
        icon: item.icon || '📦'
      };
      
      console.log('✅ Item added successfully:', newItem.id);
      
      return {
        ...current,
        inventory: [...current.inventory, newItem]
      };
    });
  }, []);

  const hasItem = useCallback((itemId: string): boolean => {
    return gameSession.inventory.some(item => item.id === itemId);
  }, [gameSession.inventory]);

  const updateGameState = useCallback((key: string, value: any) => {
    setGameSession(current => ({
      ...current,
      gameState: { ...current.gameState, [key]: value }
    }));
  }, []);

  const markObjectAsCollected = useCallback((objectId: string) => {
    setGameSession(current => ({
      ...current,
      collectedObjects: new Set([...current.collectedObjects, objectId])
    }));
  }, []);

  // Object click handler with improved logic
  const handleObjectClick = useCallback((obj: InteractiveObject) => {
    console.log('🖱️ Object clicked:', obj.id, obj.properties.name);
    
    // Check if object was already collected
    if (obj.properties.actionType === 'collect' && gameSession.collectedObjects.has(obj.id)) {
      console.log('⚠️ Object already collected:', obj.id);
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

    // Execute action based on type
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
        
        // Double-check if item is already in inventory
        if (hasItem(itemId)) {
          console.log('⚠️ Item already in inventory:', itemId);
          setDialog({ 
            title: 'Already collected', 
            message: `You already have: ${itemName}` 
          });
          return;
        }
        
        console.log('🎁 Collecting item:', itemId, itemName);
        
        // Perform all updates in a single state update to prevent race conditions
        setGameSession(current => {
          // Double-check again within the state update
          const itemExists = current.inventory.some(existingItem => existingItem.id === itemId);
          const objectCollected = current.collectedObjects.has(obj.id);
          
          if (itemExists || objectCollected) {
            console.log('⚠️ Item or object already processed:', itemId, obj.id);
            return current;
          }
          
          const newItem: InventoryItem = {
            id: itemId,
            name: itemName,
            description: obj.properties.description || '',
            icon: '📦',
          };
          
          return {
            ...current,
            inventory: [...current.inventory, newItem],
            collectedObjects: new Set([...current.collectedObjects, obj.id]),
            gameState: { 
              ...current.gameState, 
              [`collected_${obj.id}`]: true,
              [`clicked_${obj.id}`]: true 
            }
          };
        });
        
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
            setGameSession(current => ({
              ...current,
              currentSceneId: obj.properties.targetSceneId!,
              gameState: { ...current.gameState, [`clicked_${obj.id}`]: true }
            }));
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
        updateGameState(`clicked_${obj.id}`, true);
        break;

      default:
        setDialog({
          title: obj.properties.name,
          message: 'This object doesn\'t have a configured action.',
        });
        updateGameState(`clicked_${obj.id}`, true);
        break;
    }
  }, [gameSession.collectedObjects, hasItem, game.scenes, updateGameState]);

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
              <span>Inventory ({gameSession.inventory.length})</span>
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
              const isCollected = obj.properties.actionType === 'collect' && gameSession.collectedObjects.has(obj.id);
              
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
              {gameSession.inventory.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No items collected yet</p>
              ) : (
                gameSession.inventory.map((item) => (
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