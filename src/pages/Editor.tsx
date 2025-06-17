import React, { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Save,
  Eye,
  Play,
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
  Square,
  Circle,
  MousePointer,
  Move,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Trash2,
  Copy,
  Check,
  Key,
  Lock,
  Package,
} from "lucide-react";
import { useGameStore } from "../stores/gameStore";
import { useAuthStore } from "../stores/authStore";
import { supabase } from "../lib/supabase";
import { SoundManager } from "../components/Editor/SoundManager";

export const Editor: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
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
    addInteractiveObject,
    updateInteractiveObject,
    deleteInteractiveObject,
    isLoading,
    error,
    clearError,
    resetStore,
  } = useGameStore();

  // UI State
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [selectedTool, setSelectedTool] = useState<
    "select" | "rectangle" | "circle" | "drag"
  >("select");
  const [selectedObject, setSelectedObject] = useState<string | null>(null);
  const [gameSettingsOpen, setGameSettingsOpen] = useState(false);

  // Modal states
  const [showCreateSceneModal, setShowCreateSceneModal] = useState(false);
  const [showEditSceneModal, setShowEditSceneModal] = useState(false);
  const [showDeleteSceneModal, setShowDeleteSceneModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [editingScene, setEditingScene] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [sceneToDelete, setSceneToDelete] = useState<string | null>(null);
  const [newSceneData, setNewSceneData] = useState({
    name: "",
    backgroundImage: "",
  });

  // Form states
  const [localError, setLocalError] = useState("");
  const [isCreatingScene, setIsCreatingScene] = useState(false);
  const [gameTitle, setGameTitle] = useState("");
  const [gameDescription, setGameDescription] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Scene editor states
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 });
  const [hasMoved, setHasMoved] = useState(false);
  const [isCreatingObject, setIsCreatingObject] = useState(false);
  const [draggedObject, setDraggedObject] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDraggingObject, setIsDraggingObject] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);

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
    return () => resetStore();
  }, [gameId, loadGame, navigate, profile, clearError, resetStore]);

  useEffect(() => {
    if (currentGame) {
      setGameTitle(currentGame.title);
      setGameDescription(currentGame.description);
    }
  }, [currentGame]);

  // Scene Editor Logic
  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (
        !currentScene ||
        selectedTool === "select" ||
        selectedTool === "drag" ||
        isCreatingObject
      )
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setStartPos({ x, y });
      setIsDrawing(true);
      setHasMoved(false);
    },
    [currentScene, selectedTool, isCreatingObject],
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (
        !isDrawing ||
        !currentScene ||
        selectedTool === "select" ||
        selectedTool === "drag" ||
        isCreatingObject
      )
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setCurrentPos({ x, y });
      if (!hasMoved) setHasMoved(true);
    },
    [isDrawing, currentScene, selectedTool, isCreatingObject, hasMoved],
  );

  const handleCanvasMouseUp = useCallback(
    async (e: React.MouseEvent) => {
      if (
        !isDrawing ||
        !currentScene ||
        selectedTool === "select" ||
        selectedTool === "drag" ||
        isCreatingObject
      )
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const endX = e.clientX - rect.left;
      const endY = e.clientY - rect.top;

      const width = Math.abs(endX - startPos.x);
      const height = Math.abs(endY - startPos.y);

      if (width > 10 && height > 10) {
        setLocalError("");
        clearError();
        setIsCreatingObject(true);

        const newObject = {
          type: "clickable",
          x: Math.round(Math.min(startPos.x, endX)),
          y: Math.round(Math.min(startPos.y, endY)),
          width: Math.round(width),
          height: Math.round(height),
          shape: selectedTool as "rectangle" | "circle",
          properties: {
            name: `Object ${currentScene.interactiveObjects.length + 1}`,
            actionType: "message",
            dialogText: "Hello! This is an interactive object.",
          },
          conditions: {},
        };

        try {
          const success = await addInteractiveObject(
            currentScene.id,
            newObject,
          );
          if (!success) {
            setLocalError("Failed to create object. Please try again.");
          }
        } catch (err) {
          setLocalError("Network error. Please check your connection.");
        } finally {
          setIsCreatingObject(false);
        }
      }

      setIsDrawing(false);
      setSelectedTool("select");
    },
    [
      isDrawing,
      currentScene,
      selectedTool,
      startPos,
      addInteractiveObject,
      clearError,
      isCreatingObject,
    ],
  );

  const handleObjectMouseDown = (e: React.MouseEvent, objectId: string) => {
    if (selectedTool !== "drag") return;

    const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);
    if (!obj) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    setDragOffset({
      x: mouseX - obj.x,
      y: mouseY - obj.y,
    });

    setDraggedObject({
      id: objectId,
      x: obj.x,
      y: obj.y,
    });

    setIsDraggingObject(true);
    setSelectedObject(objectId);
    e.stopPropagation();
  };

  const handleObjectMouseMove = useCallback(
    (e: MouseEvent) => {
      if (
        !isDraggingObject ||
        !selectedObject ||
        !currentScene ||
        !draggedObject ||
        !canvasRef.current
      )
        return;

      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const newX = Math.max(
        0,
        Math.min(mouseX - dragOffset.x, currentScene.width - 100),
      );
      const newY = Math.max(
        0,
        Math.min(mouseY - dragOffset.y, currentScene.height - 100),
      );

      setDraggedObject((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          x: Math.round(newX),
          y: Math.round(newY),
        };
      });
    },
    [isDraggingObject, selectedObject, currentScene, draggedObject, dragOffset],
  );

  const handleObjectMouseUp = useCallback(async () => {
    if (!draggedObject) return;

    try {
      const success = await updateInteractiveObject(draggedObject.id, {
        x: draggedObject.x,
        y: draggedObject.y,
      });
      if (!success) {
        setLocalError("Failed to update object position. Please try again.");
      }
    } catch (err) {
      setLocalError("Network error. Please check your connection.");
    }

    setIsDraggingObject(false);
    setDraggedObject(null);
  }, [draggedObject, updateInteractiveObject]);

  useEffect(() => {
    if (isDraggingObject) {
      window.addEventListener("mousemove", handleObjectMouseMove);
      window.addEventListener("mouseup", handleObjectMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleObjectMouseMove);
      window.removeEventListener("mouseup", handleObjectMouseUp);
    };
  }, [isDraggingObject, handleObjectMouseMove, handleObjectMouseUp]);

  const handleObjectClick = (objectId: string) => {
    if (selectedTool === "select") {
      setSelectedObject(objectId);
      setRightSidebarOpen(true);
    }
  };

  // Scene Management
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
      } else {
        setLocalError("Failed to create scene. Please try again.");
      }
    } catch (err) {
      setLocalError("Network error. Please check your connection.");
    } finally {
      setIsCreatingScene(false);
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

  const handleEditScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScene || !editingScene.name.trim()) return;

    setLocalError("");

    try {
      const success = await updateScene(editingScene.id, {
        name: editingScene.name.trim(),
      });

      if (success) {
        setEditingScene(null);
        setShowEditSceneModal(false);
      } else {
        setLocalError("Failed to update scene. Please try again.");
      }
    } catch (err) {
      setLocalError("Network error. Please check your connection.");
    }
  };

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

    let newIndex = direction === "up" ? index - 1 : index + 1;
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

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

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

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && file.type.startsWith("image/")) {
        setSelectedFile(file);
        try {
          const publicUrl = await handleFileUpload(file);
          setNewSceneData((prev) => ({ ...prev, backgroundImage: publicUrl }));
        } catch (err) {
          setLocalError("Error uploading image.");
        }
      }
    },
    [],
  );

  // Cleanup effects
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showCreateSceneModal) {
          setShowCreateSceneModal(false);
          setLocalError("");
          setNewSceneData({ name: "", backgroundImage: "" });
        } else if (showEditSceneModal) {
          setShowEditSceneModal(false);
          setLocalError("");
          setEditingScene(null);
        } else if (selectedObject) {
          setSelectedObject(null);
          setRightSidebarOpen(false);
        }
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showCreateSceneModal, showEditSceneModal, selectedObject]);

  if (isLoading) {
    return (
      <div className="h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center overflow-hidden">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading game...</p>
        </div>
      </div>
    );
  }

  if (!currentGame) {
    return (
      <div className="h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center overflow-hidden">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {localError || "Game not found"}
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const displayError = error || localError;

  return (
    <div className="h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden">
      {/* Top Toolbar */}
      <div className="h-12 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center px-3 gap-3 flex-shrink-0">
        {/* Left Section */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/dashboard")}
            className="p-1.5 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
            className="p-1.5 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            {leftSidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <div className="h-6 w-px bg-gray-300 dark:bg-gray-600" />

          <span className="text-sm font-medium text-gray-900 dark:text-white max-w-48 truncate">
            {currentGame.title}
          </span>

          {currentScene && (
            <>
              <ChevronRight className="h-3 w-3 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400 max-w-32 truncate">
                {currentScene.name}
              </span>
            </>
          )}
        </div>

        {/* Center Tools */}
        <div className="flex-1 flex justify-center">
          <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setSelectedTool("select")}
              disabled={isCreatingObject}
              className={`p-1.5 rounded transition-colors disabled:opacity-50 ${
                selectedTool === "select"
                  ? "bg-primary-600 text-white"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
              title="Select"
            >
              <MousePointer className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSelectedTool("drag")}
              disabled={isCreatingObject}
              className={`p-1.5 rounded transition-colors disabled:opacity-50 ${
                selectedTool === "drag"
                  ? "bg-primary-600 text-white"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
              title="Move"
            >
              <Move className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSelectedTool("rectangle")}
              disabled={isCreatingObject}
              className={`p-1.5 rounded transition-colors disabled:opacity-50 ${
                selectedTool === "rectangle"
                  ? "bg-primary-600 text-white"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
              title="Rectangle"
            >
              <Square className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSelectedTool("circle")}
              disabled={isCreatingObject}
              className={`p-1.5 rounded transition-colors disabled:opacity-50 ${
                selectedTool === "circle"
                  ? "bg-primary-600 text-white"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
              title="Circle"
            >
              <Circle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2">
          {displayError && (
            <div className="flex items-center gap-1 text-red-600 dark:text-red-400 text-xs bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
              <AlertCircle className="h-3 w-3" />
              <span className="max-w-32 truncate">{displayError}</span>
            </div>
          )}

          <button
            onClick={() =>
              navigate(`/play/${currentGame.id}`, { state: { from: "editor" } })
            }
            className="flex items-center gap-1 px-2 py-1.5 text-xs text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition-colors"
          >
            <Play className="h-3 w-3" />
            <span>Test Play</span>
          </button>

          <button
            onClick={() =>
              navigate(`/play/${currentGame.id}`, {
                state: {
                  from: "editor",
                  startSceneId: currentScene?.id,
                },
              })
            }
            className="flex items-center gap-1 px-2 py-1.5 text-xs text-secondary-600 dark:text-secondary-400 hover:bg-secondary-50 dark:hover:bg-secondary-900/20 rounded transition-colors"
          >
            <Eye className="h-3 w-3" />
            <span>Preview</span>
          </button>

          <button
            onClick={() => setShowUpdateModal(true)}
            className="flex items-center gap-1 px-2 py-1.5 text-xs bg-accent-600 text-white rounded hover:bg-accent-700 transition-colors"
          >
            <Save className="h-3 w-3" />
            <span>{currentGame.published ? "Update" : "Publish"}</span>
          </button>

          <button
            onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
            className="p-1.5 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            {rightSidebarOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden min-h-0 max-h-full">
        {/* Left Sidebar */}
        {leftSidebarOpen && (
          <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full overflow-hidden relative">
            {/* Scenes Header */}
            <div className="h-10 px-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
              <span className="text-xs font-medium text-gray-900 dark:text-white flex items-center">
                <Layers className="h-3 w-3 mr-2" />
                Scenes ({currentGame.scenes.length})
              </span>
              <button
                onClick={() => setShowCreateSceneModal(true)}
                className="p-1 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition-colors"
                title="Add scene"
                disabled={isCreatingScene}
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {/* Scenes List */}
            <div className="flex-1 overflow-y-auto min-h-0 pb-10">
              {currentGame.scenes.length === 0 ? (
                <div className="p-4 text-center">
                  <Image className="h-8 w-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                    No scenes created
                  </p>
                  <button
                    onClick={() => setShowCreateSceneModal(true)}
                    disabled={isCreatingScene}
                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline disabled:opacity-50"
                  >
                    Create first scene
                  </button>
                </div>
              ) : (
                <div className="p-2 space-y-1">
                  {[...currentGame.scenes]
                    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
                    .map((scene, index, arr) => (
                      <div
                        key={scene.id}
                        className={`group flex items-center p-2 rounded cursor-pointer transition-colors ${
                          currentScene?.id === scene.id
                            ? "bg-primary-100 dark:bg-primary-900/20 text-primary-900 dark:text-primary-100"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                        onClick={() => setCurrentScene(scene)}
                      >
                        <div className="flex flex-col items-center mr-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveScene(scene.id, "up");
                            }}
                            disabled={index === 0}
                            className="p-0.5 text-gray-400 hover:text-primary-600 disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveScene(scene.id, "down");
                            }}
                            disabled={index === arr.length - 1}
                            className="p-0.5 text-gray-400 hover:text-primary-600 disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate">
                            {scene.name}
                          </div>
                          <div className="text-xs opacity-75">
                            {scene.interactiveObjects.length} objects
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingScene({
                                id: scene.id,
                                name: scene.name,
                              });
                              setShowEditSceneModal(true);
                            }}
                            className="p-1 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/20 rounded"
                            title="Edit"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSceneToDelete(scene.id);
                              setShowDeleteSceneModal(true);
                            }}
                            className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20 rounded"
                            title="Delete"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Game Settings - Fixed at bottom */}
            <div className="border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
              {gameSettingsOpen && (
                <div className="absolute bottom-10 left-0 w-64 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-lg z-20 max-h-48 overflow-y-auto">
                  <div className="p-3 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={gameTitle}
                        onChange={(e) => setGameTitle(e.target.value)}
                        onBlur={(e) => handleGameTitleChange(e.target.value)}
                        className="w-full px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Description
                      </label>
                      <textarea
                        value={gameDescription}
                        onChange={(e) => setGameDescription(e.target.value)}
                        onBlur={(e) =>
                          handleGameDescriptionChange(e.target.value)
                        }
                        className="w-full px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-1 focus:ring-primary-500 focus:border-transparent"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={() => setGameSettingsOpen(!gameSettingsOpen)}
                className="w-full h-10 px-3 flex items-center justify-between text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <span className="text-xs font-medium flex items-center">
                  <Settings2 className="h-3 w-3 mr-2" />
                  Game Settings
                </span>
                {gameSettingsOpen ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Canvas Area */}
        <div className="flex-1 flex items-center justify-center bg-gray-100 dark:bg-gray-900 relative overflow-hidden min-w-0 max-h-full">
          {currentScene ? (
            <div
              ref={canvasRef}
              className="relative bg-white dark:bg-gray-800 rounded shadow-lg"
              style={{
                width: Math.min(
                  currentScene.width,
                  window.innerWidth -
                    (leftSidebarOpen ? 256 : 0) -
                    (rightSidebarOpen ? 320 : 0) -
                    64,
                ),
                height: Math.min(
                  currentScene.height,
                  window.innerHeight - 48 - 64,
                ),
                backgroundImage: currentScene.backgroundImage
                  ? `url(${currentScene.backgroundImage})`
                  : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
                cursor:
                  selectedTool === "select"
                    ? "default"
                    : selectedTool === "drag"
                      ? "grab"
                      : isCreatingObject
                        ? "wait"
                        : "crosshair",
              }}
              onMouseDown={handleCanvasMouseDown}
              onMouseUp={handleCanvasMouseUp}
              onMouseMove={handleCanvasMouseMove}
            >
              {/* Interactive Objects */}
              {currentScene.interactiveObjects.map((obj) => {
                const isDragged = draggedObject?.id === obj.id;
                const displayX = isDragged ? draggedObject.x : obj.x;
                const displayY = isDragged ? draggedObject.y : obj.y;

                return (
                  <div
                    key={obj.id}
                    className={`absolute border-2 transition-all ${
                      selectedObject === obj.id
                        ? "border-primary-500 bg-primary-100/50"
                        : "border-primary-300 bg-primary-50/30 hover:border-primary-400"
                    } ${
                      obj.shape === "circle" ? "rounded-full" : "rounded"
                    } ${selectedTool === "select" ? "cursor-pointer" : selectedTool === "drag" ? "cursor-move" : "pointer-events-none"}`}
                    style={{
                      left: displayX,
                      top: displayY,
                      width: obj.width,
                      height: obj.height,
                      backgroundImage: obj.properties?.sprite
                        ? `url(${obj.properties.sprite})`
                        : undefined,
                      backgroundSize: "contain",
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat",
                      transform: obj.properties?.spriteScale
                        ? `scale(${obj.properties.spriteScale})`
                        : undefined,
                    }}
                    onMouseDown={(e) => handleObjectMouseDown(e, obj.id)}
                    onClick={() => handleObjectClick(obj.id)}
                  >
                    {selectedObject === obj.id && (
                      <>
                        <div className="absolute -top-6 left-0 text-xs bg-primary-600 text-white px-2 py-1 rounded whitespace-nowrap">
                          {obj.properties.name}
                        </div>
                        <div className="absolute -bottom-6 left-0 text-xs bg-gray-600 text-white px-2 py-1 rounded whitespace-nowrap">
                          {obj.properties.actionType}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {/* Drawing Preview */}
              {isDrawing &&
                selectedTool !== "select" &&
                selectedTool !== "drag" &&
                hasMoved && (
                  <div
                    className="absolute border-2 border-primary-500 bg-primary-100/50"
                    style={{
                      left: Math.min(startPos.x, currentPos.x),
                      top: Math.min(startPos.y, currentPos.y),
                      width: Math.abs(currentPos.x - startPos.x),
                      height: Math.abs(currentPos.y - startPos.y),
                      borderRadius: selectedTool === "circle" ? "50%" : "0",
                    }}
                  />
                )}

              {/* Empty State */}
              {currentScene.interactiveObjects.length === 0 &&
                !isCreatingObject && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <Plus className="h-8 w-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        Select a tool and click to add objects
                      </p>
                    </div>
                  </div>
                )}

              {/* Creating Object Overlay */}
              {isCreatingObject && (
                <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
                  <div className="bg-white dark:bg-gray-800 p-3 rounded shadow-lg">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-500 mx-auto mb-2"></div>
                    <p className="text-xs text-gray-600 dark:text-gray-300">
                      Creating object...
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center">
              <Image className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No scene selected
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Create or select a scene to start editing your game.
              </p>
              <button
                onClick={() => setShowCreateSceneModal(true)}
                disabled={isCreatingScene}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {isCreatingScene ? "Creating..." : "Create Scene"}
              </button>
            </div>
          )}
        </div>

        {/* Right Sidebar - Object Properties */}
        {rightSidebarOpen && selectedObject && (
          <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden h-full">
            <div className="h-10 px-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
              <span className="text-xs font-medium text-gray-900 dark:text-white">
                Object Properties
              </span>
              <button
                onClick={() => {
                  setSelectedObject(null);
                  setRightSidebarOpen(false);
                }}
                className="p-1 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto min-h-0">
              <ObjectPropertiesPanel
                objectId={selectedObject}
                onClose={() => {
                  setSelectedObject(null);
                  setRightSidebarOpen(false);
                }}
                onDelete={async () => {
                  if (selectedObject) {
                    clearError();
                    const success =
                      await deleteInteractiveObject(selectedObject);
                    if (success) {
                      setSelectedObject(null);
                      setRightSidebarOpen(false);
                    } else {
                      setLocalError(
                        "Failed to delete object. Please try again.",
                      );
                    }
                  }
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Create Scene Modal */}
      {showCreateSceneModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Create Scene
            </h3>
            <form onSubmit={handleCreateScene} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Scene name *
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
                  Background image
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
                          <X className="h-4 w-4" />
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
                        PNG, JPG, GIF up to 10MB
                      </p>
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
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
                >
                  {isCreatingScene ? "Creating..." : "Create Scene"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateSceneModal(false);
                    setLocalError("");
                    setNewSceneData({ name: "", backgroundImage: "" });
                  }}
                  disabled={isCreatingScene}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Scene Modal */}
      {showEditSceneModal && editingScene && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Edit Scene
            </h3>
            <form onSubmit={handleEditScene} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Scene name *
                </label>
                <input
                  type="text"
                  required
                  value={editingScene.name}
                  onChange={(e) =>
                    setEditingScene({ ...editingScene, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter scene name..."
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
                  Update Scene
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditSceneModal(false);
                    setLocalError("");
                    setEditingScene(null);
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Delete Scene
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to delete this scene? This action cannot be
              undone.
            </p>
            <div className="flex items-center space-x-3">
              <button
                onClick={async () => {
                  if (sceneToDelete) {
                    await handleDeleteScene(sceneToDelete);
                    setShowDeleteSceneModal(false);
                    setSceneToDelete(null);
                  }
                }}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
              <button
                onClick={() => {
                  setShowDeleteSceneModal(false);
                  setSceneToDelete(null);
                }}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Modal */}
      {showUpdateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {currentGame?.published ? "Update Game" : "Publish Game"}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              {currentGame?.published
                ? "Update this game with your latest changes?"
                : "Publish this game to make it available to all players?"}
            </p>
            {currentGame && currentGame.scenes.length === 0 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg mb-4">
                <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                  ⚠️ Your game needs at least one scene before publishing.
                </p>
              </div>
            )}
            <div className="flex items-center space-x-3">
              <button
                onClick={async () => {
                  if (currentGame) {
                    await publishGame(currentGame.id);
                    setShowUpdateModal(false);
                  }
                }}
                disabled={currentGame?.scenes.length === 0}
                className="flex-1 px-4 py-2 bg-accent-600 text-white rounded-lg hover:bg-accent-700 transition-colors disabled:opacity-50"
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
    </div>
  );
};

// Full Object Properties Panel component with ALL original features
const ObjectPropertiesPanel: React.FC<{
  objectId: string;
  onClose: () => void;
  onDelete: () => Promise<void>;
}> = ({ objectId, onClose, onDelete }) => {
  const { currentScene, currentGame, updateInteractiveObject, clearError } =
    useGameStore();
  const [localError, setLocalError] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localProperties, setLocalProperties] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);

  useEffect(() => {
    if (obj) {
      setLocalProperties(obj.properties);
    }
  }, [obj]);

  if (!obj) return null;

  const handlePropertyChange = (property: string, value: any) => {
    setLocalProperties((prev: any) => ({
      ...prev,
      [property]: value,
    }));
  };

  const handleSoundPropertyChange = async (property: string, value: any) => {
    console.log("🎵 Updating sound property:", { property, value });
    setLocalProperties((prev: any) => ({
      ...prev,
      [property]: value,
    }));

    setLocalError("");
    clearError();

    const success = await updateInteractiveObject(objectId, {
      properties: {
        ...localProperties,
        [property]: value,
      },
    });

    if (!success) {
      setLocalError("Failed to update sound property. Please try again.");
      setLocalProperties((prev: any) => ({
        ...prev,
        [property]: (obj.properties as any)[property] || "",
      }));
    } else {
      console.log("✅ Sound property saved successfully");
    }
  };

  const handleBlur = async () => {
    if (!localProperties) return;

    setLocalError("");
    clearError();

    const success = await updateInteractiveObject(objectId, {
      properties: localProperties,
    });

    if (!success) {
      setLocalError("Failed to update object properties. Please try again.");
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(type);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    await onDelete();
    setShowDeleteConfirm(false);
  };

  return (
    <div className="space-y-4 p-4">
      {/* Object ID */}
      <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-purple-700 dark:text-purple-300">
            Object ID
          </label>
          <button
            onClick={() => copyToClipboard(obj.id, "full")}
            className="flex items-center space-x-1 px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
          >
            {copiedId === "full" ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>{copiedId === "full" ? "Copied!" : "Copy"}</span>
          </button>
        </div>
        <div className="font-mono text-sm text-purple-800 dark:text-purple-200 bg-white dark:bg-gray-800 p-2 rounded border break-all">
          {obj.id}
        </div>
        <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
          Use this ID to reference this object in conditions or actions
        </p>
      </div>

      {/* Available Objects */}
      {currentScene?.interactiveObjects &&
        currentScene.interactiveObjects.length > 1 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
            <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
              Available objects in this scene
            </h4>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {currentScene?.interactiveObjects
                .filter((o) => o.id !== obj.id)
                .map((otherObj) => (
                  <div
                    key={otherObj.id}
                    className="flex items-center justify-between text-xs bg-white dark:bg-gray-800 p-2 rounded"
                  >
                    <span className="text-gray-700 dark:text-gray-300 truncate">
                      {otherObj.properties.name}
                    </span>
                    <button
                      onClick={() => copyToClipboard(otherObj.id, otherObj.id)}
                      className="flex items-center space-x-1 px-1 py-0.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-800/30 rounded transition-colors"
                    >
                      {copiedId === otherObj.id ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

      {localError && (
        <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
          {localError}
        </div>
      )}

      {/* Basic Properties */}
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Object Name
          </label>
          <input
            type="text"
            value={localProperties?.name || ""}
            onChange={(e) => handlePropertyChange("name", e.target.value)}
            onBlur={handleBlur}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Action Type
          </label>
          <select
            value={localProperties?.actionType || "message"}
            onChange={(e) => handlePropertyChange("actionType", e.target.value)}
            onBlur={handleBlur}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="message">Show Message</option>
            <option value="collect">Collect Item</option>
            <option value="scene_change">Change Scene</option>
            <option value="dialog">Show Dialog</option>
            <option value="password">Password Test</option>
            <option value="use_item">Use Item</option>
            <option value="sequence">Sequence</option>
            <option value="switch">Switch</option>
          </select>
        </div>

        {/* Delete when complete checkbox */}
        <div className="flex items-center mt-2">
          <input
            type="checkbox"
            id="deleteWhenComplete"
            checked={localProperties?.deleteWhenComplete || false}
            onChange={(e) =>
              handlePropertyChange("deleteWhenComplete", e.target.checked)
            }
            onBlur={handleBlur}
            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
          />
          <label
            htmlFor="deleteWhenComplete"
            className="ml-2 block text-sm text-gray-700 dark:text-gray-300"
          >
            Delete object when action is completed
            {localProperties?.actionType === "password" && (
              <span className="ml-1 text-xs text-primary-600 dark:text-primary-400">
                (Recommended for password actions)
              </span>
            )}
          </label>
        </div>

        {(localProperties?.actionType === "message" ||
          localProperties?.actionType === "dialog") && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {localProperties?.actionType === "message"
                ? "Message"
                : "Dialog Text"}
            </label>
            <textarea
              value={localProperties?.dialogText || ""}
              onChange={(e) =>
                handlePropertyChange("dialogText", e.target.value)
              }
              onBlur={handleBlur}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={3}
            />
          </div>
        )}

        {localProperties?.actionType === "password" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Password
              </label>
              <input
                type="text"
                value={localProperties?.password || ""}
                onChange={(e) =>
                  handlePropertyChange("password", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Password required"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Password Prompt
              </label>
              <input
                type="text"
                value={localProperties?.passwordPrompt || ""}
                onChange={(e) =>
                  handlePropertyChange("passwordPrompt", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Enter the password:"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Success Message
              </label>
              <input
                type="text"
                value={localProperties?.successMessage || ""}
                onChange={(e) =>
                  handlePropertyChange("successMessage", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Correct password!"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Failure Message
              </label>
              <input
                type="text"
                value={localProperties?.failureMessage || ""}
                onChange={(e) =>
                  handlePropertyChange("failureMessage", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Incorrect password."
              />
            </div>
          </>
        )}

        {localProperties?.actionType === "use_item" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Required Item (ID)
              </label>
              <input
                type="text"
                value={localProperties?.requiredItem || ""}
                onChange={(e) =>
                  handlePropertyChange("requiredItem", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="ID of the required item"
              />
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={localProperties?.consumeItem || false}
                onChange={(e) =>
                  handlePropertyChange("consumeItem", e.target.checked)
                }
                onBlur={handleBlur}
                className="mr-2"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Consume the used item
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Use Item Message
              </label>
              <input
                type="text"
                value={localProperties?.useItemMessage || ""}
                onChange={(e) =>
                  handlePropertyChange("useItemMessage", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Item used successfully!"
              />
            </div>
          </>
        )}

        {localProperties?.actionType === "sequence" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sequence ID
              </label>
              <input
                type="text"
                value={localProperties?.sequenceId || ""}
                onChange={(e) =>
                  handlePropertyChange("sequenceId", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="sequence1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Position in Sequence
              </label>
              <input
                type="number"
                min="1"
                value={localProperties?.sequencePosition || 1}
                onChange={(e) =>
                  handlePropertyChange(
                    "sequencePosition",
                    parseInt(e.target.value),
                  )
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={localProperties?.sequenceResetOnError || false}
                onChange={(e) =>
                  handlePropertyChange("sequenceResetOnError", e.target.checked)
                }
                onBlur={handleBlur}
                className="mr-2"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Reset sequence on error
              </span>
            </div>
          </>
        )}

        {localProperties?.actionType === "collect" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Item ID (optional)
              </label>
              <input
                type="text"
                value={localProperties?.collectibleId || ""}
                onChange={(e) =>
                  handlePropertyChange("collectibleId", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Leave blank to use the object name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Item Description
              </label>
              <textarea
                value={localProperties?.description || ""}
                onChange={(e) =>
                  handlePropertyChange("description", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={2}
                placeholder="Describe the object..."
              />
            </div>
          </>
        )}

        {localProperties?.actionType === "scene_change" && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Target Scene
            </label>
            <select
              value={localProperties?.targetSceneId || ""}
              onChange={(e) =>
                handlePropertyChange("targetSceneId", e.target.value)
              }
              onBlur={handleBlur}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Select a scene...</option>
              {currentGame?.scenes.map((scene) => (
                <option key={scene.id} value={scene.id}>
                  {scene.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Conditional Settings */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
            <h4 className="text-sm font-medium text-orange-700 dark:text-orange-300 mb-3">
              🔒 Conditional Settings
            </h4>
            <p className="text-xs text-orange-600 dark:text-orange-400 mb-3">
              Define conditions for this action to be available
            </p>

            <div className="space-y-3">
              <div className="flex items-center">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={localProperties?.isHidden || false}
                    onChange={(e) =>
                      handlePropertyChange("isHidden", e.target.checked)
                    }
                    onBlur={handleBlur}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Hidden by default
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Required items in inventory (IDs separated by commas)
                </label>
                <input
                  type="text"
                  value={
                    localProperties?.enableConditions?.requiredItems?.join(
                      ", ",
                    ) || ""
                  }
                  onChange={(e) =>
                    handlePropertyChange("enableConditions", {
                      ...localProperties?.enableConditions,
                      requiredItems: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="item1, item2, item3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Objects that must have been clicked (IDs separated by commas)
                </label>
                <input
                  type="text"
                  value={
                    localProperties?.enableConditions?.requiredClicks?.join(
                      ", ",
                    ) || ""
                  }
                  onChange={(e) =>
                    handlePropertyChange("enableConditions", {
                      ...localProperties?.enableConditions,
                      requiredClicks: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="obj1, obj2, obj3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Switches that must be activated (IDs separated by commas)
                </label>
                <input
                  type="text"
                  value={
                    localProperties?.enableConditions?.requiredSwitches?.join(
                      ", ",
                    ) || ""
                  }
                  onChange={(e) =>
                    handlePropertyChange("enableConditions", {
                      ...localProperties?.enableConditions,
                      requiredSwitches: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="switch1, switch2, switch3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Message if conditions not met
                </label>
                <input
                  type="text"
                  value={localProperties?.enableConditions?.failMessage || ""}
                  onChange={(e) =>
                    handlePropertyChange("enableConditions", {
                      ...localProperties?.enableConditions,
                      failMessage: e.target.value,
                    })
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Custom message when conditions are not met"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sound Settings */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
            <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-3">
              🔊 Sound Settings
            </h4>
            <p className="text-xs text-blue-600 dark:text-blue-400 mb-3">
              Add audio feedback for different actions
            </p>

            <div className="space-y-4">
              <div>
                <SoundManager
                  title="Click Sound"
                  selectedSound={localProperties?.clickSound || ""}
                  onSoundSelect={(url) =>
                    handleSoundPropertyChange("clickSound", url)
                  }
                />
              </div>

              {["password", "sequence", "use_item", "switch"].includes(
                localProperties?.actionType,
              ) && (
                <div>
                  <SoundManager
                    title="Success Sound"
                    selectedSound={localProperties?.successSound || ""}
                    onSoundSelect={(url) =>
                      handleSoundPropertyChange("successSound", url)
                    }
                  />
                </div>
              )}

              {["password", "sequence", "use_item"].includes(
                localProperties?.actionType,
              ) && (
                <div>
                  <SoundManager
                    title="Error Sound"
                    selectedSound={localProperties?.errorSound || ""}
                    onSoundSelect={(url) =>
                      handleSoundPropertyChange("errorSound", url)
                    }
                  />
                </div>
              )}

              {localProperties?.actionType === "collect" && (
                <div>
                  <SoundManager
                    title="Collect Sound"
                    selectedSound={localProperties?.collectSound || ""}
                    onSoundSelect={(url) =>
                      handleSoundPropertyChange("collectSound", url)
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Advanced Settings */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
          >
            <Settings className="h-4 w-4" />
            <span>Advanced Settings</span>
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Position X
                  </label>
                  <input
                    type="number"
                    value={obj.x || 0}
                    onChange={(e) =>
                      updateInteractiveObject(objectId, {
                        x: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Position Y
                  </label>
                  <input
                    type="number"
                    value={obj.y || 0}
                    onChange={(e) =>
                      updateInteractiveObject(objectId, {
                        y: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Width
                  </label>
                  <input
                    type="number"
                    value={obj.width || 0}
                    onChange={(e) =>
                      updateInteractiveObject(objectId, {
                        width: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Height
                  </label>
                  <input
                    type="number"
                    value={obj.height || 0}
                    onChange={(e) =>
                      updateInteractiveObject(objectId, {
                        height: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sprite Settings */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
            <h4 className="text-sm font-medium text-green-700 dark:text-green-300 mb-3">
              🎨 Sprite Settings
            </h4>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Sprite URL
                </label>
                <input
                  type="text"
                  value={localProperties?.sprite || ""}
                  onChange={(e) =>
                    handlePropertyChange("sprite", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="https://example.com/sprite.png"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Sprite Scale
                </label>
                <input
                  type="number"
                  value={localProperties?.spriteScale || 1}
                  onChange={(e) =>
                    handlePropertyChange(
                      "spriteScale",
                      parseFloat(e.target.value),
                    )
                  }
                  onBlur={handleBlur}
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              {localProperties?.sprite && (
                <div className="mt-2">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Preview:
                  </p>
                  <div className="relative bg-gray-100 dark:bg-gray-700 rounded-lg p-2 w-32 h-32 mx-auto">
                    <img
                      src={localProperties.sprite}
                      alt="Sprite preview"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src =
                          "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1pbWFnZS1vZmYiPjxsaW5lIHgxPSIyIiB5MT0iMiIgeDI9IjIyIiB5Mj0iMjIiLz48cGF0aCBkPSJNMTAuNSAxMC41IDQgNSIvPjxwYXRoIGQ9Im0xNCAxNCA1IDUiLz48cGF0aCBkPSJNMTYuNSA3LjVDMTggOSAyMSAxMi41IDIxIDEyLjVjMCAwLTEuODggMi0zLjUgMy41Ii8+PHBhdGggZD0iTTIgMTIuNUMyIDEyLjUgNS41IDcgOS41IDVNNSAyMWgxNC4zNGE0IDQgMCAwIDAgMS42Ni03LjI1TTMgM2gxOCIvPjwvc3ZnPg==";
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Button */}
      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={handleDeleteClick}
          className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          <span>Delete Object</span>
        </button>
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full mx-4">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Delete Object
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Are you sure you want to delete "{obj.properties.name}"? This
                action cannot be undone.
              </p>
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Delete Object
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
