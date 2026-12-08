import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  Plus,
  Layers,
  Settings,
  Image,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Save,
} from "lucide-react";
import { useGameStore } from "../stores/gameStore";
import { useAuthStore } from "../stores/authStore";
import { SceneEditor } from "../components/Editor/SceneEditor";
import { EditorHeader } from "../components/Editor/components/EditorHeader";
import { SceneList } from "../components/Editor/components/SceneList";
import {
  SceneFormModal,
  type SceneFormData,
} from "../components/Editor/components/SceneFormModal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { LoadingScreen } from "../components/common/Feedback";
import {
  CLOSED_PANELS,
  type EditorTool,
  type PanelSection,
  type PanelStates,
} from "../types";

/** Editor UI state carried through the play page, to restore it on return. */
interface EditorState {
  sceneId: string | null;
  selectedTool: EditorTool;
  selectedObjectId: string | null;
  expandedScenes: string[];
  isSceneListCollapsed: boolean;
  isSettingsExpanded: boolean;
  panelStates: PanelStates;
}

const INPUT_CLASS =
  "w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent";

const MAX_DESCRIPTION_LENGTH = 200;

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

  // Modals
  const [sceneForm, setSceneForm] = useState<
    { mode: "create" } | { mode: "edit"; sceneId: string; initial: SceneFormData } | null
  >(null);
  const [sceneToDelete, setSceneToDelete] = useState<string | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [objectToDelete, setObjectToDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const [localError, setLocalError] = useState("");
  const [isCreatingScene, setIsCreatingScene] = useState(false);
  const [gameTitle, setGameTitle] = useState("");
  const [gameDescription, setGameDescription] = useState("");

  // UI state, preserved across preview / test game
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);
  const [isSceneListCollapsed, setIsSceneListCollapsed] = useState(false);
  const [selectedTool, setSelectedTool] = useState<EditorTool>("select");
  const [expandedScenes, setExpandedScenes] = useState<Set<string>>(new Set());
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [panelStates, setPanelStates] = useState<PanelStates>(CLOSED_PANELS);
  const [hasRestoredState, setHasRestoredState] = useState(false);

  const settingsRef = useRef<HTMLDivElement>(null);
  const [settingsPanelHeight, setSettingsPanelHeight] = useState(0);

  useEffect(() => {
    const loadGameData = async () => {
      if (!gameId) return;
      clearError();
      setLocalError("");

      const game = await loadGame(gameId);
      if (!game) {
        setLocalError("Game not found or failed to load");
        return;
      }

      if (game.creatorId !== profile?.id && profile?.role !== "admin") {
        navigate("/dashboard");
      }
    };

    loadGameData();
    return () => resetStore();
  }, [gameId, loadGame, navigate, profile, clearError, resetStore]);

  useEffect(() => {
    if (currentGame) {
      setGameTitle(currentGame.title);
      setGameDescription(currentGame.description);
    }
  }, [currentGame]);

  // Restore the UI when returning from preview / test game, else open the first scene
  useEffect(() => {
    if (!currentGame) return;
    const saved: EditorState | undefined = location.state?.editorState;

    if (saved && !hasRestoredState) {
      const scene = saved.sceneId
        ? currentGame.scenes.find((s) => s.id === saved.sceneId)
        : currentGame.scenes[0];
      if (scene) setCurrentScene(scene);

      setSelectedTool(saved.selectedTool || "select");
      setSelectedObjectId(saved.selectedObjectId || null);
      if (saved.expandedScenes) setExpandedScenes(new Set(saved.expandedScenes));
      if (saved.isSceneListCollapsed !== undefined) {
        setIsSceneListCollapsed(saved.isSceneListCollapsed);
      }
      if (saved.isSettingsExpanded !== undefined) {
        setIsSettingsExpanded(saved.isSettingsExpanded);
      }
      if (saved.panelStates) {
        setPanelStates({ ...CLOSED_PANELS, ...saved.panelStates });
      }

      setHasRestoredState(true);
      window.history.replaceState({}, document.title);
    } else if (!currentScene && currentGame.scenes.length > 0 && !saved) {
      setCurrentScene(currentGame.scenes[0]);
    }
  }, [currentGame, location.state, hasRestoredState, currentScene, setCurrentScene]);

  // The settings panel opens upwards: keep the scene list clear of it
  useEffect(() => {
    setSettingsPanelHeight(
      isSettingsExpanded ? (settingsRef.current?.offsetHeight ?? 0) : 0,
    );
  }, [isSettingsExpanded]);

  const closeSceneForm = () => {
    setSceneForm(null);
    setLocalError("");
  };

  const handleSceneFormSubmit = async ({ name, backgroundImage }: SceneFormData) => {
    if (!gameId || !sceneForm) return;
    setLocalError("");
    clearError();

    if (sceneForm.mode === "create") {
      setIsCreatingScene(true);
      try {
        // createScene also makes the new scene current
        const scene = await createScene(gameId, name, backgroundImage);
        if (scene) closeSceneForm();
        else setLocalError("Failed to create scene. Please try again.");
      } catch {
        setLocalError("Network error. Please check your connection.");
      } finally {
        setIsCreatingScene(false);
      }
    } else {
      try {
        const success = await updateScene(sceneForm.sceneId, { name, backgroundImage });
        if (success) closeSceneForm();
        else setLocalError("Failed to update scene. Please try again.");
      } catch {
        setLocalError("Network error. Please check your connection.");
      }
    }
  };

  const handleGameTitleBlur = (newTitle: string) => {
    if (currentGame && newTitle.trim() && newTitle !== currentGame.title) {
      updateGame(currentGame.id, { title: newTitle.trim() });
    }
  };

  const handleGameDescriptionBlur = (newDescription: string) => {
    if (currentGame && newDescription !== currentGame.description) {
      updateGame(currentGame.id, { description: newDescription });
    }
  };

  const handlePublish = () => {
    if (!currentGame) return;
    if (currentGame.scenes.length === 0) {
      setLocalError("Your game needs at least one scene before publishing.");
      return;
    }
    setShowPublishModal(true);
  };

  const handleConfirmPublish = async () => {
    if (!currentGame) return;
    clearError();
    setLocalError("");
    if (await publishGame(currentGame.id)) {
      setShowPublishModal(false);
    } else {
      setLocalError("Failed to publish game. Please try again.");
    }
  };

  const handleConfirmDeleteScene = async () => {
    if (!sceneToDelete) return;
    const sceneId = sceneToDelete;
    setSceneToDelete(null);
    clearError();
    setLocalError("");
    if (!(await deleteScene(sceneId))) {
      setLocalError("Failed to delete scene. Please try again.");
    }
  };

  const sortedScenes = currentGame
    ? [...currentGame.scenes].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    : [];

  const moveScene = async (sceneId: string, direction: "up" | "down") => {
    if (!currentGame) return;
    const scenes = [...sortedScenes];
    const index = scenes.findIndex((s) => s.id === sceneId);
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (index === -1 || newIndex < 0 || newIndex >= scenes.length) return;

    [scenes[index], scenes[newIndex]] = [scenes[newIndex], scenes[index]];
    const success = await updateGame(currentGame.id, {
      scenes: scenes.map((scene, position) => ({ ...scene, position })),
    });
    if (!success) setLocalError("Failed to update scene order");
  };

  const toggleSceneExpanded = (sceneId: string) => {
    setExpandedScenes((prev) => {
      const next = new Set(prev);
      if (next.has(sceneId)) next.delete(sceneId);
      else next.add(sceneId);
      return next;
    });
  };

  const handleObjectSelect = (objectId: string, sceneId: string) => {
    const scene = currentGame?.scenes.find((s) => s.id === sceneId);
    if (scene && currentScene?.id !== sceneId) setCurrentScene(scene);
    setSelectedObjectId(objectId);
    setSelectedTool("select");
  };

  const handleObjectDeleteRequest = (objectId: string) => {
    // The object may belong to any scene (it can be deleted from the scene list)
    const obj = currentGame?.scenes
      .flatMap((scene) => scene.interactiveObjects)
      .find((o) => o.id === objectId);
    if (obj) setObjectToDelete({ id: objectId, name: obj.properties.name });
  };

  const handleObjectDeleteConfirm = async () => {
    if (!objectToDelete) return;
    try {
      if (await deleteInteractiveObject(objectToDelete.id)) {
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

  /** Opens the game player, remembering the editor UI for the way back. */
  const openPlayer = (startSceneId?: string) => {
    if (!currentGame) return;
    const editorState: EditorState = {
      sceneId: currentScene?.id || null,
      selectedTool,
      selectedObjectId,
      expandedScenes: Array.from(expandedScenes),
      isSceneListCollapsed,
      isSettingsExpanded,
      panelStates,
    };
    navigate(`/play/${currentGame.id}`, {
      state: { from: "editor", startSceneId, editorState },
    });
  };

  if (isLoading) {
    return <LoadingScreen message="Jeu en chargement..." />;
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
  const openCreateScene = () => setSceneForm({ mode: "create" });

  return (
    <div className="h-screen w-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden fixed inset-0 pt-16">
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
        onPreviewScene={() => currentScene && openPlayer(currentScene.id)}
        onTestGame={() => openPlayer()}
        onPublish={handlePublish}
      />

      {displayError && (
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 pb-4">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded-lg">
            <AlertCircle className="h-4 w-4" />
            <span>{displayError}</span>
          </div>
        </div>
      )}

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Sidebar - collapsible scene list */}
        <div
          className={`bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col flex-shrink-0 overflow-hidden transition-all duration-300 ${
            isSceneListCollapsed ? "w-0" : "w-80"
          }`}
        >
          {!isSceneListCollapsed && (
            <>
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900 dark:text-white flex items-center">
                    <Layers className="h-4 w-4 mr-2" />
                    Scènes
                  </h3>
                  <button
                    onClick={openCreateScene}
                    className="p-1 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
                    title="Créer une scène"
                    disabled={isCreatingScene}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                className="flex-1 overflow-y-auto min-h-0"
                style={{
                  marginBottom:
                    settingsPanelHeight > 0 ? `${settingsPanelHeight + 20}px` : "0px",
                }}
              >
                <SceneList
                  scenes={sortedScenes}
                  currentSceneId={currentScene?.id}
                  selectedObjectId={selectedObjectId}
                  expandedScenes={expandedScenes}
                  isCreatingScene={isCreatingScene}
                  onCreateScene={openCreateScene}
                  onSelectScene={(scene) => {
                    setCurrentScene(scene);
                    setSelectedObjectId(null);
                  }}
                  onMoveScene={moveScene}
                  onEditScene={(scene) =>
                    setSceneForm({
                      mode: "edit",
                      sceneId: scene.id,
                      initial: {
                        name: scene.name,
                        backgroundImage: scene.backgroundImage,
                      },
                    })
                  }
                  onDeleteScene={setSceneToDelete}
                  onToggleExpanded={toggleSceneExpanded}
                  onSelectObject={handleObjectSelect}
                  onDeleteObject={handleObjectDeleteRequest}
                />
              </div>

              {/* Game settings, opening upwards */}
              <div className="border-t border-gray-200 dark:border-gray-700 flex-shrink-0 relative">
                <button
                  onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
                  className="w-full px-4 py-3 flex items-center justify-between text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center">
                    <Settings className="h-4 w-4 mr-2" />
                    <span className="font-medium">Paramètres du jeu</span>
                  </div>
                  {isSettingsExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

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
                          onBlur={(e) => handleGameTitleBlur(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur();
                          }}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Description
                        </label>
                        <textarea
                          maxLength={MAX_DESCRIPTION_LENGTH}
                          value={gameDescription}
                          onChange={(e) => setGameDescription(e.target.value)}
                          onBlur={(e) => handleGameDescriptionBlur(e.target.value)}
                          className={INPUT_CLASS}
                          rows={3}
                        />
                        <div className="text-right text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {gameDescription.length} / {MAX_DESCRIPTION_LENGTH}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Main editing area */}
        <div className="flex-1 overflow-hidden min-w-0">
          {currentScene ? (
            <SceneEditor
              sceneId={currentScene.id}
              selectedTool={selectedTool}
              selectedObjectId={selectedObjectId}
              isCreatingScene={isCreatingScene}
              onObjectSelect={setSelectedObjectId}
              onObjectDeleteRequest={handleObjectDeleteRequest}
              onToolSelect={setSelectedTool}
              panelStates={panelStates}
              onPanelToggle={(section: PanelSection) =>
                setPanelStates((prev) => ({ ...prev, [section]: !prev[section] }))
              }
            />
          ) : (
            <div className="flex-1 flex items-center justify-center h-full">
              <div className="text-center">
                <Image className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Aucune scène sélectionnée
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Créez ou sélectionnez une scène pour commencer à éditer votre
                  jeu.
                </p>
                <button
                  onClick={openCreateScene}
                  disabled={isCreatingScene}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreatingScene ? "Création..." : "Créer une scène"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {sceneForm && (
        <SceneFormModal
          title={sceneForm.mode === "create" ? "Créer une scène" : "Éditer la scène"}
          submitLabel={
            sceneForm.mode === "create" ? "Créer la scène" : "Mettre à jour la scène"
          }
          initial={
            sceneForm.mode === "create"
              ? { name: "", backgroundImage: "" }
              : sceneForm.initial
          }
          isSubmitting={isCreatingScene}
          error={localError}
          onError={setLocalError}
          onSubmit={handleSceneFormSubmit}
          onCancel={closeSceneForm}
        />
      )}

      <ConfirmDialog
        isOpen={!!sceneToDelete}
        title="Supprimer la scène"
        message="Êtes-vous sûr de vouloir supprimer cette scène ? Cette action ne peut pas être annulée."
        confirmLabel="Supprimer"
        onConfirm={handleConfirmDeleteScene}
        onCancel={() => setSceneToDelete(null)}
      />

      <ConfirmDialog
        isOpen={showPublishModal}
        variant="accent"
        icon={Save}
        title={currentGame.published ? "Mettre à jour le jeu" : "Publier le jeu"}
        message={
          currentGame.published
            ? "Êtes-vous sûr de vouloir mettre à jour ce jeu ? Les modifications seront immédiatement visibles par tous les joueurs."
            : "Êtes-vous sûr de vouloir publier ce jeu ? Il sera visible par tous les utilisateurs et jouable par tout le monde."
        }
        confirmLabel={currentGame.published ? "Mettre à jour" : "Publier"}
        onConfirm={handleConfirmPublish}
        onCancel={() => setShowPublishModal(false)}
      />

      <ConfirmDialog
        isOpen={!!objectToDelete}
        title="Supprimer l'objet"
        message={`Êtes-vous sûr de vouloir supprimer "${objectToDelete?.name}" ? Cette action ne peut pas être annulée.`}
        confirmLabel="Supprimer"
        showKeyboardHint
        onConfirm={handleObjectDeleteConfirm}
        onCancel={() => setObjectToDelete(null)}
      />
    </div>
  );
};
