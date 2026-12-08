export type Role = "creator" | "player" | "admin";

export interface Profile {
  id: string;
  username: string;
  role: Role;
  created_at: string;
}

/** Creators and admins can access the dashboard and the editor. */
export const canCreateGames = (role?: Role) =>
  role === "creator" || role === "admin";

export interface Game {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  scenes: Scene[];
  thumbnail?: string;
  creator?: {
    id: string;
    username: string;
  };
}

export interface Scene {
  id: string;
  gameId: string;
  name: string;
  backgroundImage: string;
  position: number;
  width: number;
  height: number;
  interactiveObjects: InteractiveObject[];
}

export interface SecondaryAction {
  actionType: "message" | "collect" | "scene_change";
  // Properties for message
  dialogText?: string;
  // Properties for collect
  name?: string;
  description?: string;
  collectibleId?: string;
  sprite?: string;
  spriteScale?: number;
  collectSound?: string;
  // Properties for scene_change
  targetSceneId?: string;
}

export interface ObjectProperties {
  name: string;
  description?: string;
  targetSceneId?: string;
  dialogText?: string;
  collectibleId?: string;
  requiredItems?: string[];
  actionType:
    | "message"
    | "collect"
    | "scene_change"
    | "password"
    | "use_item"
    | "sequence"
    | "switch"
    | "inspect"
    | string;

  // Password action properties
  password?: string;
  passwordPrompt?: string;
  successMessage?: string;
  failureMessage?: string;

  // Conditional action properties
  isHidden?: boolean;
  enableConditions?: {
    requiredItems?: string[];
    requiredClicks?: string[];
    requiredSwitches?: string[];
    customCondition?: string;
    failMessage?: string;
  };

  // Use item action properties
  requiredItem?: string;
  consumeItem?: boolean;
  useItemMessage?: string;

  // Sequence action properties
  sequenceId?: string;
  sequencePosition?: number;
  sequenceResetOnError?: boolean;

  // Switch action properties
  affectedObjects?: Array<{
    sceneId: string;
    objectId: string;
    action: "show" | "hide" | "enable" | "disable";
  }>;

  // Inspect action properties
  inspectTitle?: string;
  inspectDescription?: string;
  inspectImage?: string;

  // Sound properties
  clickSound?: string;
  successSound?: string;
  errorSound?: string;
  collectSound?: string;

  // Sprite properties
  sprite?: string;
  spriteScale?: number;

  deleteWhenComplete?: boolean;
  secondaryAction?: SecondaryAction;
  hoverColor?: string;
  popupFullscreen?: boolean;
}

export interface InteractiveObject {
  id: string;
  sceneId: string;
  type: "clickable" | "collectible" | "transition" | "dialog" | string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: "rectangle" | "circle" | string;
  properties: ObjectProperties;
  conditions?: {
    requiredItems?: string[];
    clickOrder?: number;
    password?: string;
    requiredClicks?: string[];
    requiredSwitches?: string[];
    [key: string]: unknown;
  };
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  sprite?: string;
  spriteScale?: number;
}

export interface GameState {
  clickedObjects: string[];
  collectedItems: string[];
  switchStates: Record<string, boolean>;
  sequenceProgress: Record<string, number>;
  customFlags: Record<string, unknown>;
}

// --- Editor ---

export type EditorTool = "select" | "rectangle" | "circle" | "drag";
export type ResizeDirection = "nw" | "ne" | "sw" | "se";

export interface DraggedObject {
  id: string;
  x: number;
  y: number;
}

export interface ResizingObject {
  id: string;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  newX: number;
  newY: number;
  newWidth: number;
  newHeight: number;
}

/** Collapsible sections of the object properties panel. */
export type PanelSection =
  | "identifiers"
  | "basic"
  | "sprite"
  | "sound"
  | "conditional"
  | "advanced"
  | "hoverColor";

export type PanelStates = Record<PanelSection, boolean>;

export const CLOSED_PANELS: PanelStates = {
  identifiers: false,
  basic: false,
  sprite: false,
  sound: false,
  conditional: false,
  advanced: false,
  hoverColor: false,
};
