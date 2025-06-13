/*
  # Initial Schema for Enigma Creator Platform

  1. New Tables
    - `profiles`
      - `id` (uuid, references auth.users)
      - `username` (text, unique)
      - `role` (text, creator or player)
      - `created_at` (timestamp)
    - `games`
      - `id` (uuid, primary key)
      - `title` (text)
      - `description` (text)
      - `creator_id` (uuid, references profiles)
      - `published` (boolean)
      - `thumbnail` (text, optional)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    - `scenes`
      - `id` (uuid, primary key)
      - `game_id` (uuid, references games)
      - `name` (text)
      - `background_image` (text)
      - `position` (integer)
      - `width` (integer)
      - `height` (integer)
    - `interactive_objects`
      - `id` (uuid, primary key)
      - `scene_id` (uuid, references scenes)
      - `type` (text)
      - `x` (integer)
      - `y` (integer)
      - `width` (integer)
      - `height` (integer)
      - `shape` (text)
      - `properties` (jsonb)
      - `conditions` (jsonb)
    - `user_progress`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `game_id` (uuid, references games)
      - `current_scene_id` (uuid, references scenes)
      - `inventory` (jsonb)
      - `game_state` (jsonb)
      - `last_played` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for public read access to published games
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'player' CHECK (role IN ('creator', 'player')),
  created_at timestamptz DEFAULT now()
);

-- Create games table
CREATE TABLE IF NOT EXISTS games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  creator_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  published boolean DEFAULT false,
  thumbnail text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create scenes table
CREATE TABLE IF NOT EXISTS scenes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name text NOT NULL,
  background_image text DEFAULT '',
  position integer DEFAULT 0,
  width integer DEFAULT 800,
  height integer DEFAULT 600
);

-- Create interactive_objects table
CREATE TABLE IF NOT EXISTS interactive_objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scene_id uuid NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'clickable',
  x integer NOT NULL,
  y integer NOT NULL,
  width integer NOT NULL,
  height integer NOT NULL,
  shape text NOT NULL DEFAULT 'rectangle' CHECK (shape IN ('rectangle', 'circle')),
  properties jsonb DEFAULT '{}',
  conditions jsonb DEFAULT '{}'
);

-- Create user_progress table
CREATE TABLE IF NOT EXISTS user_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  current_scene_id uuid REFERENCES scenes(id),
  inventory jsonb DEFAULT '[]',
  game_state jsonb DEFAULT '{}',
  last_played timestamptz DEFAULT now(),
  UNIQUE(user_id, game_id)
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactive_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can read own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Games policies
CREATE POLICY "Anyone can read published games"
  ON games
  FOR SELECT
  TO authenticated
  USING (published = true);

CREATE POLICY "Creators can read own games"
  ON games
  FOR SELECT
  TO authenticated
  USING (creator_id = auth.uid());

CREATE POLICY "Creators can create games"
  ON games
  FOR INSERT
  TO authenticated
  WITH CHECK (creator_id = auth.uid());

CREATE POLICY "Creators can update own games"
  ON games
  FOR UPDATE
  TO authenticated
  USING (creator_id = auth.uid());

CREATE POLICY "Creators can delete own games"
  ON games
  FOR DELETE
  TO authenticated
  USING (creator_id = auth.uid());

-- Scenes policies
CREATE POLICY "Anyone can read scenes of published games"
  ON scenes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM games 
      WHERE games.id = scenes.game_id 
      AND games.published = true
    )
  );

CREATE POLICY "Creators can read scenes of own games"
  ON scenes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM games 
      WHERE games.id = scenes.game_id 
      AND games.creator_id = auth.uid()
    )
  );

CREATE POLICY "Creators can manage scenes of own games"
  ON scenes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM games 
      WHERE games.id = scenes.game_id 
      AND games.creator_id = auth.uid()
    )
  );

-- Interactive objects policies
CREATE POLICY "Anyone can read objects of published games"
  ON interactive_objects
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM scenes 
      JOIN games ON games.id = scenes.game_id
      WHERE scenes.id = interactive_objects.scene_id 
      AND games.published = true
    )
  );

CREATE POLICY "Creators can read objects of own games"
  ON interactive_objects
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM scenes 
      JOIN games ON games.id = scenes.game_id
      WHERE scenes.id = interactive_objects.scene_id 
      AND games.creator_id = auth.uid()
    )
  );

CREATE POLICY "Creators can manage objects of own games"
  ON interactive_objects
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM scenes 
      JOIN games ON games.id = scenes.game_id
      WHERE scenes.id = interactive_objects.scene_id 
      AND games.creator_id = auth.uid()
    )
  );

-- User progress policies
CREATE POLICY "Users can read own progress"
  ON user_progress
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own progress"
  ON user_progress
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid());

-- Function to handle user creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, username, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'role', 'player')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on games
CREATE OR REPLACE TRIGGER update_games_updated_at
  BEFORE UPDATE ON games
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();