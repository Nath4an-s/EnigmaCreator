import { useReducer, useCallback, useMemo } from 'react';
import type { Scene, InteractiveObject } from '../types';

// Editor State Types
export interface EditorUIState {
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  selectedTool: 'select' | 'rectangle' | 'circle' | 'drag';
  selectedObject: string | null;
  gameSettingsOpen: boolean;
  showObjectIds: boolean;
  isPanelOpen: boolean;
}

export interface EditorCanvasState {
  isDrawing: boolean;
  startPos: { x: number; y: number };
  currentPos: { x: number; y: number };
  hasMoved: boolean;
  isCreatingObject: boolean;
  isDraggingObject: boolean;
  draggedObject: { id: string; x: number; y: number } | null;
  dragOffset: { x: number; y: number };
  isResizing: boolean;
  resizeDirection: 'nw' | 'ne' | 'sw' | 'se' | null;
  resizingObject: {
    id: string;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    newX: number;
    newY: number;
    newWidth: number;
    newHeight: number;
  } | null;
}

export interface EditorModalState {
  showCreateSceneModal: boolean;
  showEditSceneModal: boolean;
  showDeleteSceneModal: boolean;
  showUpdateModal: boolean;
  showDeleteConfirm: boolean;
  editingScene: { id: string; name: string } | null;
  sceneToDelete: string | null;
}

export interface EditorFormState {
  localError: string;
  isCreatingScene: boolean;
  newSceneData: {
    name: string;
    backgroundImage: string;
  };
  gameTitle: string;
  gameDescription: string;
  isDragging: boolean;
  selectedFile: File | null;
}

export interface EditorState {
  ui: EditorUIState;
  canvas: EditorCanvasState;
  modals: EditorModalState;
  forms: EditorFormState;
}

// Action Types
export type EditorAction =
  // UI Actions
  | { type: 'TOGGLE_SIDEBAR'; payload: 'left' | 'right' }
  | { type: 'SET_SIDEBAR'; payload: { side: 'left' | 'right'; open: boolean } }
  | { type: 'SET_TOOL'; payload: EditorUIState['selectedTool'] }
  | { type: 'SET_SELECTED_OBJECT'; payload: string | null }
  | { type: 'TOGGLE_GAME_SETTINGS' }
  | { type: 'TOGGLE_OBJECT_IDS' }
  | { type: 'SET_PANEL_OPEN'; payload: boolean }

  // Canvas Actions
  | { type: 'START_DRAWING'; payload: { x: number; y: number } }
  | { type: 'UPDATE_DRAWING'; payload: { x: number; y: number } }
  | { type: 'STOP_DRAWING' }
  | { type: 'SET_CREATING_OBJECT'; payload: boolean }
  | { type: 'START_DRAGGING_OBJECT'; payload: { id: string; x: number; y: number; offset: { x: number; y: number } } }
  | { type: 'UPDATE_DRAGGING_OBJECT'; payload: { x: number; y: number } }
  | { type: 'STOP_DRAGGING_OBJECT' }
  | { type: 'START_RESIZING'; payload: { id: string; direction: 'nw' | 'ne' | 'sw' | 'se'; object: any } }
  | { type: 'UPDATE_RESIZING'; payload: { newX: number; newY: number; newWidth: number; newHeight: number } }
  | { type: 'STOP_RESIZING' }
  | { type: 'RESET_CANVAS' }

  // Modal Actions
  | { type: 'SHOW_MODAL'; payload: keyof EditorModalState }
  | { type: 'HIDE_MODAL'; payload: keyof EditorModalState }
  | { type: 'SET_EDITING_SCENE'; payload: { id: string; name: string } | null }
  | { type: 'SET_SCENE_TO_DELETE'; payload: string | null }

  // Form Actions
  | { type: 'SET_LOCAL_ERROR'; payload: string }
  | { type: 'CLEAR_LOCAL_ERROR' }
  | { type: 'SET_CREATING_SCENE'; payload: boolean }
  | { type: 'UPDATE_NEW_SCENE_DATA'; payload: Partial<EditorFormState['newSceneData']> }
  | { type: 'RESET_NEW_SCENE_DATA' }
  | { type: 'SET_GAME_TITLE'; payload: string }
  | { type: 'SET_GAME_DESCRIPTION'; payload: string }
  | { type: 'SET_DRAGGING_FILE'; payload: boolean }
  | { type: 'SET_SELECTED_FILE'; payload: File | null }

  // Batch Actions
  | { type: 'RESET_ALL' }
  | { type: 'BATCH_UPDATE'; payload: Partial<EditorState> };

// Initial State
const initialState: EditorState = {
  ui: {
    leftSidebarOpen: true,
    rightSidebarOpen: false,
    selectedTool: 'select',
    selectedObject: null,
    gameSettingsOpen: false,
    showObjectIds: false,
    isPanelOpen: false,
  },
  canvas: {
    isDrawing: false,
    startPos: { x: 0, y: 0 },
    currentPos: { x: 0, y: 0 },
    hasMoved: false,
    isCreatingObject: false,
    isDraggingObject: false,
    draggedObject: null,
    dragOffset: { x: 0, y: 0 },
    isResizing: false,
    resizeDirection: null,
    resizingObject: null,
  },
  modals: {
    showCreateSceneModal: false,
    showEditSceneModal: false,
    showDeleteSceneModal: false,
    showUpdateModal: false,
    showDeleteConfirm: false,
    editingScene: null,
    sceneToDelete: null,
  },
  forms: {
    localError: '',
    isCreatingScene: false,
    newSceneData: {
      name: '',
      backgroundImage: '',
    },
    gameTitle: '',
    gameDescription: '',
    isDragging: false,
    selectedFile: null,
  },
};

// Reducer
function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    // UI Actions
    case 'TOGGLE_SIDEBAR':
      return {
        ...state,
        ui: {
          ...state.ui,
          [`${action.payload}SidebarOpen`]: !state.ui[`${action.payload}SidebarOpen` as keyof EditorUIState],
        },
      };

    case 'SET_SIDEBAR':
      return {
        ...state,
        ui: {
          ...state.ui,
          [`${action.payload.side}SidebarOpen`]: action.payload.open,
        },
      };

    case 'SET_TOOL':
      return {
        ...state,
        ui: {
          ...state.ui,
          selectedTool: action.payload,
          selectedObject: action.payload === 'select' ? state.ui.selectedObject : null,
        },
      };

    case 'SET_SELECTED_OBJECT':
      return {
        ...state,
        ui: {
          ...state.ui,
          selectedObject: action.payload,
          rightSidebarOpen: action.payload ? true : state.ui.rightSidebarOpen,
          isPanelOpen: action.payload ? true : false,
        },
      };

    case 'TOGGLE_GAME_SETTINGS':
      return {
        ...state,
        ui: {
          ...state.ui,
          gameSettingsOpen: !state.ui.gameSettingsOpen,
        },
      };

    case 'TOGGLE_OBJECT_IDS':
      return {
        ...state,
        ui: {
          ...state.ui,
          showObjectIds: !state.ui.showObjectIds,
        },
      };

    case 'SET_PANEL_OPEN':
      return {
        ...state,
        ui: {
          ...state.ui,
          isPanelOpen: action.payload,
        },
      };

    // Canvas Actions
    case 'START_DRAWING':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          isDrawing: true,
          startPos: action.payload,
          currentPos: action.payload,
          hasMoved: false,
        },
      };

    case 'UPDATE_DRAWING':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          currentPos: action.payload,
          hasMoved: true,
        },
      };

    case 'STOP_DRAWING':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          isDrawing: false,
          hasMoved: false,
        },
        ui: {
          ...state.ui,
          selectedTool: 'select',
        },
      };

    case 'SET_CREATING_OBJECT':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          isCreatingObject: action.payload,
        },
      };

    case 'START_DRAGGING_OBJECT':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          isDraggingObject: true,
          draggedObject: { id: action.payload.id, x: action.payload.x, y: action.payload.y },
          dragOffset: action.payload.offset,
        },
        ui: {
          ...state.ui,
          selectedObject: action.payload.id,
        },
      };

    case 'UPDATE_DRAGGING_OBJECT':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          draggedObject: state.canvas.draggedObject ? {
            ...state.canvas.draggedObject,
            x: action.payload.x,
            y: action.payload.y,
          } : null,
        },
      };

    case 'STOP_DRAGGING_OBJECT':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          isDraggingObject: false,
          draggedObject: null,
          dragOffset: { x: 0, y: 0 },
        },
      };

    case 'START_RESIZING':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          isResizing: true,
          resizeDirection: action.payload.direction,
          resizingObject: {
            id: action.payload.id,
            startX: action.payload.object.x,
            startY: action.payload.object.y,
            startWidth: action.payload.object.width,
            startHeight: action.payload.object.height,
            newX: action.payload.object.x,
            newY: action.payload.object.y,
            newWidth: action.payload.object.width,
            newHeight: action.payload.object.height,
          },
        },
      };

    case 'UPDATE_RESIZING':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          resizingObject: state.canvas.resizingObject ? {
            ...state.canvas.resizingObject,
            newX: action.payload.newX,
            newY: action.payload.newY,
            newWidth: action.payload.newWidth,
            newHeight: action.payload.newHeight,
          } : null,
        },
      };

    case 'STOP_RESIZING':
      return {
        ...state,
        canvas: {
          ...state.canvas,
          isResizing: false,
          resizeDirection: null,
          resizingObject: null,
        },
      };

    case 'RESET_CANVAS':
      return {
        ...state,
        canvas: initialState.canvas,
      };

    // Modal Actions
    case 'SHOW_MODAL':
      return {
        ...state,
        modals: {
          ...state.modals,
          [action.payload]: true,
        },
      };

    case 'HIDE_MODAL':
      return {
        ...state,
        modals: {
          ...state.modals,
          [action.payload]: false,
        },
      };

    case 'SET_EDITING_SCENE':
      return {
        ...state,
        modals: {
          ...state.modals,
          editingScene: action.payload,
        },
      };

    case 'SET_SCENE_TO_DELETE':
      return {
        ...state,
        modals: {
          ...state.modals,
          sceneToDelete: action.payload,
        },
      };

    // Form Actions
    case 'SET_LOCAL_ERROR':
      return {
        ...state,
        forms: {
          ...state.forms,
          localError: action.payload,
        },
      };

    case 'CLEAR_LOCAL_ERROR':
      return {
        ...state,
        forms: {
          ...state.forms,
          localError: '',
        },
      };

    case 'SET_CREATING_SCENE':
      return {
        ...state,
        forms: {
          ...state.forms,
          isCreatingScene: action.payload,
        },
      };

    case 'UPDATE_NEW_SCENE_DATA':
      return {
        ...state,
        forms: {
          ...state.forms,
          newSceneData: {
            ...state.forms.newSceneData,
            ...action.payload,
          },
        },
      };

    case 'RESET_NEW_SCENE_DATA':
      return {
        ...state,
        forms: {
          ...state.forms,
          newSceneData: initialState.forms.newSceneData,
        },
      };

    case 'SET_GAME_TITLE':
      return {
        ...state,
        forms: {
          ...state.forms,
          gameTitle: action.payload,
        },
      };

    case 'SET_GAME_DESCRIPTION':
      return {
        ...state,
        forms: {
          ...state.forms,
          gameDescription: action.payload,
        },
      };

    case 'SET_DRAGGING_FILE':
      return {
        ...state,
        forms: {
          ...state.forms,
          isDragging: action.payload,
        },
      };

    case 'SET_SELECTED_FILE':
      return {
        ...state,
        forms: {
          ...state.forms,
          selectedFile: action.payload,
        },
      };

    // Batch Actions
    case 'RESET_ALL':
      return initialState;

    case 'BATCH_UPDATE':
      return {
        ...state,
        ...action.payload,
      };

    default:
      return state;
  }
}

// Custom Hook
export function useEditorState() {
  const [state, dispatch] = useReducer(editorReducer, initialState);

  // Memoized action creators
  const actions = useMemo(() => ({
    // UI Actions
    toggleSidebar: (side: 'left' | 'right') =>
      dispatch({ type: 'TOGGLE_SIDEBAR', payload: side }),

    setSidebar: (side: 'left' | 'right', open: boolean) =>
      dispatch({ type: 'SET_SIDEBAR', payload: { side, open } }),

    setTool: (tool: EditorUIState['selectedTool']) =>
      dispatch({ type: 'SET_TOOL', payload: tool }),

    setSelectedObject: (objectId: string | null) =>
      dispatch({ type: 'SET_SELECTED_OBJECT', payload: objectId }),

    toggleGameSettings: () =>
      dispatch({ type: 'TOGGLE_GAME_SETTINGS' }),

    toggleObjectIds: () =>
      dispatch({ type: 'TOGGLE_OBJECT_IDS' }),

    setPanelOpen: (open: boolean) =>
      dispatch({ type: 'SET_PANEL_OPEN', payload: open }),

    // Canvas Actions
    startDrawing: (pos: { x: number; y: number }) =>
      dispatch({ type: 'START_DRAWING', payload: pos }),

    updateDrawing: (pos: { x: number; y: number }) =>
      dispatch({ type: 'UPDATE_DRAWING', payload: pos }),

    stopDrawing: () =>
      dispatch({ type: 'STOP_DRAWING' }),

    setCreatingObject: (creating: boolean) =>
      dispatch({ type: 'SET_CREATING_OBJECT', payload: creating }),

    startDraggingObject: (id: string, x: number, y: number, offset: { x: number; y: number }) =>
      dispatch({ type: 'START_DRAGGING_OBJECT', payload: { id, x, y, offset } }),

    updateDraggingObject: (x: number, y: number) =>
      dispatch({ type: 'UPDATE_DRAGGING_OBJECT', payload: { x, y } }),

    stopDraggingObject: () =>
      dispatch({ type: 'STOP_DRAGGING_OBJECT' }),

    startResizing: (id: string, direction: 'nw' | 'ne' | 'sw' | 'se', object: any) =>
      dispatch({ type: 'START_RESIZING', payload: { id, direction, object } }),

    updateResizing: (newX: number, newY: number, newWidth: number, newHeight: number) =>
      dispatch({ type: 'UPDATE_RESIZING', payload: { newX, newY, newWidth, newHeight } }),

    stopResizing: () =>
      dispatch({ type: 'STOP_RESIZING' }),

    resetCanvas: () =>
      dispatch({ type: 'RESET_CANVAS' }),

    // Modal Actions
    showModal: (modal: keyof EditorModalState) =>
      dispatch({ type: 'SHOW_MODAL', payload: modal }),

    hideModal: (modal: keyof EditorModalState) =>
      dispatch({ type: 'HIDE_MODAL', payload: modal }),

    setEditingScene: (scene: { id: string; name: string } | null) =>
      dispatch({ type: 'SET_EDITING_SCENE', payload: scene }),

    setSceneToDelete: (sceneId: string | null) =>
      dispatch({ type: 'SET_SCENE_TO_DELETE', payload: sceneId }),

    // Form Actions
    setLocalError: (error: string) =>
      dispatch({ type: 'SET_LOCAL_ERROR', payload: error }),

    clearLocalError: () =>
      dispatch({ type: 'CLEAR_LOCAL_ERROR' }),

    setCreatingScene: (creating: boolean) =>
      dispatch({ type: 'SET_CREATING_SCENE', payload: creating }),

    updateNewSceneData: (data: Partial<EditorFormState['newSceneData']>) =>
      dispatch({ type: 'UPDATE_NEW_SCENE_DATA', payload: data }),

    resetNewSceneData: () =>
      dispatch({ type: 'RESET_NEW_SCENE_DATA' }),

    setGameTitle: (title: string) =>
      dispatch({ type: 'SET_GAME_TITLE', payload: title }),

    setGameDescription: (description: string) =>
      dispatch({ type: 'SET_GAME_DESCRIPTION', payload: description }),

    setDraggingFile: (dragging: boolean) =>
      dispatch({ type: 'SET_DRAGGING_FILE', payload: dragging }),

    setSelectedFile: (file: File | null) =>
      dispatch({ type: 'SET_SELECTED_FILE', payload: file }),

    // Batch Actions
    resetAll: () =>
      dispatch({ type: 'RESET_ALL' }),

    batchUpdate: (updates: Partial<EditorState>) =>
      dispatch({ type: 'BATCH_UPDATE', payload: updates }),
  }), []);

  // Memoized selectors
  const selectors = useMemo(() => ({
    // UI Selectors
    isLeftSidebarOpen: state.ui.leftSidebarOpen,
    isRightSidebarOpen: state.ui.rightSidebarOpen,
    selectedTool: state.ui.selectedTool,
    selectedObject: state.ui.selectedObject,
    isGameSettingsOpen: state.ui.gameSettingsOpen,
    showObjectIds: state.ui.showObjectIds,
    isPanelOpen: state.ui.isPanelOpen,

    // Canvas Selectors
    isDrawing: state.canvas.isDrawing,
    drawingBounds: {
      startPos: state.canvas.startPos,
      currentPos: state.canvas.currentPos,
      hasMoved: state.canvas.hasMoved,
    },
    isCreatingObject: state.canvas.isCreatingObject,
    isDraggingObject: state.canvas.isDraggingObject,
    draggedObject: state.canvas.draggedObject,
    dragOffset: state.canvas.dragOffset,
    isResizing: state.canvas.isResizing,
    resizeDirection: state.canvas.resizeDirection,
    resizingObject: state.canvas.resizingObject,

    // Modal Selectors
    modals: state.modals,
    editingScene: state.modals.editingScene,
    sceneToDelete: state.modals.sceneToDelete,

    // Form Selectors
    localError: state.forms.localError,
    isCreatingScene: state.forms.isCreatingScene,
    newSceneData: state.forms.newSceneData,
    gameTitle: state.forms.gameTitle,
    gameDescription: state.forms.gameDescription,
    isDraggingFile: state.forms.isDragging,
    selectedFile: state.forms.selectedFile,

    // Computed Selectors
    hasSelection: state.ui.selectedObject !== null,
    canDraw: !state.canvas.isCreatingObject && ['rectangle', 'circle'].includes(state.ui.selectedTool),
    canDrag: state.ui.selectedTool === 'drag',
    canSelect: state.ui.selectedTool === 'select',
  }), [state]);

  return {
    state,
    actions,
    selectors,
    dispatch,
  };
}

// Utility function for creating batched updates
export function createBatchedUpdate(updates: Array<() => EditorAction>): EditorAction {
  const batchedState: Partial<EditorState> = {};

  updates.forEach(updateFn => {
    const action = updateFn();
    // Apply each action to build the batched state
    // This is a simplified version - in practice you might want to apply the reducer logic
  });

  return { type: 'BATCH_UPDATE', payload: batchedState };
}

// Performance optimized hook for specific state slices
export function useEditorUIState() {
  const { selectors, actions } = useEditorState();

  return useMemo(() => ({
    // Only UI-related state and actions
    leftSidebarOpen: selectors.isLeftSidebarOpen,
    rightSidebarOpen: selectors.isRightSidebarOpen,
    selectedTool: selectors.selectedTool,
    selectedObject: selectors.selectedObject,
    gameSettingsOpen: selectors.isGameSettingsOpen,

    toggleSidebar: actions.toggleSidebar,
    setSidebar: actions.setSidebar,
    setTool: actions.setTool,
    setSelectedObject: actions.setSelectedObject,
    toggleGameSettings: actions.toggleGameSettings,
  }), [selectors, actions]);
}

export function useEditorCanvasState() {
  const { selectors, actions } = useEditorState();

  return useMemo(() => ({
    // Only canvas-related state and actions
    isDrawing: selectors.isDrawing,
    drawingBounds: selectors.drawingBounds,
    isCreatingObject: selectors.isCreatingObject,
    isDraggingObject: selectors.isDraggingObject,
    draggedObject: selectors.draggedObject,

    startDrawing: actions.startDrawing,
    updateDrawing: actions.updateDrawing,
    stopDrawing: actions.stopDrawing,
    setCreatingObject: actions.setCreatingObject,
    startDraggingObject: actions.startDraggingObject,
    updateDraggingObject: actions.updateDraggingObject,
    stopDraggingObject: actions.stopDraggingObject,
  }), [selectors, actions]);
}
