import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Package,
  X,
  Key,
  Lock,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { usePlayerStore } from "../../stores/playerStore";
import { Game, InteractiveObject, InventoryItem } from "../../types";
import { useLocation } from "react-router-dom";
import confetti from "canvas-confetti";
import { ItemDetailsModal } from "./ItemDetailsModal";

interface GameEngineProps {
  game: Game;
  onExit: () => void;
  onSceneChange?: (sceneId: string) => void;
}

export const GameEngine: React.FC<GameEngineProps> = ({
  game,
  onExit,
  onSceneChange,
}) => {
  const location = useLocation();
  const startSceneId = location.state?.startSceneId;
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
    resetGameState,
  } = usePlayerStore();

  const [currentSceneId, setCurrentSceneId] = useState(
    startSceneId || game.scenes[0]?.id || "",
  );
  const [sceneHistory, setSceneHistory] = useState<string[]>([]);
  const [showInventory, setShowInventory] = useState(false);
  const [dialog, setDialog] = useState<{
    message: string;
    title: string;
  } | null>(null);
  const [passwordDialog, setPasswordDialog] = useState<{
    object: InteractiveObject;
    prompt: string;
  } | null>(null);
  const [useItemDialog, setUseItemDialog] = useState<{
    object: InteractiveObject;
  } | null>(null);
  const [collectedObjects, setCollectedObjects] = useState<Set<string>>(
    new Set(),
  );
  const [soundMuted, setSoundMuted] = useState(false);
  const [soundVolume, setSoundVolume] = useState(0.5);
  const [previousVolume, setPreviousVolume] = useState(0.5);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dialogCloseCallback, setDialogCloseCallback] = useState<
    (() => void) | null
  >(null);
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [popupObject, setPopupObject] = useState<InteractiveObject | null>(
    null,
  );

  const currentScene = game.scenes.find((s) => s.id === currentSceneId);

  const handleSceneChange = useCallback(
    (newSceneId: string) => {
      setSceneHistory((prev) => [...prev, currentSceneId]);
      setCurrentSceneId(newSceneId);
    },
    [currentSceneId],
  );

  useEffect(() => {
    startGame(game.id);
    setCurrentSceneId(startSceneId || game.scenes[0]?.id || "");
    setSceneHistory([]);
    setCollectedObjects(new Set());
  }, [game.id, game.title, startGame, startSceneId]);

  useEffect(() => {
    return () => {
      resetGameState();
    };
  }, [resetGameState]);

  const handleDialogClose = useCallback(() => {
    setDialog(null);
    // Execute secondary action if there's a callback waiting
    if (dialogCloseCallback) {
      dialogCloseCallback();
      setDialogCloseCallback(null);
    }
  }, [dialogCloseCallback]);

  // Update the playSound function to respect both mute and volume settings
  const playSound = useCallback(
    (soundUrl: string) => {
      if (soundMuted || !soundUrl) {
        return;
      }

      try {
        const audio = new Audio();
        audio.volume = soundVolume;
        audio.src = soundUrl;

        // Add volume controls
        const handleVolumeChange = () => {
          audio.volume = soundMuted ? 0 : soundVolume;
        };
        audio.addEventListener("volumechange", handleVolumeChange);

        audio.play().catch((error) => {
          console.debug("Audio playback failed:", error.message);
        });

        // Cleanup
        audio.addEventListener("ended", () => {
          audio.removeEventListener("volumechange", handleVolumeChange);
        });
      } catch (error) {
        console.debug("Audio creation failed:", error);
      }
    },
    [soundMuted, soundVolume],
  );

  const executeSecondaryAction = useCallback(
    (obj: InteractiveObject) => {
      const secondaryAction = obj.properties.secondaryAction;
      if (!secondaryAction) return;

      // Create a function to execute after the first dialog is closed
      const executeAfterDialog = () => {
        switch (secondaryAction.actionType) {
          case "collect": {
            const itemId =
              secondaryAction.collectibleId || `${obj.id}_secondary_item`;
            const itemName = secondaryAction.name || "Objet bonus";

            if (hasItem(itemId)) return;

            const newItem: InventoryItem = {
              id: itemId,
              name: itemName,
              description: secondaryAction.description || "",
              icon: "📦",
              sprite: secondaryAction.sprite,
              spriteScale: secondaryAction.spriteScale || 1,
            };
            addToInventory(newItem);

            if (secondaryAction.collectSound) {
              playSound(secondaryAction.collectSound);
            }

            setDialog({
              title: "Objet Obtenu!",
              message: `Vous avez reçu: ${itemName}`,
            });
            confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
            break;
          }
          case "message":
            setDialog({
              title: "Message",
              message: secondaryAction.dialogText || "...",
            });
            break;

          case "scene_change":
            if (secondaryAction.targetSceneId) {
              handleSceneChange(secondaryAction.targetSceneId);
            }
            break;
        }
      };

      // Store the callback to be executed after dialog closes
      setDialogCloseCallback(() => executeAfterDialog);
    },
    [addToInventory, playSound, handleSceneChange, hasItem],
  );

  const checkConditions = useCallback(
    (obj: InteractiveObject): boolean => {
      const { enableConditions } = obj.properties;
      if (!enableConditions) return true;

      if (enableConditions.requiredItems?.length) {
        const hasAllItems = enableConditions.requiredItems.every((itemId) =>
          hasItem(itemId),
        );
        if (!hasAllItems) return false;
      }

      if (enableConditions.requiredClicks?.length) {
        const hasAllClicks = enableConditions.requiredClicks.every((objectId) =>
          hasClickedObject(objectId),
        );
        if (!hasAllClicks) return false;
      }

      if (enableConditions.requiredSwitches?.length) {
        const hasAllSwitches = enableConditions.requiredSwitches.every(
          (switchId) => {
            const switchState = getSwitchState(switchId);
            return switchState === true;
          },
        );
        if (!hasAllSwitches) return false;
      }

      return true;
    },
    [hasItem, hasClickedObject, getSwitchState],
  );

  const applyObjectEffects = useCallback(
    (obj: InteractiveObject) => {
      if (obj.properties.affectedObjects?.length) {
        obj.properties.affectedObjects.forEach((effect) => {
          const targetScene = game.scenes.find((s) => s.id === effect.sceneId);
          if (targetScene) {
            const targetObject = targetScene.interactiveObjects.find(
              (o) => o.id === effect.objectId,
            );
            if (targetObject) {
              setCustomFlag(`object_${effect.objectId}_${effect.action}`, true);
            }
          }
        });
      }
    },
    [game.scenes, setCustomFlag],
  );

  const handlePasswordSubmit = useCallback(
    (password: string, obj: InteractiveObject) => {
      if (password === obj.properties.password) {
        if (obj.properties.successSound) {
          playSound(obj.properties.successSound);
        }

        setDialog({
          title: "Succès!",
          message: obj.properties.successMessage || "Mot de passe correct!",
        });

        addClickedObject(obj.id);
        applyObjectEffects(obj);
        executeSecondaryAction(obj); // <-- EXECUTE SECONDARY ACTION

        if (obj.properties.targetSceneId) {
          setCurrentSceneId(obj.properties.targetSceneId);
        }

        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
        });
      } else {
        if (obj.properties.errorSound) {
          playSound(obj.properties.errorSound);
        }

        setDialog({
          title: "Échec",
          message: obj.properties.failureMessage || "Mot de passe incorrect.",
        });
      }
      setPasswordDialog(null);
    },
    [addClickedObject, applyObjectEffects, playSound, executeSecondaryAction],
  );

  const handleUseItem = useCallback(
    (itemId: string, obj: InteractiveObject) => {
      if (itemId === obj.properties.requiredItem) {
        if (obj.properties.consumeItem) {
          removeFromInventory(itemId);
        }

        if (obj.properties.successSound) {
          playSound(obj.properties.successSound);
        }

        setDialog({
          title: "Succès!",
          message:
            obj.properties.useItemMessage ||
            `Vous avez utilisé ${itemId} avec succès!`,
        });

        addClickedObject(obj.id);
        applyObjectEffects(obj);
        executeSecondaryAction(obj); // <-- EXECUTE SECONDARY ACTION

        if (obj.properties.targetSceneId) {
          setCurrentSceneId(obj.properties.targetSceneId);
        }

        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
        });
      } else {
        if (obj.properties.errorSound) {
          playSound(obj.properties.errorSound);
        }

        setDialog({
          title: "Impossible",
          message: "Cet objet ne peut pas être utilisé ici.",
        });
      }
      setUseItemDialog(null);
    },
    [
      removeFromInventory,
      addClickedObject,
      applyObjectEffects,
      playSound,
      executeSecondaryAction,
    ],
  );

  const handleSequenceClick = useCallback(
    (obj: InteractiveObject) => {
      const { sequenceId, sequencePosition, sequenceResetOnError } =
        obj.properties;
      if (!sequenceId || sequencePosition === undefined) return;

      const currentProgress = getSequenceProgress(sequenceId);

      if (sequencePosition === currentProgress + 1) {
        updateSequenceProgress(sequenceId, sequencePosition);
        addClickedObject(obj.id);

        const allSequenceObjects =
          currentScene?.interactiveObjects.filter(
            (o) => o.properties.sequenceId === sequenceId,
          ) || [];
        const maxPosition = Math.max(
          ...allSequenceObjects.map((o) => o.properties.sequencePosition || 0),
        );

        if (sequencePosition === maxPosition) {
          if (obj.properties.successSound) {
            playSound(obj.properties.successSound);
          }

          setDialog({
            title: "Séquence complète!",
            message: "Vous avez résolu l'énigme!",
          });
          applyObjectEffects(obj);
          executeSecondaryAction(obj); // <-- EXECUTE SECONDARY ACTION

          if (obj.properties.targetSceneId) {
            setCurrentSceneId(obj.properties.targetSceneId);
          }

          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
          });
        } else {
          setDialog({
            title: "Bon!",
            message: `Étape ${sequencePosition} complétée.`,
          });
        }
      } else {
        if (obj.properties.errorSound) {
          playSound(obj.properties.errorSound);
        }

        if (sequenceResetOnError) {
          resetSequence(sequenceId);
          setDialog({
            title: "Erreur",
            message: "Séquence incorrecte. Recommencez depuis le début.",
          });
        } else {
          setDialog({
            title: "Erreur",
            message: "Ce n'est pas le bon ordre.",
          });
        }
      }
    },
    [
      getSequenceProgress,
      updateSequenceProgress,
      addClickedObject,
      resetSequence,
      applyObjectEffects,
      currentScene,
      playSound,
      executeSecondaryAction,
    ],
  );

  const handleObjectClick = useCallback(
    (obj: InteractiveObject) => {
      if (obj.properties.popupFullscreen) {
        setPopupObject(obj);
        return;
      }

      if (obj.properties.clickSound) {
        playSound(obj.properties.clickSound);
      }

      if (obj.properties.isHidden && !checkConditions(obj)) {
        return;
      }

      if (!checkConditions(obj)) {
        setDialog({
          title: "Conditions non remplies",
          message:
            obj.properties.enableConditions?.failMessage ||
            "Vous devez accomplir certaines actions avant de pouvoir utiliser cet élément.",
        });
        return;
      }

      if (
        obj.properties.actionType === "collect" &&
        collectedObjects.has(obj.id)
      ) {
        setDialog({
          title: "Déjà collecté",
          message: `Vous avez déjà collecté: ${obj.properties.name}`,
        });
        return;
      }

      let actionSucceeded = false;

      switch (obj.properties.actionType) {
        case "password":
          setPasswordDialog({
            object: obj,
            prompt: obj.properties.passwordPrompt || "Entrez le mot de passe:",
          });
          break;

        case "use_item":
          if (
            obj.properties.requiredItem &&
            hasItem(obj.properties.requiredItem)
          ) {
            setUseItemDialog({ object: obj });
          } else {
            setDialog({
              title: "Objet manquant",
              message: `Vous n'avez pas l'objet requis pour interagir avec ceci.`,
            });
          }
          break;

        case "sequence":
          handleSequenceClick(obj);
          break;

        case "switch": {
          const newState = !getSwitchState(obj.id);
          setSwitchState(obj.id, newState);
          applyObjectEffects(obj);

          if (obj.properties.successSound) {
            playSound(obj.properties.successSound);
          }

          setDialog({
            title: obj.properties.name,
            message: `Interrupteur ${newState ? "activé" : "désactivé"}.`,
          });
          actionSucceeded = true;
          break;
        }
        case "message":
          setDialog({
            title: obj.properties.name,
            message: obj.properties.dialogText || "Aucun message défini.",
          });
          actionSucceeded = true;
          break;

        case "collect": {
          const itemId = obj.properties.collectibleId || obj.id;
          const itemName = obj.properties.name;

          if (collectedObjects.has(obj.id)) {
            return;
          }

          const newItem: InventoryItem = {
            id: itemId,
            name: itemName,
            description: obj.properties.description || "",
            icon: "📦",
            sprite: obj.properties.sprite,
            spriteScale: obj.properties.spriteScale || 1,
          };

          addToInventory(newItem);
          setCollectedObjects((prev) => new Set([...prev, obj.id]));

          if (obj.properties.collectSound) {
            playSound(obj.properties.collectSound);
          }

          setDialog({
            title: "Objet collecté!",
            message: `Vous avez trouvé: ${itemName}`,
          });
          actionSucceeded = true;

          confetti({
            particleCount: 50,
            spread: 70,
            origin: { y: 0.6 },
          });
          break;
        }
        case "scene_change":
          if (obj.properties.targetSceneId) {
            const targetScene = game.scenes.find(
              (s) => s.id === obj.properties.targetSceneId,
            );
            if (targetScene) {
              actionSucceeded = true;
              // Scene change is handled after secondary action check
            } else {
              setDialog({
                title: "Erreur",
                message: "Scène cible introuvable.",
              });
            }
          } else {
            setDialog({
              title: "Erreur",
              message: "Aucune scène cible spécifiée.",
            });
          }
          break;

        case "dialog":
          setDialog({
            title: obj.properties.name,
            message:
              obj.properties.dialogText ||
              "Bonjour! Comment puis-je vous aider?",
          });
          actionSucceeded = true;
          break;

        case "inspect":
          setPopupObject(obj);
          actionSucceeded = true;
          break;

        default:
          setDialog({
            title: obj.properties.name,
            message: "Cet objet n'a pas d'action configurée.",
          });
          actionSucceeded = true;
          break;
      }

      if (actionSucceeded) {
        addClickedObject(obj.id);
        executeSecondaryAction(obj);
        if (
          obj.properties.actionType === "scene_change" &&
          obj.properties.targetSceneId
        ) {
          handleSceneChange(obj.properties.targetSceneId);
        }
      }
    },
    [
      collectedObjects,
      checkConditions,
      hasItem,
      addToInventory,
      addClickedObject,
      applyObjectEffects,
      handleSequenceClick,
      getSwitchState,
      setSwitchState,
      game.scenes,
      playSound,
      executeSecondaryAction,
      handleSceneChange,
    ],
  );

  const handleExit = () => {
    resetGameState();
    onExit();
  };

  const isObjectVisible = useCallback(
    (obj: InteractiveObject): boolean => {
      if (obj.properties.deleteWhenComplete && hasClickedObject(obj.id)) {
        return false;
      }

      const hideEffect = getCustomFlag(`object_${obj.id}_hide`);
      const showEffect = getCustomFlag(`object_${obj.id}_show`);

      if (hideEffect) return false;
      if (showEffect) return true;

      if (obj.properties.isHidden && !checkConditions(obj)) {
        return false;
      }

      return true;
    },
    [hasClickedObject, getCustomFlag, checkConditions],
  );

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
      if (e.key === "Escape" && passwordDialog) {
        setPasswordDialog(null);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [passwordDialog]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && useItemDialog) {
        setUseItemDialog(null);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [useItemDialog]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dialog) {
        setDialog(null);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [dialog]);

  const handleGoBack = () => {
    if (sceneHistory.length > 0) {
      const previousSceneId = sceneHistory[sceneHistory.length - 1];
      setSceneHistory((prev) => prev.slice(0, -1));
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
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      // Forcer un recalcul des positions après le changement de mode plein écran
      setTimeout(() => {
        setWindowSize({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      }, 100);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isFullscreen]);

  // Ajoute un effet pour notifier le parent à chaque changement de currentSceneId
  useEffect(() => {
    if (onSceneChange) {
      onSceneChange(currentSceneId);
    }
  }, [currentSceneId, onSceneChange]);

  if (!currentScene) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-900 dark:text-white text-xl mb-4">Le jeu n'a pas de scènes!</p>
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 relative z-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleExit}
              className="p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
              title="Quitter le jeu"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{game.title}</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => {
                  if (soundMuted) {
                    setSoundMuted(false);
                    setSoundVolume(previousVolume);
                  } else {
                    setPreviousVolume(soundVolume);
                    setSoundMuted(true);
                  }
                }}
                className={`p-2 rounded-lg transition-colors ${
                  soundMuted
                    ? "text-red-400 hover:bg-red-900/20"
                    : "text-green-400 hover:bg-green-900/20"
                }`}
                title={soundMuted ? "Unmute sounds" : "Mute sounds"}
              >
                {soundMuted ? "🔇" : "🔊"}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={soundMuted ? 0 : soundVolume}
                onChange={(e) => {
                  const newVolume = Number(e.target.value);
                  if (newVolume > 0 && soundMuted) {
                    setSoundMuted(false);
                    setSoundVolume(newVolume);
                    setPreviousVolume(newVolume);
                  } else if (!soundMuted) {
                    setSoundVolume(newVolume);
                    setPreviousVolume(newVolume);
                  }
                }}
                className="w-24 h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
                title={`Volume: ${Math.round((soundMuted ? 0 : soundVolume) * 100)}%`}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex relative">
        <div className="flex-1 flex items-start justify-center p-4">
          <div
            ref={gameContainerRef}
            className="relative bg-gray-300 dark:bg-gray-800 rounded-lg shadow-2xl overflow-hidden"
            style={{
              width: isFullscreen
                ? "100vw"
                : `min(90vw, ${currentScene.width}px)`,
              height: isFullscreen
                ? "100vh"
                : `min(80vh, ${currentScene.height}px)`,
              position: isFullscreen ? "fixed" : "relative",
              top: isFullscreen ? 0 : "auto",
              left: isFullscreen ? 0 : "auto",
              zIndex: isFullscreen ? 9999 : "auto",
              borderRadius: isFullscreen ? 0 : "0.5rem",
              marginTop: "2rem",
            }}
          >
            {/* Conteneur pour la scène avec transformation */}
            <div
              className="absolute inset-0"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                height: "100%",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: currentScene.width,
                  height: currentScene.height,
                  transform: `scale(${Math.min(
                    (isFullscreen
                      ? windowSize.width
                      : Math.min(windowSize.width * 0.9, currentScene.width)) /
                      currentScene.width,
                    (isFullscreen
                      ? windowSize.height
                      : Math.min(
                          windowSize.height * 0.8,
                          currentScene.height,
                        )) / currentScene.height,
                  )})`,
                  transformOrigin: "center center",
                }}
              >
                {currentScene.backgroundImage && (
                  <img
                    src={currentScene.backgroundImage}
                    alt="background"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                    draggable={false}
                    style={{ zIndex: 0 }}
                  />
                )}
                {currentScene.interactiveObjects.map((obj) => {
                  const isVisible = isObjectVisible(obj);
                  if (!isVisible) return null;
                  const isCollected = collectedObjects.has(obj.id);
                  return (
                    <div
                      key={obj.id}
                      className={`absolute transition-all cursor-pointer hover-effect ${obj.shape === "circle" ? "rounded-full overflow-hidden" : "rounded overflow-hidden"}`}
                      style={{
                        left: obj.x,
                        top: obj.y,
                        width: obj.width,
                        height: obj.height,
                        background: obj.properties.sprite
                          ? "transparent"
                          : "transparent",
                        opacity: isCollected ? 0.5 : 1,
                      }}
                      onMouseEnter={
                        obj.properties.hoverColor
                          ? (e) => {
                              e.currentTarget.style.backgroundColor =
                                obj.properties.hoverColor!;
                            }
                          : undefined
                      }
                      onMouseLeave={
                        obj.properties.hoverColor
                          ? (e) => {
                              e.currentTarget.style.backgroundColor =
                                "transparent";
                            }
                          : undefined
                      }
                      onClick={() => handleObjectClick(obj)}
                    >
                      {obj.properties.sprite && (
                        <img
                          src={obj.properties.sprite}
                          alt=""
                          className="w-full h-full object-cover"
                          style={{
                            transform: obj.properties.spriteScale
                              ? `scale(${obj.properties.spriteScale})`
                              : undefined,
                            transformOrigin: "center",
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-lg">
              {currentScene.name}
            </div>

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
              title={
                isFullscreen
                  ? "Quitter le mode plein écran"
                  : "Mode plein écran"
              }
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            {/* Inventory Floating Button (scène/canvas seulement) */}
            {!showInventory && (
              <button
                onClick={() => setShowInventory(true)}
                className="absolute bottom-2 right-2 z-50 bg-gray-800 hover:bg-gray-700 text-white rounded-full shadow-lg p-4 flex items-center justify-center transition-colors border border-gray-700"
                title="Ouvrir l'inventaire"
              >
                <Package className="h-6 w-6" />
              </button>
            )}

            {/* Fullscreen Inventory - Inside game container for fullscreen visibility */}
            {isFullscreen && (
              <div
                className="fixed right-0 z-50 bg-gray-800 bg-opacity-85 border-l border-gray-700 p-4 transition-transform duration-300 ease-in-out"
                style={{
                  top: 0,
                  height: "100%",
                  width: "20rem",
                  transform: showInventory
                    ? "translateX(0)"
                    : "translateX(100%)",
                }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">
                    Inventaire
                  </h3>
                  <button
                    onClick={() => setShowInventory(false)}
                    className="p-1 text-gray-400 hover:text-white transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {inventory.length === 0 ? (
                    <p className="text-gray-400 text-center py-8">
                      Aucun objet collecté
                    </p>
                  ) : (
                    inventory.map((item, index) => (
                      <div
                        key={`${item.id}-${index}`}
                        className="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
                        onClick={() => setSelectedItem(item)}
                      >
                        {item.sprite ? (
                          <div
                            className="w-10 h-10 flex-shrink-0 rounded overflow-hidden bg-gray-600"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <img
                              src={item.sprite}
                              alt=""
                              className="object-contain w-full h-full"
                              style={{
                                transform: item.spriteScale
                                  ? `scale(${item.spriteScale})`
                                  : undefined,
                              }}
                            />
                          </div>
                        ) : (
                          <span className="text-2xl">{item.icon}</span>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-medium truncate">
                            {item.name}
                          </p>
                          {item.description && (
                            <p className="text-gray-400 text-sm truncate">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Item Details Modal - Moved outside the inventory sidebar */}
            {selectedItem && (
              <div className="fixed inset-0 z-50">
                <ItemDetailsModal
                  item={selectedItem}
                  onClose={() => setSelectedItem(null)}
                  isFullscreen={isFullscreen}
                />
              </div>
            )}

            {/* Dialog Modal */}
            {dialog && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div
                  key={Date.now()} // Forces React to create new element for each dialog
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 animate-bounce-in"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {dialog.title}
                    </h3>
                    <button
                      onClick={handleDialogClose}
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
                      onClick={handleDialogClose}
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
                onSubmit={(password) =>
                  handlePasswordSubmit(password, passwordDialog.object)
                }
                onCancel={() => setPasswordDialog(null)}
              />
            )}

            {/* Use Item Dialog (déplacé ici) */}
            {useItemDialog && (
              <UseItemModal
                object={useItemDialog.object}
                inventory={inventory}
                onUseItem={(itemId) =>
                  handleUseItem(itemId, useItemDialog.object)
                }
                onCancel={() => setUseItemDialog(null)}
              />
            )}

            {/* Popup Object Fullscreen Display */}
            {popupObject && (
              <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full h-full relative">
                  <button
                    onClick={() => setPopupObject(null)}
                    className="absolute top-4 right-4 p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                    title="Fermer"
                  >
                    <X className="h-6 w-6" />
                  </button>
                  <div className="p-8 overflow-auto h-full flex flex-col items-center justify-center">
                    <h2 className="text-3xl font-bold mb-8 text-center text-gray-900 dark:text-white">
                      {popupObject.properties.name}
                    </h2>
                    {popupObject.properties.actionType === "inspect" && popupObject.properties.inspectImage ? (
                      <img
                        src={popupObject.properties.inspectImage}
                        alt={popupObject.properties.name}
                        className="max-w-[80vw] max-h-[70vh] object-contain"
                      />
                    ) : popupObject.properties.sprite ? (
                      <img
                        src={popupObject.properties.sprite}
                        alt={popupObject.properties.name}
                        className="max-w-[60vw] max-h-[60vh] mx-auto block object-contain"
                        style={{
                          transform: popupObject.properties.spriteScale
                            ? `scale(${popupObject.properties.spriteScale})`
                            : undefined,
                          transformOrigin: "center",
                        }}
                      />
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        Aucune image disponible
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Non-Fullscreen Inventory - Outside game container, slides from page right */}
        {!isFullscreen && (
          <div
            className="absolute right-0 z-40 bg-gray-800 bg-opacity-85 border-l border-gray-700 p-4 transition-transform duration-300 ease-in-out"
            style={{
              top: 0,
              height: "100%",
              width: "20rem",
              transform: showInventory ? "translateX(0)" : "translateX(100%)",
            }}
          >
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
                <p className="text-gray-400 text-center py-8">
                  Aucun objet collecté
                </p>
              ) : (
                inventory.map((item, index) => (
                  <div
                    key={`${item.id}-${index}`}
                    className="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
                    onClick={() => setSelectedItem(item)}
                  >
                    {item.sprite ? (
                      <div
                        className="w-10 h-10 flex-shrink-0 rounded overflow-hidden bg-gray-600"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <img
                          src={item.sprite}
                          alt=""
                          className="object-contain w-full h-full"
                          style={{
                            transform: item.spriteScale
                              ? `scale(${item.spriteScale})`
                              : undefined,
                          }}
                        />
                      </div>
                    ) : (
                      <span className="text-2xl">{item.icon}</span>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">
                        {item.name}
                      </p>
                      {item.description && (
                        <p className="text-gray-400 text-sm truncate">
                          {item.description}
                        </p>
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

interface PasswordModalProps {
  prompt: string;
  onSubmit: (password: string) => void;
  onCancel: () => void;
}

const PasswordModal: React.FC<PasswordModalProps> = ({
  prompt,
  onSubmit,
  onCancel,
}) => {
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(password);
    setPassword("");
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

        <p className="text-gray-700 dark:text-gray-300 mb-4">{prompt}</p>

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

interface UseItemModalProps {
  object: InteractiveObject;
  inventory: InventoryItem[];
  onUseItem: (itemId: string) => void;
  onCancel: () => void;
}

const UseItemModal: React.FC<UseItemModalProps> = ({
  object,
  inventory,
  onUseItem,
  onCancel,
}) => {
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
                <p className="text-gray-900 dark:text-white font-medium">
                  {item.name}
                </p>
                {item.description && (
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    {item.description}
                  </p>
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
