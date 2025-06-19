import React, { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  Plus,
  Layers,
  Settings,
  Image,
  AlertCircle,
  X,
  Pencil,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Save,
} from "lucide-react";
import { useGameStore } from "../stores/gameStore";
import { useAuthStore } from "../stores/authStore";
import { SceneEditor } from "../components/Editor/SceneEditor";
import { EditorHeader } from "../components/Editor/components/EditorHeader";
import { DeleteConfirmationDialog } from "../components/Editor/components/DeleteConfirmationDialog";
import { supabase } from "../lib/supabase";

export const Editor: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuthStore();
  const {
    currentGame,
    currentScene,
    loadGame,
    createScene,
    setCurrentScene,
    updateGame,
    updateScene,
    publishGame,
    deleteScene,
    deleteInteractiveObject,
    isLoading,
    error,
    clearError,
    resetStore,
  } = useGameStore();

  const [showCreateSceneModal, setShowCreateSceneModal] = useState(false);
  const [showEditSceneModal, setShowEditSceneModal] = useState(false);
  const [showDeleteSceneModal, setShowDeleteSceneModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [editingScene, setEditingScene] = useState<{
    id: string;
    name: string;
    backgroundImage: string;
  } | null>(null);
  const [sceneToDelete, setSceneToDelete] = useState<string | null>(null);
  const [newSceneData, setNewSceneData] = useState({
    name: "",
    backgroundImage: "",
  });
  const [localError, setLocalError] = useState("");
  const [isCreatingScene, setIsCreatingScene] = useState(false);
  const [gameTitle, setGameTitle] = useState("");
  const [gameDescription, setGameDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDraggingEdit, setIsDraggingEdit] = useState(false);
  const [selectedEditFile, setSelectedEditFile] = useState<File | null>(null);
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);
  const [isSceneListCollapsed, setIsSceneListCollapsed] = useState(false);
  const [selectedTool, setSelectedTool] = useState<
    "select" | "rectangle" | "circle" | "drag"
  >("select");
  const settingsRef = useRef<HTMLDivElement>(null);
  const [settingsPanelHeight, setSettingsPanelHeight] = useState(0);
  const [expandedScenes, setExpandedScenes] = useState<Set<string>>(new Set());
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [objectToDelete, setObjectToDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  // Properties panel states for preservation
  const [showBasic, setShowBasic] = useState(false);
  const [showIdentifiers, setShowIdentifiers] = useState(false);
  const [showHoverColor, setShowHoverColor] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSound, setShowSound] = useState(false);
  const [showSprite, setShowSprite] = useState(false);
  const [showConditional, setShowConditional] = useState(false);

  // Editor state preservation for preview/test game
  const [hasRestoredState, setHasRestoredState] = useState(false);

  useEffect(() => {
    const loadGameData = async () => {
      if (gameId) {
        clearError();
        setLocalError("");

        const game = await loadGame(gameId);
        if (!game) {
          setLocalError("Game not found or failed to load");
          return;
        }

        if (game.creatorId !== profile?.id && profile?.role !== "admin") {
          navigate("/dashboard");
          return;
        }

        setGameTitle(game.title);
        setGameDescription(game.description);
      }
    };

    loadGameData();

    return () => {
      resetStore();
    };
  }, [gameId, loadGame, navigate, profile, clearError, resetStore]);

  useEffect(() => {
    if (currentGame) {
      setGameTitle(currentGame.title);
      setGameDescription(currentGame.description);
    }
  }, [currentGame]);

  // Handle return from preview/test game and initial scene selection
  useEffect(() => {
    if (!currentGame) return;

    // Check if we're returning from play game with saved editor state
    if (location.state?.editorState && !hasRestoredState) {
      const returnState = location.state.editorState;

      // Restore the scene
      if (returnState.sceneId) {
        const scene = currentGame.scenes.find(
          (s) => s.id === returnState.sceneId,
        );
        if (scene) {
          setCurrentScene(scene);
        }
      } else if (currentGame.scenes.length > 0) {
        // If no specific scene to restore, set first scene
        setCurrentScene(currentGame.scenes[0]);
      }

      // Restore the tool and selected object
      setSelectedTool(returnState.selectedTool || "select");
      setSelectedObjectId(returnState.selectedObjectId || null);

      // Restore UI panel states
      if (returnState.expandedScenes) {
        setExpandedScenes(new Set(returnState.expandedScenes));
      }
      if (returnState.isSceneListCollapsed !== undefined) {
        setIsSceneListCollapsed(returnState.isSceneListCollapsed);
      }
      if (returnState.isSettingsExpanded !== undefined) {
        setIsSettingsExpanded(returnState.isSettingsExpanded);
      }

      // Restore properties panel states
      if (returnState.propertiesPanelStates) {
        const panelStates = returnState.propertiesPanelStates;
        setShowBasic(panelStates.showBasic || false);
        setShowIdentifiers(panelStates.showIdentifiers || false);
        setShowHoverColor(panelStates.showHoverColor || false);
        setShowAdvanced(panelStates.showAdvanced || false);
        setShowSound(panelStates.showSound || false);
        setShowSprite(panelStates.showSprite || false);
        setShowConditional(panelStates.showConditional || false);
      }

      // Mark state as restored and clear location state
      setHasRestoredState(true);
      window.history.replaceState({}, document.title);
    } else if (
      !currentScene &&
      currentGame.scenes.length > 0 &&
      !location.state?.editorState
    ) {
      // If no current scene and not returning from play game, set first scene
      setCurrentScene(currentGame.scenes[0]);
    }
  }, [
    currentGame,
    location.state,
    hasRestoredState,
    currentScene,
    setCurrentScene,
  ]);

  const handleCreateScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameId || !newSceneData.name.trim() || isCreatingScene) return;

    setLocalError("");
    setIsCreatingScene(true);
    clearError();

    try {
      const scene = await createScene(
        gameId,
        newSceneData.name.trim(),
        newSceneData.backgroundImage,
      );

      if (scene) {
        setCurrentScene(scene);
        setNewSceneData({ name: "", backgroundImage: "" });
        setShowCreateSceneModal(false);
        setSelectedFile(null);
        setIsDragging(false);
      } else {
        setLocalError("Failed to create scene. Please try again.");
      }
    } catch {
      setLocalError("Network error. Please check your connection.");
    } finally {
      setIsCreatingScene(false);
    }
  };

  const handleEditScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScene || !editingScene.name.trim()) return;

    setLocalError("");

    try {
      const success = await updateScene(editingScene.id, {
        name: editingScene.name.trim(),
        backgroundImage: editingScene.backgroundImage,
      });

      if (success) {
        setEditingScene(null);
        setShowEditSceneModal(false);
        setSelectedEditFile(null);
        setIsDraggingEdit(false);
      } else {
        setLocalError("Failed to update scene. Please try again.");
      }
    } catch {
      setLocalError("Network error. Please check your connection.");
    }
  };

  const handleGameTitleChange = async (newTitle: string) => {
    setGameTitle(newTitle);
    if (currentGame && newTitle.trim() && newTitle !== currentGame.title) {
      await updateGame(currentGame.id, { title: newTitle.trim() });
    }
  };

  const handleGameDescriptionChange = async (newDescription: string) => {
    setGameDescription(newDescription);
    if (currentGame && newDescription !== currentGame.description) {
      await updateGame(currentGame.id, { description: newDescription });
    }
  };

  const handlePublish = async () => {
    if (!currentGame) return;

    if (currentGame.scenes.length === 0) {
      setLocalError("Your game needs at least one scene before publishing.");
      return;
    }

    setShowUpdateModal(true);
  };

  const handleConfirmUpdate = async () => {
    if (!currentGame) return;

    clearError();
    setLocalError("");
    const success = await publishGame(currentGame.id);
    if (success) {
      await updateGame(currentGame.id, { published: true });
      setShowUpdateModal(false);
    } else {
      setLocalError("Failed to publish game. Please try again.");
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleEditDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingEdit(true);
  }, []);

  const handleEditDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingEdit(false);
  }, []);

  const handleFileUpload = async (file: File) => {
    const filePath = `backgrounds/${Date.now()}_${file.name}`;
    const { error } = await supabase.storage
      .from("gameassets")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });
    if (error) {
      console.error("Supabase upload error:", error);
      throw new Error("Error uploading file: " + error.message);
    }
    const { data } = supabase.storage.from("gameassets").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      setSelectedFile(file);
      try {
        const publicUrl = await handleFileUpload(file);
        setNewSceneData((prev) => ({ ...prev, backgroundImage: publicUrl }));
      } catch (err) {
        setLocalError("Error uploading image.");
      }
    }
  }, []);

  const handleEditDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingEdit(false);

      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("image/") && editingScene) {
        setSelectedEditFile(file);
        try {
          const publicUrl = await handleFileUpload(file);
          setEditingScene((prev) =>
            prev ? { ...prev, backgroundImage: publicUrl } : null,
          );
        } catch (err) {
          setLocalError("Error uploading image.");
        }
      }
    },
    [editingScene],
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && file.type.startsWith("image/")) {
        setSelectedFile(file);
        try {
          const publicUrl = await handleFileUpload(file);
          setNewSceneData((prev) => ({ ...prev, backgroundImage: publicUrl }));
        } catch (err) {
          console.error("Error uploading image:", err);
          setLocalError("Error uploading image.");
        }
      }
    },
    [],
  );

  const handleEditFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && file.type.startsWith("image/") && editingScene) {
        setSelectedEditFile(file);
        try {
          const publicUrl = await handleFileUpload(file);
          setEditingScene((prev) =>
            prev ? { ...prev, backgroundImage: publicUrl } : null,
          );
        } catch (err) {
          setLocalError("Error uploading image.");
        }
      }
    },
    [editingScene],
  );

  const handleDeleteScene = async (sceneId: string) => {
    if (!currentGame) return;

    clearError();
    setLocalError("");

    const success = await deleteScene(sceneId);
    if (!success) {
      setLocalError("Failed to delete scene. Please try again.");
    }
  };

  const moveScene = async (sceneId: string, direction: "up" | "down") => {
    if (!currentGame) return;
    const scenes = [...currentGame.scenes].sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0),
    );
    const index = scenes.findIndex((s) => s.id === sceneId);
    if (index === -1) return;

    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= scenes.length) return;

    // Swap
    [scenes[index], scenes[newIndex]] = [scenes[newIndex], scenes[index]];
    const scenesWithNewPositions = scenes.map((scene, idx) => ({
      ...scene,
      position: idx,
    }));

    const success = await updateGame(currentGame.id, {
      scenes: scenesWithNewPositions,
    });
    if (!success) setLocalError("Failed to update scene order");
  };

  const toggleSceneExpanded = (sceneId: string) => {
    setExpandedScenes((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(sceneId)) {
        newSet.delete(sceneId);
      } else {
        newSet.add(sceneId);
      }
      return newSet;
    });
  };

  const handleObjectSelect = (objectId: string, sceneId: string) => {
    // Find the scene and set it as current if it's not already
    const scene = currentGame?.scenes.find((s) => s.id === sceneId);
    if (scene && currentScene?.id !== sceneId) {
      setCurrentScene(scene);
    }
    setSelectedObjectId(objectId);
    // Automatically switch to select mode when selecting an object
    setSelectedTool("select");
  };

  const handleObjectDeleteRequest = (objectId: string) => {
    // Find the object to get its name
    const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);
    if (obj) {
      setObjectToDelete({
        id: objectId,
        name: obj.properties.name,
      });
    }
  };

  const handleObjectDeleteConfirm = async () => {
    if (!objectToDelete) return;

    try {
      const success = await deleteInteractiveObject(objectToDelete.id);
      if (success) {
        setSelectedObjectId(null);
        setObjectToDelete(null);
      } else {
        setLocalError("Failed to delete object. Please try again.");
      }
    } catch (error) {
      setLocalError("An error occurred while deleting the object.");
      console.error("Error deleting object:", error);
    }
  };

  const handleObjectDeleteCancel = () => {
    setObjectToDelete(null);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showCreateSceneModal) {
        setShowCreateSceneModal(false);
        setLocalError("");
        setNewSceneData({ name: "", backgroundImage: "" });
        setSelectedFile(null);
        setIsDragging(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showCreateSceneModal]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showEditSceneModal) {
        setShowEditSceneModal(false);
        setLocalError("");
        setEditingScene(null);
        setSelectedEditFile(null);
        setIsDraggingEdit(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showEditSceneModal]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showDeleteSceneModal) {
        setShowDeleteSceneModal(false);
        setSceneToDelete(null);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showDeleteSceneModal]);

  useEffect(() => {
    if (isSettingsExpanded && settingsRef.current) {
      const height = settingsRef.current.offsetHeight;
      setSettingsPanelHeight(height);
    } else {
      setSettingsPanelHeight(0);
    }
  }, [isSettingsExpanded]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">
            Jeu en chargement...
          </p>
        </div>
      </div>
    );
  }

  if (!currentGame) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {localError || "Game not found"}
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Retour au dashboard
          </button>
        </div>
      </div>
    );
  }

  const displayError = error || localError;

  return (
    <div className="h-screen w-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden fixed inset-0 pt-16">
      {/* Editor Header */}
      <EditorHeader
        gameName={currentGame.title}
        sceneName={currentScene?.name || ""}
        isPublished={currentGame.published}
        selectedTool={selectedTool}
        isSceneListCollapsed={isSceneListCollapsed}
        isCreatingObject={isCreatingScene}
        onBack={() => navigate("/dashboard")}
        onToggleSceneList={() => setIsSceneListCollapsed(!isSceneListCollapsed)}
        onToolSelect={setSelectedTool}
        onPreviewScene={() => {
          if (currentScene) {
            // Save current editor state
            const currentEditorState = {
              sceneId: currentScene.id,
              selectedTool,
              selectedObjectId,
              expandedScenes: Array.from(expandedScenes),
              isSceneListCollapsed,
              isSettingsExpanded,
              propertiesPanelStates: {
                showBasic,
                showIdentifiers,
                showHoverColor,
                showAdvanced,
                showSound,
                showSprite,
                showConditional,
              },
            };

            navigate(`/play/${currentGame.id}`, {
              state: {
                from: "editor",
                startSceneId: currentScene.id,
                editorState: currentEditorState,
              },
            });
          }
        }}
        onTestGame={() => {
          // Save current editor state for test game (return to current scene)
          const currentEditorState = {
            sceneId: currentScene?.id || null,
            selectedTool,
            selectedObjectId,
            expandedScenes: Array.from(expandedScenes),
            isSceneListCollapsed,
            isSettingsExpanded,
            propertiesPanelStates: {
              showBasic,
              showIdentifiers,
              showHoverColor,
              showAdvanced,
              showSound,
              showSprite,
              showConditional,
            },
          };

          navigate(`/play/${currentGame.id}`, {
            state: {
              from: "editor",
              editorState: currentEditorState,
            },
          });
        }}
        onPublish={handlePublish}
      />

      {/* Error Display */}
      {displayError && (
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 pb-4">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded-lg">
            <AlertCircle className="h-4 w-4" />
            <span>{displayError}</span>
          </div>
        </div>
      )}

      {/* Main content - reste de l'espace disponible */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Sidebar - Collapsible Scene List */}
        <div
          className={`bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col flex-shrink-0 overflow-hidden transition-all duration-300 ${
            isSceneListCollapsed ? "w-0" : "w-80"
          }`}
        >
          {!isSceneListCollapsed && (
            <>
              {/* En-tête des scènes - hauteur fixe */}
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900 dark:text-white flex items-center">
                    <Layers className="h-4 w-4 mr-2" />
                    Sc&egrave;nes
                  </h3>
                  <button
                    onClick={() => setShowCreateSceneModal(true)}
                    className="p-1 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
                    title="Create new scene"
                    disabled={isCreatingScene}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Liste des scènes - défilement si nécessaire */}
              <div
                className="flex-1 overflow-y-auto min-h-0"
                style={{
                  marginBottom:
                    settingsPanelHeight > 0
                      ? `${settingsPanelHeight + 20}px`
                      : "0px",
                }}
              >
                {currentGame.scenes.length === 0 ? (
                  <div className="text-center py-8">
                    <Image className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
                      Pas de sc&egrave;nes cr&eacute;&eacute;es pour ce jeu.
                    </p>
                    <button
                      onClick={() => setShowCreateSceneModal(true)}
                      disabled={isCreatingScene}
                      className="text-primary-600 dark:text-primary-400 hover:underline text-sm disabled:opacity-50"
                    >
                      {isCreatingScene
                        ? "Creating..."
                        : "Create your first scene"}
                    </button>
                  </div>
                ) : (
                  <div className="p-4 space-y-2">
                    {[...currentGame.scenes]
                      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
                      .map((scene, index, arr) => (
                        <div key={scene.id} className="space-y-2">
                          {/* Scene Header */}
                          <div
                            className={`flex justify-between items-center p-3 rounded-lg transition-colors cursor-pointer ${
                              currentScene?.id === scene.id
                                ? "bg-primary-100 dark:bg-primary-900/20 text-primary-900 dark:text-primary-100"
                                : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                            }`}
                            onClick={() => {
                              setCurrentScene(scene);
                              setSelectedObjectId(null);
                            }}
                            tabIndex={0}
                            role="button"
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                setCurrentScene(scene);
                                setSelectedObjectId(null);
                              }
                            }}
                          >
                            <div className="flex flex-col items-center mr-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveScene(scene.id, "up");
                                }}
                                disabled={index === 0}
                                className="p-1 text-gray-400 hover:text-primary-600 disabled:opacity-30"
                                title="Move up"
                                tabIndex={-1}
                              >
                                <ArrowUp className="h-4 w-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveScene(scene.id, "down");
                                }}
                                disabled={index === arr.length - 1}
                                className="p-1 text-gray-400 hover:text-primary-600 disabled:opacity-30"
                                title="Move down"
                                tabIndex={-1}
                              >
                                <ArrowDown className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="flex-1 text-left px-2">
                              <div className="font-medium">{scene.name}</div>
                              <div className="text-sm opacity-75">
                                {scene.interactiveObjects.length} objets
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingScene({
                                    id: scene.id,
                                    name: scene.name,
                                    backgroundImage: scene.backgroundImage,
                                  });
                                  setShowEditSceneModal(true);
                                }}
                                className="text-blue-600 hover:text-blue-800"
                                title="Edit scene"
                                tabIndex={-1}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSceneToDelete(scene.id);
                                  setShowDeleteSceneModal(true);
                                }}
                                className="text-red-600 hover:text-red-800"
                                title="Delete scene"
                                tabIndex={-1}
                              >
                                <X className="h-4 w-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleSceneExpanded(scene.id);
                                }}
                                className="text-gray-400 hover:text-primary-600"
                                title={
                                  expandedScenes.has(scene.id)
                                    ? "Collapse objects"
                                    : "Expand objects"
                                }
                                tabIndex={-1}
                              >
                                {expandedScenes.has(scene.id) ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronRight className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Objects List - Expanded */}
                          {expandedScenes.has(scene.id) &&
                            scene.interactiveObjects.length > 0 && (
                              <div className="ml-8 space-y-1 relative">
                                <div className="absolute left-0 top-0 bottom-0 w-px bg-gray-200 dark:bg-gray-700" />
                                <div className="pl-4">
                                  {scene.interactiveObjects.map((obj) => (
                                    <div
                                      key={obj.id}
                                      className={`flex items-center justify-between p-2 rounded-lg text-sm transition-colors cursor-pointer ${
                                        selectedObjectId === obj.id &&
                                        currentScene?.id === scene.id
                                          ? "bg-blue-100 dark:bg-blue-900/20 text-blue-900 dark:text-blue-100"
                                          : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
                                      }`}
                                      onClick={() =>
                                        handleObjectSelect(obj.id, scene.id)
                                      }
                                      tabIndex={0}
                                      role="button"
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ")
                                          handleObjectSelect(obj.id, scene.id);
                                      }}
                                    >
                                      <div className="flex items-center space-x-2 flex-1 min-w-0">
                                        <div
                                          className={`w-3 h-3 rounded ${
                                            obj.shape === "circle"
                                              ? "rounded-full"
                                              : "rounded-sm"
                                          } bg-gray-400 flex-shrink-0`}
                                        />
                                        <div className="truncate">
                                          <div className="font-medium">
                                            {obj.properties.name}
                                          </div>
                                          <div className="text-xs opacity-75">
                                            {obj.properties.actionType}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center space-x-1">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleObjectDeleteRequest(obj.id);
                                          }}
                                          className="p-1 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                                          title="Delete object"
                                          tabIndex={-1}
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                          {/* Empty objects message */}
                          {expandedScenes.has(scene.id) &&
                            scene.interactiveObjects.length === 0 && (
                              <div className="ml-8 p-2 text-sm text-gray-500 dark:text-gray-400 italic">
                                Aucun objet dans cette scène
                              </div>
                            )}
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Bouton des paramètres en bas - hauteur fixe */}
              <div className="border-t border-gray-200 dark:border-gray-700 flex-shrink-0 relative">
                <button
                  onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
                  className="w-full px-4 py-3 flex items-center justify-between text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center">
                    <Settings className="h-4 w-4 mr-2" />
                    <span className="font-medium">
                      Param&egrave;tres du jeu
                    </span>
                  </div>
                  {isSettingsExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                {/* Panneau des paramètres - s'ouvre vers le haut */}
                {isSettingsExpanded && (
                  <div
                    ref={settingsRef}
                    className="absolute bottom-full left-0 w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg z-20 max-h-96 overflow-y-auto"
                  >
                    <div className="p-4 space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Titre
                        </label>
                        <input
                          type="text"
                          value={gameTitle}
                          onChange={(e) => setGameTitle(e.target.value)}
                          onBlur={(e) => handleGameTitleChange(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.currentTarget.blur();
                            }
                          }}
                          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Description
                        </label>
                        <textarea
                          maxLength={200} // added character limit similar to Dashboard
                          value={gameDescription}
                          onChange={(e) => setGameDescription(e.target.value)}
                          onBlur={(e) =>
                            handleGameDescriptionChange(e.target.value)
                          }
                          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          rows={3}
                        />
                        <div className="text-right text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {gameDescription.length} / 200
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Zone d'édition principale */}
        <div className="flex-1 overflow-hidden min-w-0">
          {currentScene ? (
            <SceneEditor
              sceneId={currentScene.id}
              selectedTool={selectedTool}
              selectedObjectId={selectedObjectId}
              onShowCreateScene={() => setShowCreateSceneModal(true)}
              isCreatingScene={isCreatingScene}
              onObjectSelect={setSelectedObjectId}
              onObjectDeleteRequest={handleObjectDeleteRequest}
              onToolSelect={setSelectedTool}
              propertiesPanelStates={{
                showBasic,
                showIdentifiers,
                showHoverColor,
                showAdvanced,
                showSound,
                showSprite,
                showConditional,
              }}
              onPropertiesPanelStateChange={{
                setShowBasic,
                setShowIdentifiers,
                setShowHoverColor,
                setShowAdvanced,
                setShowSound,
                setShowSprite,
                setShowConditional,
              }}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center h-full">
              <div className="text-center">
                <Image className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Aucun sc&egrave;ne s&eacute;lectionn&eacute;e
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Cr&eacute;ez ou s&eacute;lectionnez une sc&egrave;ne pour
                  commencer &agrave; &eacute;diter votre jeu.
                </p>
                <button
                  onClick={() => setShowCreateSceneModal(true)}
                  disabled={isCreatingScene}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreatingScene ? "Creating..." : "Create Scene"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showCreateSceneModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Cr&eacute;er une Sc&egrave;ne
            </h3>
            <form onSubmit={handleCreateScene} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nom de la sc&egrave;ne *
                </label>
                <input
                  type="text"
                  required
                  maxLength={25}
                  value={newSceneData.name}
                  onChange={(e) =>
                    setNewSceneData((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter scene name..."
                  disabled={isCreatingScene}
                />
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">
                  {newSceneData.name.length}/25
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Image de fond
                </label>
                <div
                  className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg ${
                    isDragging
                      ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  {newSceneData.backgroundImage ? (
                    <div className="space-y-2 w-full">
                      <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                        <img
                          src={newSceneData.backgroundImage}
                          alt="Background preview"
                          className="w-full h-full object-cover"
                          onError={() => {
                            setLocalError("Failed to load image preview");
                            setNewSceneData((prev) => ({
                              ...prev,
                              backgroundImage: "",
                            }));
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setNewSceneData((prev) => ({
                              ...prev,
                              backgroundImage: "",
                            }));
                            setSelectedFile(null);
                          }}
                          className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-center">
                      <Image className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600 dark:text-gray-400">
                        <label className="relative cursor-pointer bg-white dark:bg-gray-700 rounded-md font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500">
                          <span>Upload a file</span>
                          <input
                            type="file"
                            className="sr-only"
                            accept="image/*"
                            onChange={handleFileSelect}
                            disabled={isCreatingScene}
                          />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        PNG, JPG, GIF jusqu'&agrave; 10MB
                      </p>
                      {selectedFile && (
                        <p className="text-sm text-primary-600 dark:text-primary-400">
                          S&eacute;lectionn&eacute;: {selectedFile.name}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <input
                  type="url"
                  value={newSceneData.backgroundImage}
                  onChange={(e) =>
                    setNewSceneData((prev) => ({
                      ...prev,
                      backgroundImage: e.target.value,
                    }))
                  }
                  className="mt-2 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Or paste an image URL"
                  disabled={isCreatingScene}
                />
              </div>

              {localError && (
                <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
                  {localError}
                </div>
              )}

              <div className="flex items-center space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={isCreatingScene || !newSceneData.name.trim()}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreatingScene ? "Creating..." : "Create Scene"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateSceneModal(false);
                    setLocalError("");
                    setNewSceneData({ name: "", backgroundImage: "" });
                    setSelectedFile(null);
                    setIsDragging(false);
                  }}
                  disabled={isCreatingScene}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors disabled:opacity-50"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Scene Modal */}
      {showEditSceneModal && editingScene && (
        <div
          tabIndex={-1}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onKeyDown={(e) => {
            if (e.key === "Tab") {
              e.preventDefault();
            }
          }}
        >
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-bounce-in">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Editer la sc&egrave;ne
              </h3>
            </div>

            <form onSubmit={handleEditScene} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nom de la sc&egrave;ne *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={editingScene.name}
                  onChange={(e) =>
                    setEditingScene({ ...editingScene, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter scene name..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Image de fond
                </label>
                <div
                  className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg ${
                    isDraggingEdit
                      ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                  onDragOver={handleEditDragOver}
                  onDragLeave={handleEditDragLeave}
                  onDrop={handleEditDrop}
                >
                  {editingScene.backgroundImage ? (
                    <div className="space-y-2 w-full">
                      <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                        <img
                          src={editingScene.backgroundImage}
                          alt="Background preview"
                          className="w-full h-full object-cover"
                          onError={() => {
                            setLocalError("Failed to load image preview");
                            setEditingScene((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    backgroundImage: "",
                                  }
                                : null,
                            );
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setEditingScene((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    backgroundImage: "",
                                  }
                                : null,
                            );
                            setSelectedEditFile(null);
                          }}
                          className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-center">
                      <Image className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600 dark:text-gray-400">
                        <label className="relative cursor-pointer bg-white dark:bg-gray-700 rounded-md font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500">
                          <span>Upload a file</span>
                          <input
                            type="file"
                            className="sr-only"
                            accept="image/*"
                            onChange={handleEditFileSelect}
                          />
                        </label>
                        <p className="pl-1">or drag and drop</p>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        PNG, JPG, GIF jusqu'à 10MB
                      </p>
                      {selectedEditFile && (
                        <p className="text-sm text-primary-600 dark:text-primary-400">
                          Sélectionné: {selectedEditFile.name}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <input
                  type="url"
                  value={editingScene.backgroundImage}
                  onChange={(e) =>
                    setEditingScene({
                      ...editingScene,
                      backgroundImage: e.target.value,
                    })
                  }
                  className="mt-2 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Or paste an image URL"
                />
              </div>

              {localError && (
                <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
                  {localError}
                </div>
              )}

              <div className="flex items-center space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Mettre &agrave; jour la sc&egrave;ne
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditSceneModal(false);
                    setLocalError("");
                    setEditingScene(null);
                    setSelectedEditFile(null);
                  }}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Scene Modal */}
      {showDeleteSceneModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-bounce-in"
            onKeyDown={(e) => {
              if (e.key === "Enter" && sceneToDelete) {
                handleDeleteScene(sceneToDelete);
                setShowDeleteSceneModal(false);
                setSceneToDelete(null);
              } else if (e.key === "Escape") {
                setShowDeleteSceneModal(false);
                setSceneToDelete(null);
              }
            }}
            tabIndex={0}
            ref={(el) => el?.focus()}
          >
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Supprimer la sc&egrave;ne
              </h3>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Etes-vous sur de vouloir supprimer cette sc&egrave;ne ? Cette
              action ne peut pas etre annul&eacute;e.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (sceneToDelete) {
                  await handleDeleteScene(sceneToDelete);
                  setShowDeleteSceneModal(false);
                  setSceneToDelete(null);
                }
              }}
              className="flex items-center space-x-3 pt-4"
            >
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Supprimer
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteSceneModal(false);
                  setSceneToDelete(null);
                }}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
              >
                Annuler
              </button>
            </form>
          </div>
        </div>
      )}

      {showUpdateModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6"
            onKeyDown={(e) => {
              if (e.key === "Enter" && currentGame) {
                handleConfirmUpdate();
              } else if (e.key === "Escape") {
                setShowUpdateModal(false);
              }
            }}
            tabIndex={0}
            ref={(el) => el?.focus()}
          >
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-accent-100 dark:bg-accent-900/20 rounded-lg">
                <Save className="h-6 w-6 text-accent-600 dark:text-accent-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                {currentGame?.published ? "Update Game" : "Publish Game"}
              </h3>
            </div>

            <p className="text-gray-600 dark:text-gray-300 mb-6">
              {currentGame?.published
                ? "Are you sure you want to update this game? The changes will be immediately visible to all players."
                : "Are you sure you want to publish this game? It will be visible to all users and can be played by anyone."}
            </p>

            {currentGame?.scenes.length === 0 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg mb-6">
                <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                  ⚠️ Votre jeu a besoin d'au moins une sc&egrave;ne avant de
                  &ecirc;tre publi&eacute;.
                </p>
              </div>
            )}

            <div className="flex items-center space-x-3">
              <button
                onClick={handleConfirmUpdate}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                {currentGame?.published ? "Update" : "Publish"}
              </button>
              <button
                onClick={() => setShowUpdateModal(false)}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmationDialog
        isOpen={!!objectToDelete}
        objectName={objectToDelete?.name}
        onConfirm={handleObjectDeleteConfirm}
        onCancel={handleObjectDeleteCancel}
      />
    </div>
  );
};
