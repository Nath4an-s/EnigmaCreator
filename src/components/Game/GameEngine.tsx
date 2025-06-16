import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ArrowLeft, Package, MessageCircle, X, Key, Lock, Maximize2, Minimize2 } from 'lucide-react';
import { usePlayerStore } from '../../stores/playerStore';
import { useAuthStore } from '../../stores/authStore';
import { Game, Scene, InteractiveObject, InventoryItem } from '../../types';
import confetti from 'canvas-confetti';

interface GameEngineProps {
  game: Game;
  onExit: () => void;
}

export const GameEngine: React.FC<GameEngineProps> = ({ game, onExit }) => {
  const { 
    inventory, 
    addToInventory, 
    removeFromInventory,
    hasItem, 
    addClickedObject,
    hasClickedObject,
    setSwitchState,
    getSwitchState,
    updateSequenceProgress,
    getSequenceProgress,
    resetSequence,
    setCustomFlag,
    getCustomFlag,
    startGame, 
    resetGameState 
  } = usePlayerStore();
  const { profile } = useAuthStore();
  const [currentSceneId, setCurrentSceneId] = useState(game.scenes[0]?.id || '');
  const [sceneHistory, setSceneHistory] = useState<string[]>([]);
  const [showInventory, setShowInventory] = useState(false);
  const [dialog, setDialog] = useState<{ message: string; title: string } | null>(null);
  const [passwordDialog, setPasswordDialog] = useState<{ 
    object: InteractiveObject; 
    prompt: string; 
  } | null>(null);
  const [useItemDialog, setUseItemDialog] = useState<{ 
    object: InteractiveObject; 
  } | null>(null);
  const [collectedObjects, setCollectedObjects] = useState<Set<string>>(new Set());
  const [soundMuted, setSoundMuted] = useState(false);
  const [soundVolume, setSoundVolume] = useState(0.5);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const gameContainerRef = useRef<HTMLDivElement>(null);

  const currentScene = game.scenes.find(s => s.id === currentSceneId);

  // Initialize fresh game session
  useEffect(() => {
    console.log('🎮 Initializing fresh game session for:', game.title);
    startGame(game.id);
    setCurrentSceneId(game.scenes[0]?.id || '');
    setSceneHistory([]);
    setCollectedObjects(new Set());
  }, [game.id, game.title, startGame]);

  // Clean up on exit
  useEffect(() => {
    return () => {
      resetGameState();
    };
  }, [resetGameState]);

  // Sound playing function with better error handling
  const playSound = useCallback((soundUrl: string) => {
    if (soundMuted || !soundUrl) return;
    
    try {
      const audio = new Audio();
      audio.volume = soundVolume;
      audio.src = soundUrl;
      
      // Don't wait for the promise to resolve to avoid blocking
      audio.play().catch(error => {
        // Silently handle audio errors to prevent console spam
        console.debug('Audio playback failed (this is normal for some URLs):', error.message);
      });
    } catch (error) {
      // Silently handle audio creation errors
      console.debug('Audio creation failed:', error);
    }
  }, [soundMuted, soundVolume]);

  const checkConditions = useCallback((obj: InteractiveObject): boolean => {
    const { enableConditions } = obj.properties;
    if (!enableConditions) return true;

    // Check required items
    if (enableConditions.requiredItems?.length) {
      const hasAllItems = enableConditions.requiredItems.every(itemId => hasItem(itemId));
      if (!hasAllItems) return false;
    }

    // Check required clicks
    if (enableConditions.requiredClicks?.length) {
      const hasAllClicks = enableConditions.requiredClicks.every(objectId => hasClickedObject(objectId));
      if (!hasAllClicks) return false;
    }

    // Check required switches - FIXED: Check if switch state is true
    if (enableConditions.requiredSwitches?.length) {
      const hasAllSwitches = enableConditions.requiredSwitches.every(switchId => {
        const switchState = getSwitchState(switchId);
        console.log(`🔌 Checking switch ${switchId}: ${switchState}`);
        return switchState === true;
      });
      if (!hasAllSwitches) return false;
    }

    return true;
  }, [hasItem, hasClickedObject, getSwitchState]);

  const applyObjectEffects = useCallback((obj: InteractiveObject) => {
    // Apply switch effects to other objects
    if (obj.properties.affectedObjects?.length) {
      obj.properties.affectedObjects.forEach(effect => {
        const targetScene = game.scenes.find(s => s.id === effect.sceneId);
        if (targetScene) {
          const targetObject = targetScene.interactiveObjects.find(o => o.id === effect.objectId);
          if (targetObject) {
            // Store the effect in game state for persistence across scenes
            setCustomFlag(`object_${effect.objectId}_${effect.action}`, true);
          }
        }
      });
    }
  }, [game.scenes, setCustomFlag]);

  const handlePasswordSubmit = useCallback((password: string, obj: InteractiveObject) => {
    if (password === obj.properties.password) {
      // Play success sound
      if (obj.properties.successSound) {
        playSound(obj.properties.successSound);
      }
      
      setDialog({
        title: 'Succès!',
        message: obj.properties.successMessage || 'Mot de passe correct!',
      });
      
      // Execute the object's main action
      addClickedObject(obj.id);
      applyObjectEffects(obj);
      
      if (obj.properties.targetSceneId) {
        setCurrentSceneId(obj.properties.targetSceneId);
      }
      
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 }
      });
    } else {
      // Play error sound
      if (obj.properties.errorSound) {
        playSound(obj.properties.errorSound);
      }
      
      setDialog({
        title: 'Échec',
        message: obj.properties.failureMessage || 'Mot de passe incorrect.',
      });
    }
    setPasswordDialog(null);
  }, [addClickedObject, applyObjectEffects, playSound]);

  const handleUseItem = useCallback((itemId: string, obj: InteractiveObject) => {
    if (itemId === obj.properties.requiredItem) {
      // Consume item if specified
      if (obj.properties.consumeItem) {
        removeFromInventory(itemId);
      }
      
      // Play success sound
      if (obj.properties.successSound) {
        playSound(obj.properties.successSound);
      }
      
      setDialog({
        title: 'Succès!',
        message: obj.properties.useItemMessage || `Vous avez utilisé ${itemId} avec succès!`,
      });
      
      addClickedObject(obj.id);
      applyObjectEffects(obj);
      
      if (obj.properties.targetSceneId) {
        setCurrentSceneId(obj.properties.targetSceneId);
      }
      
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 }
      });
    } else {
      // Play error sound
      if (obj.properties.errorSound) {
        playSound(obj.properties.errorSound);
      }
      
      setDialog({
        title: 'Impossible',
        message: 'Cet objet ne peut pas être utilisé ici.',
      });
    }
    setUseItemDialog(null);
  }, [removeFromInventory, addClickedObject, applyObjectEffects, playSound]);

  const handleSequenceClick = useCallback((obj: InteractiveObject) => {
    const { sequenceId, sequencePosition, sequenceResetOnError } = obj.properties;
    if (!sequenceId || sequencePosition === undefined) return;

    const currentProgress = getSequenceProgress(sequenceId);
    
    if (sequencePosition === currentProgress + 1) {
      // Correct next step
      updateSequenceProgress(sequenceId, sequencePosition);
      addClickedObject(obj.id);
      
      // Check if sequence is complete
      const allSequenceObjects = currentScene?.interactiveObjects.filter(
        o => o.properties.sequenceId === sequenceId
      ) || [];
      const maxPosition = Math.max(...allSequenceObjects.map(o => o.properties.sequencePosition || 0));
      
      if (sequencePosition === maxPosition) {
        // Play success sound
        if (obj.properties.successSound) {
          playSound(obj.properties.successSound);
        }
        
        setDialog({
          title: 'Séquence complète!',
          message: 'Vous avez résolu l\'énigme!',
        });
        applyObjectEffects(obj);
        
        if (obj.properties.targetSceneId) {
          setCurrentSceneId(obj.properties.targetSceneId);
        }
        
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      } else {
        setDialog({
          title: 'Bon!',
          message: `Étape ${sequencePosition} complétée.`,
        });
      }
    } else {
      // Wrong step - play error sound
      if (obj.properties.errorSound) {
        playSound(obj.properties.errorSound);
      }
      
      if (sequenceResetOnError) {
        resetSequence(sequenceId);
        setDialog({
          title: 'Erreur',
          message: 'Séquence incorrecte. Recommencez depuis le début.',
        });
      } else {
        setDialog({
          title: 'Erreur',
          message: 'Ce n\'est pas le bon ordre.',
        });
      }
    }
  }, [getSequenceProgress, updateSequenceProgress, addClickedObject, resetSequence, applyObjectEffects, currentScene, playSound]);

  const handleObjectClick = useCallback((obj: InteractiveObject) => {
    console.log('🖱️ Object clicked:', obj.id, obj.properties.name);
    
    // Play click sound first (if available)
    if (obj.properties.clickSound) {
      playSound(obj.properties.clickSound);
    }
    
    // FIXED: Check conditions properly - if object is hidden and conditions not met, don't respond
    if (obj.properties.isHidden && !checkConditions(obj)) {
      console.log('🙈 Object is hidden and conditions not met');
      return; // Object is hidden, don't respond to clicks
    }
    
    // FIXED: Pour non-hidden objects, always check conditions before allowing action
    if (!checkConditions(obj)) {
      console.log('❌ Conditions not met for object:', obj.id);
      setDialog({
        title: 'Conditions non remplies',
        message: obj.properties.enableConditions?.failMessage || 'Vous devez accomplir certaines actions avant de pouvoir utiliser cet élément.',
      });
      return;
    }
    
    // Check if object was already collected
    if (obj.properties.actionType === 'collect' && collectedObjects.has(obj.id)) {
      console.log('⚠️ Object already collected:', obj.id);
      setDialog({ 
        title: 'Déjà collecté', 
        message: `Vous avez déjà collecté: ${obj.properties.name}` 
      });
      return;
    }

    // Execute action based on type
    switch (obj.properties.actionType) {
      case 'password':
        setPasswordDialog({
          object: obj,
          prompt: obj.properties.passwordPrompt || 'Entrez le mot de passe:',
        });
        break;

      case 'use_item':
        if (obj.properties.requiredItem && hasItem(obj.properties.requiredItem)) {
          setUseItemDialog({ object: obj });
        } else {
          setDialog({
            title: 'Objet requis',
            message: `Vous avez besoin de: ${obj.properties.requiredItem}`,
          });
        }
        break;

      case 'sequence':
        handleSequenceClick(obj);
        break;

      case 'switch':
        // FIXED: Use object ID directly as switch ID instead of separate switchId property
        const newState = !getSwitchState(obj.id);
        setSwitchState(obj.id, newState);
        addClickedObject(obj.id);
        applyObjectEffects(obj);
        
        // Play success sound for switch activation
        if (obj.properties.successSound) {
          playSound(obj.properties.successSound);
        }
        
        console.log(`🔌 Switch ${obj.id} set to: ${newState}`);
        
        setDialog({
          title: obj.properties.name,
          message: `Interrupteur ${newState ? 'activé' : 'désactivé'}.`,
        });
        break;

      case 'message':
        setDialog({
          title: obj.properties.name,
          message: obj.properties.dialogText || 'Aucun message défini.',
        });
        addClickedObject(obj.id);
        break;

      case 'collect':
        const itemId = obj.properties.collectibleId || obj.id;
        const itemName = obj.properties.name;
        
        if (collectedObjects.has(obj.id)) {
          console.log('⚠️ Object already collected:', obj.id);
          return;
        }
        
        const newItem: InventoryItem = {
          id: itemId,
          name: itemName,
          description: obj.properties.description || '',
          icon: '📦',
          sprite: obj.properties.sprite, // Ajout du sprite à l'objet d'inventaire
          spriteScale: obj.properties.spriteScale || 1, // Ajout de l'échelle du sprite
        };
        
        console.log('✅ Collecting item:', newItem);
        addToInventory(newItem);
        setCollectedObjects(prev => new Set([...prev, obj.id]));
        addClickedObject(obj.id);
        
        // Play collect sound
        if (obj.properties.collectSound) {
          playSound(obj.properties.collectSound);
        }
        
        setDialog({
          title: 'Objet collecté!',
          message: `Vous avez trouvé: ${itemName}`,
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
            handleSceneChange(obj.properties.targetSceneId);
            addClickedObject(obj.id);
          } else {
            setDialog({
              title: 'Erreur',
              message: 'Scène cible introuvable.',
            });
          }
        } else {
          setDialog({
            title: 'Erreur',
            message: 'Aucune scène cible spécifiée.',
          });
        }
        break;

      case 'dialog':
        setDialog({
          title: obj.properties.name,
          message: obj.properties.dialogText || 'Bonjour! Comment puis-je vous aider?',
        });
        addClickedObject(obj.id);
        break;

      default:
        setDialog({
          title: obj.properties.name,
          message: 'Cet objet n\'a pas d\'action configurée.',
        });
        addClickedObject(obj.id);
        break;
    }
  }, [collectedObjects, checkConditions, hasItem, addToInventory, addClickedObject, applyObjectEffects, handleSequenceClick, getSwitchState, setSwitchState, game.scenes, playSound]);

  const handleExit = () => {
    resetGameState();
    onExit();
  };

  const isObjectVisible = useCallback((obj: InteractiveObject): boolean => {
    // Check if object is affected by switches from other scenes
    const hideEffect = getCustomFlag(`object_${obj.id}_hide`);
    const showEffect = getCustomFlag(`object_${obj.id}_show`);
    
    if (hideEffect) return false;
    if (showEffect) return true;
    
    // Check if object is hidden by conditions
    if (obj.properties.isHidden && !checkConditions(obj)) {
      return false;
    }
    
    return true;
  }, [getCustomFlag, checkConditions]);

  /*const isObjectEnabled = useCallback((obj: InteractiveObject): boolean => {
    // Check if object is affected by switches from other scenes
    const disableEffect = getCustomFlag(`object_${obj.id}_disable`);
    const enableEffect = getCustomFlag(`object_${obj.id}_enable`);
    
    if (disableEffect) return false;
    if (enableEffect) return true;
    
    // REMOVED: isDisabled check since we removed this parameter
    // Objects are always enabled unless affected by switches
    
    return true;
  }, [getCustomFlag]);
  */

  // Pour la modale de mot de passe
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && passwordDialog) {
        setPasswordDialog(null);
      }
    };
    
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [passwordDialog]);

  // Pour la modale d'utilisation d'objets
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useItemDialog) {
        setUseItemDialog(null);
      }
    };
    
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [useItemDialog]);

  // Pour la modale de dialogue
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dialog) {
        setDialog(null);
      }
    };
    
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [dialog]);

  const handleSceneChange = (newSceneId: string) => {
    setSceneHistory(prev => [...prev, currentSceneId]);
    setCurrentSceneId(newSceneId);
  };

  const handleGoBack = () => {
    if (sceneHistory.length > 0) {
      const previousSceneId = sceneHistory[sceneHistory.length - 1];
      setSceneHistory(prev => prev.slice(0, -1));
      setCurrentSceneId(previousSceneId);
    }
  };

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      gameContainerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  if (!currentScene) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-white text-xl mb-4">Le jeu n'a pas de scènes!</p>
          <button
            onClick={handleExit}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Quitter le jeu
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
              onClick={handleExit}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              title="Quitter le jeu"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-bold text-white">{game.title}</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSoundMuted(!soundMuted)}
              className={`p-2 rounded-lg transition-colors ${
                soundMuted 
                  ? 'text-red-400 hover:bg-red-900/20' 
                  : 'text-green-400 hover:bg-green-900/20'
              }`}
              title={soundMuted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {soundMuted ? '🔇' : '🔊'}
            </button>
            <button
              onClick={() => setShowInventory(!showInventory)}
              className="flex items-center space-x-2 px-3 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              <Package className="h-4 w-4" />
              <span>Inventaire ({inventory.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Game Area */}
      <div className="flex-1 flex">
        {/* Game Canvas */}
        <div className="flex-1 flex items-center justify-center p-4">
          <div
            ref={gameContainerRef}
            className="relative bg-gray-800 rounded-lg shadow-2xl"
            style={{
              width: isFullscreen ? '100vw' : Math.min(currentScene.width, window.innerWidth - 100),
              height: isFullscreen ? '100vh' : Math.min(currentScene.height, window.innerHeight - 200),
              backgroundImage: currentScene.backgroundImage ? `url(${currentScene.backgroundImage})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              position: isFullscreen ? 'fixed' : 'relative',
              top: isFullscreen ? 0 : 'auto',
              left: isFullscreen ? 0 : 'auto',
              zIndex: isFullscreen ? 9999 : 'auto',
              borderRadius: isFullscreen ? 0 : '0.5rem',
            }}
          >
            {/* Interactive Objects */}
            {currentScene.interactiveObjects.map((obj) => {
              const isVisible = isObjectVisible(obj);
              if (!isVisible) return null;
              const isCollected = collectedObjects.has(obj.id);
              return (
                <div
                  key={obj.id}
                  className={`absolute transition-all cursor-pointer ${
                    obj.shape === 'circle' ? 'rounded-full overflow-hidden' : 'rounded overflow-hidden'
                  }`}
                  style={{
                    left: isFullscreen ? `${(obj.x / currentScene.width) * 100}%` : obj.x,
                    top: isFullscreen ? `${(obj.y / currentScene.height) * 100}%` : obj.y,
                    width: isFullscreen ? `${(obj.width / currentScene.width) * 100}%` : obj.width,
                    height: isFullscreen ? `${(obj.height / currentScene.height) * 100}%` : obj.height,
                    background: obj.properties.sprite ? 'transparent' : 'transparent',
                    opacity: isCollected ? 0.5 : 1,
                  }}
                  onClick={() => handleObjectClick(obj)}
                >
                  {obj.properties.sprite && (
                    <img
                      src={obj.properties.sprite}
                      alt=""
                      className="w-full h-full object-cover"
                      style={{
                        transform: obj.properties.spriteScale ? `scale(${obj.properties.spriteScale})` : undefined,
                        transformOrigin: 'center',
                      }}
                    />
                  )}
                </div>
              );
            })}
            
            {/* Scene Name */}
            <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-lg">
              {currentScene.name}
            </div>

            {/* Back Button */}
            {sceneHistory.length > 0 && (
              <button
                onClick={handleGoBack}
                className="absolute bottom-4 left-4 flex items-center space-x-2 px-4 py-2 bg-black/50 text-white rounded-lg hover:bg-black/70 transition-colors"
                title="Retour à la scène précédente"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Retour</span>
              </button>
            )}

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              className="absolute top-4 right-4 flex items-center space-x-2 px-4 py-2 bg-black/50 text-white rounded-lg hover:bg-black/70 transition-colors"
              title={isFullscreen ? "Quitter le mode plein écran" : "Mode plein écran"}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            {/* Dialog Modal (déplacé ici) */}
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

            {/* Password Dialog (déplacé ici) */}
            {passwordDialog && (
              <PasswordModal
                prompt={passwordDialog.prompt}
                onSubmit={(password) => handlePasswordSubmit(password, passwordDialog.object)}
                onCancel={() => setPasswordDialog(null)}
              />
            )}

            {/* Use Item Dialog (déplacé ici) */}
            {useItemDialog && (
              <UseItemModal
                object={useItemDialog.object}
                inventory={inventory}
                onUseItem={(itemId) => handleUseItem(itemId, useItemDialog.object)}
                onCancel={() => setUseItemDialog(null)}
              />
            )}
          </div>
        </div>

        {/* Inventory Sidebar */}
        {showInventory && (
          <div className="w-80 bg-gray-800 border-l border-gray-700 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Inventaire</h3>
              <button
                onClick={() => setShowInventory(false)}
                className="p-1 text-gray-400 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="space-y-2">
              {inventory.length === 0 ? (
                <p className="text-gray-400 text-center py-8">Aucun objet collecté</p>
              ) : (
                inventory.map((item, index) => (
                  <div
                    key={`${item.id}-${index}`}
                    className="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    {item.sprite ? (
                      <div 
                        className="w-10 h-10 flex-shrink-0 rounded overflow-hidden bg-gray-600"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <img
                          src={item.sprite}
                          alt=""
                          className="object-contain w-full h-full"
                          style={{
                            transform: item.spriteScale ? `scale(${item.spriteScale})` : undefined
                          }}
                        />
                      </div>
                    ) : (
                      <span className="text-2xl">{item.icon}</span>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">{item.name}</p>
                      {item.description && (
                        <p className="text-gray-400 text-sm truncate">{item.description}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Password Modal Component
interface PasswordModalProps {
  prompt: string;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}

const PasswordModal: React.FC<PasswordModalProps> = ({ prompt, onSubmit, onCancel }) => {
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(password);
    setPassword('');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 animate-bounce-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
            <Lock className="h-5 w-5 mr-2" />
            Mot de passe requis
          </h3>
          <button
            onClick={onCancel}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <p className="text-gray-700 dark:text-gray-300 mb-4">
          {prompt}
        </p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="Entrez le mot de passe..."
            autoFocus
          />
          
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Valider
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Use Item Modal Component
interface UseItemModalProps {
  object: InteractiveObject;
  inventory: InventoryItem[];
  onUseItem: (itemId: string) => void;
  onCancel: () => void;
}

const UseItemModal: React.FC<UseItemModalProps> = ({ object, inventory, onUseItem, onCancel }) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 animate-bounce-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
            <Key className="h-5 w-5 mr-2" />
            Utiliser un objet
          </h3>
          <button
            onClick={onCancel}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <p className="text-gray-700 dark:text-gray-300 mb-4">
          Choisissez un objet à utiliser avec: {object.properties.name}
        </p>
        
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {inventory.map((item) => (
            <button
              key={item.id}
              onClick={() => onUseItem(item.id)}
              className="w-full flex items-center space-x-3 p-3 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-left"
            >
              <span className="text-2xl">{item.icon}</span>
              <div>
                <p className="text-gray-900 dark:text-white font-medium">{item.name}</p>
                {item.description && (
                  <p className="text-gray-600 dark:text-gray-400 text-sm">{item.description}</p>
                )}
              </div>
            </button>
          ))}
        </div>
        
        <div className="flex justify-end mt-4">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
};