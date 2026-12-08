Enigma Creator - Project Documentation
Table of Contents

    Project Overview
    Folder Structure Overview
    File Details by Directory
    Function Documentation
    Configuration Files
    Database Schema
    Environment Setup

Project Overview

Enigma Creator is a web-based point-and-click adventure game creation platform built with React, TypeScript, and Supabase. It allows users to create interactive games with scenes, objects, puzzles, and complex conditional logic.
Tech Stack

    Frontend: React 18, TypeScript, Tailwind CSS
    Backend: Supabase (PostgreSQL + Auth + Edge Functions)
    State Management: Zustand
    Build Tool: Vite
    Icons: Lucide React
    Deployment: Vercel/Docker

Folder Structure Overview

enigma-creator/
├── .bolt/                    # Bolt configuration files
├── caddy/                    # Caddy web server configuration
├── scripts/                  # Build and deployment scripts
├── src/                      # Main application source code
│   ├── components/           # Reusable React components
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # External library configurations
│   ├── pages/               # Page-level components
│   ├── stores/              # Zustand state management
│   ├── types/               # TypeScript type definitions
│   └── utils/               # Utility functions
├── supabase/                # Database migrations and functions
└── public/                  # Static assets


Directory Purposes
Directory	Purpose	Key Features

src/components/	Reusable UI components	Auth forms, game engine, editor components
src/pages/	Route-level page components	Home, Dashboard, Editor, Games, Admin
src/stores/	Global state management	Auth, game data, player state
src/types/	TypeScript definitions	Game objects, user profiles, database types
supabase/	Database schema and functions	Migrations, edge functions, RLS policies


File Details by Directory
/src/components/
/src/components/Auth/

    LoginForm.tsx - User authentication form with password reset
    RegisterForm.tsx - Registration form (currently disabled for public use)

/src/components/Editor/

    SceneCanvas.tsx - Interactive canvas for scene editing
    PropertiesPanel.tsx - Object properties configuration panel
    ScenesList.tsx - Scene management sidebar
    GameSettings.tsx - Game configuration panel
    CreateSceneModal.tsx - Modal for creating new scenes
    EditSceneModal.tsx - Modal for editing scene properties
    DeleteSceneModal.tsx - Confirmation modal for scene deletion
    PublishModal.tsx - Game publishing confirmation modal
    SoundManager.tsx - Audio file management interface

/src/components/Editor/components/

    CanvasArea.tsx - Main canvas rendering area
    InteractiveObject.tsx - Individual object component with resize handles
    EditorHeader.tsx - Editor toolbar with tools and actions
    DeleteConfirmationDialog.tsx - Reusable deletion confirmation dialog
    SoundControls.tsx - Audio playback controls
    SoundList.tsx - List of available sound files

/src/components/Editor/hooks/

    useCanvasInteraction.ts - Canvas mouse interactions and object manipulation
    useObjectCreation.ts - Object creation workflow management
    useSoundLoader.ts - Sound file loading from GitHub repository
    useSoundPlayer.ts - Audio playback functionality

/src/components/Game/

    GameEngine.tsx - Main game runtime engine
    ItemDetailsModal.tsx - Inventory item detail viewer

/src/components/Layout/

    Header.tsx - Application header with navigation
    Layout.tsx - Main layout wrapper component
    AccountSettingsDialog.tsx - User account management modal

/src/pages/

    Home.tsx - Landing page with feature overview
    Dashboard.tsx - Creator dashboard for game management
    Editor.tsx - Main game editor interface
    Games.tsx - Public games gallery
    PlayGame.tsx - Game player interface
    AdminPanel.tsx - Admin user management interface

/src/stores/

    authStore.ts - Authentication and user profile state
    gameStore.ts - Game data and editor state management
    playerStore.ts - Game session and player progress state

/src/types/

    index.ts - All TypeScript type definitions for the application

/src/lib/

    supabase.ts - Supabase client configuration and database types

/src/hooks/

    useTheme.ts - Dark/light theme management hook

/src/utils/

    migration.ts - Data migration utilities for localStorage to Supabase



Function Documentation


Authentication Store (authStore.ts)
Core Functions

interface AuthState {
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>
  updateProfile: (updates: Partial<Profile>) => Promise<{ success: boolean; error?: string }>
  initialize: () => Promise<void>
  refreshSession: () => Promise<void>
}

login(email, password)

    Purpose: Authenticate user with email/password
    Parameters:
        email: string - User email address
        password: string - User password
    Returns: Promise<{ success: boolean; error?: string }>
    Example:

const result = await login('user@example.com', 'password123');
if (result.success) {
  // Redirect to dashboard
}

initialize()

    Purpose: Initialize authentication state on app startup
    Parameters: None
    Returns: Promise<void>
    Side Effects: Sets up auth state change listeners


Game Store (gameStore.ts)

Game Management

interface GameState {
  createGame: (title: string, description: string, creatorId: string) => Promise<Game | null>
  updateGame: (gameId: string, updates: Partial<Game>) => Promise<boolean>
  deleteGame: (gameId: string) => Promise<boolean>
  loadGame: (gameId: string) => Promise<Game | null>
}

createGame(title, description, creatorId)

    Purpose: Create a new game in the database
    Parameters:
        title: string - Game title (required)
        description: string - Game description
        creatorId: string - UUID of the creator
    Returns: Promise<Game | null> - Created game object or null on failure
    Example:

const game = await createGame('My Adventure', 'A thrilling quest', userId);

Scene Management

createScene: (gameId: string, name: string, backgroundImage: string) => Promise<Scene | null>
updateScene: (sceneId: string, updates: Partial<Scene>) => Promise<boolean>
deleteScene: (sceneId: string) => Promise<boolean>

createScene(gameId, name, backgroundImage)

    Purpose: Add a new scene to a game
    Parameters:
        gameId: string - Parent game UUID
        name: string - Scene name
        backgroundImage: string - Background image URL
    Returns: Promise<Scene | null>
    Side Effects: Updates current game scenes array

Interactive Object Management

addInteractiveObject: (sceneId: string, object: Omit<InteractiveObject, "id" | "sceneId">) => Promise<boolean>
updateInteractiveObject: (objectId: string, updates: Partial<InteractiveObject>) => Promise<boolean>
deleteInteractiveObject: (objectId: string) => Promise<boolean>

Player Store (playerStore.ts)

Game Session Management

interface PlayerState {
  startGame: (gameId: string) => void
  addToInventory: (item: InventoryItem) => void
  removeFromInventory: (itemId: string) => void
  hasItem: (itemId: string) => boolean
  addClickedObject: (objectId: string) => void
  hasClickedObject: (objectId: string) => boolean
}

startGame(gameId)

    Purpose: Initialize a fresh game session
    Parameters: gameId: string - Game to start
    Side Effects: Resets all game state (inventory, progress, flags)

addToInventory(item)

    Purpose: Add item to player inventory
    Parameters: item: InventoryItem - Item to add
    Validation: Prevents duplicate items
    Example:

addToInventory({
  id: 'key-1',
  name: 'Golden Key',
  description: 'Opens the treasure chest',
  icon: '🗝️'
});

Canvas Interaction Hook (useCanvasInteraction.ts)

Mouse Event Handling

interface CanvasInteractionReturn {
  handleCanvasMouseDown: (e: React.MouseEvent) => void
  handleCanvasMouseMove: (e: React.MouseEvent) => void
  handleObjectMouseDown: (e: React.MouseEvent, objectId: string) => void
  handleObjectClick: (objectId: string) => void
  handleResizeMouseDown: (e: React.MouseEvent, objectId: string, direction: "nw" | "ne" | "sw" | "se") => void
}

handleObjectMouseDown(e, objectId)

    Purpose: Initiate object dragging operation
    Parameters:
        e: React.MouseEvent - Mouse event
        objectId: string - Target object ID
    Side Effects: Sets drag state and calculates offset

handleResizeMouseDown(e, objectId, direction)

    Purpose: Start object resize operation
    Parameters:
        direction: "nw" | "ne" | "sw" | "se" - Resize handle direction
    Constraints: Minimum size 20x20 pixels

Game Engine (GameEngine.tsx)

Core Game Logic

interface GameEngineProps {
  game: Game
  onExit: () => void
  onSceneChange?: (sceneId: string) => void
}

handleObjectClick(obj: InteractiveObject)

    Purpose: Process player interaction with game objects
    Parameters: obj: InteractiveObject - Clicked object
    Actions Supported:
        message - Display dialog
        collect - Add to inventory
        scene_change - Navigate to new scene
        password - Prompt for password
        use_item - Use inventory item
        sequence - Sequential puzzle step
        switch - Toggle switch state
        inspect - Show detailed view

checkConditions(obj: InteractiveObject)

    Purpose: Validate if object interaction is allowed
    Parameters: obj: InteractiveObject - Object to check
    Returns: boolean - True if conditions are met
    Conditions:
        Required items in inventory
        Previous objects clicked
        Switch states
        Custom flags

Configuration Files

package.json

{
  "name": "enigma-creator",
  "scripts": {
    "dev": "vite --host",
    "build": "vite build",
    "typecheck": "tsc -p tsconfig.app.json --noEmit"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.39.0",
    "react": "^18.3.1",
    "zustand": "^4.5.2"
  }
}

tailwind.config.js

    Custom Colors: Primary, secondary, accent color palettes
    Animations: Bounce-in, fade-in, slide-up effects
    Typography: Inter font family
    Dark Mode: Class-based dark mode support

vite.config.ts

    React Plugin: JSX transformation
    Development Server: Hot reload configuration
    Build Optimization: Code splitting and minification

tsconfig.json

    Strict Mode: Enabled for type safety
    Module Resolution: Bundler mode for Vite
    JSX: React JSX transformation

Database Schema

Tables
profiles

CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  username text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'player' CHECK (role IN ('creator', 'player', 'admin')),
  created_at timestamptz DEFAULT now()
);

games

CREATE TABLE games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  creator_id uuid NOT NULL REFERENCES profiles(id),
  published boolean DEFAULT false,
  thumbnail text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

scenes

CREATE TABLE scenes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name text NOT NULL,
  background_image text DEFAULT '',
  position integer DEFAULT 0,
  width integer DEFAULT 800,
  height integer DEFAULT 600
);

interactive_objects

CREATE TABLE interactive_objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scene_id uuid NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
  type text DEFAULT 'clickable',
  x integer NOT NULL,
  y integer NOT NULL,
  width integer NOT NULL,
  height integer NOT NULL,
  shape text DEFAULT 'rectangle' CHECK (shape IN ('rectangle', 'circle')),
  properties jsonb DEFAULT '{}',
  conditions jsonb DEFAULT '{}'
);

Row Level Security (RLS)

All tables have RLS enabled with policies for:

    Creators: Can manage their own content
    Players: Can read published content
    Admins: Full access to all content

Environment Setup
Required Environment Variables

# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional: Development
NODE_ENV=development

Development Setup

    Install Dependencies

npm install

    Configure Supabase
        Create Supabase project
        Run migrations from /supabase/migrations/
        Set up environment variables

    Start Development Server

npm run dev

    Create Admin Account

Create an account, then set its `role` to `admin` in the `profiles` table (Supabase dashboard).
Other accounts can then be managed from the in-app admin panel.

Production Deployment
Docker Deployment

# Multi-stage build with Caddy server
FROM node:18-alpine AS build
# ... build steps
FROM caddy:alpine
COPY --from=build /app/dist /usr/share/caddy

Vercel Deployment

    Automatic deployment from Git
    Environment variables configured in dashboard
    SPA routing handled by vercel.json


Key Features

Game Creation

    Visual Editor: Drag-and-drop scene creation
    Object System: Interactive objects with properties
    Conditional Logic: Complex puzzle mechanics
    Sound Integration: Audio from GitHub repository

Game Playing

    Inventory System: Collect and use items
    Responsive Design: Works on all devices
    Fullscreen Mode: Immersive gameplay

Administration

    User Management: Create and manage accounts
    Role-Based Access: Creator, player, admin roles
    Content Moderation: Publish/unpublish games

Known Limitations

    Sound Files: Must be hosted on GitHub repository
    Game Sessions: No progress persistence between sessions
    Browser Support: Modern browsers only (ES2020+)
    Mobile Editor: Limited functionality on small screens

Security Considerations

    Authentication: Supabase Auth with email/password
    Authorization: Row Level Security policies
    Data Validation: Client and server-side validation
    XSS Prevention: Sanitized user inputs
    CSRF Protection: Built into Supabase

