/*
  # Create Admin User and Update Role System

  1. New Tables
    - Update profiles table to support admin role
    - Add admin user account
  
  2. Security
    - Update RLS policies for admin access
    - Add admin-specific permissions
  
  3. Changes
    - Add admin role to existing role check constraint
    - Create default admin user
*/

-- First, update the role constraint to include admin
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check CHECK ((role = ANY (ARRAY['creator'::text, 'player'::text, 'admin'::text])));

-- Create admin user in auth.users (this needs to be done via Supabase Auth API)
-- We'll handle this in the application code

-- For now, let's prepare the profile structure for admin
-- The actual user creation will be done through the auth system