import React from 'react';
import { Link } from 'react-router-dom';
import { Puzzle, Users, Gamepad2, Lock, ArrowRight, Star, Zap, Key, FileText, Save, Lightbulb } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';

export const Home: React.FC = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center space-y-8">
            <div className="animate-bounce-in">
              <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
                Create Interactive
                <span className="block bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                  Point & Click Adventures
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto leading-relaxed">
                Build condition-based puzzle games with our visual editor. 
                Design scenes, create interactive objects, and craft engaging storylines.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in">
              <Link
                to={isAuthenticated ? "/dashboard" : "/register"}
                className="group px-8 py-4 bg-orange-500 text-white font-semibold rounded-xl hover:bg-orange-600 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
              >
                {isAuthenticated ? "Go to Dashboard" : "Start Creating"}
                <ArrowRight className="ml-2 h-5 w-5 inline-block group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/games"
                className="px-8 py-4 border-2 border-white text-white font-semibold rounded-xl hover:bg-white hover:text-blue-700 transition-colors"
              >
                Play Games
              </Link>
            </div>
            
            <div className="text-blue-200 text-sm">
              A student project by INSA Centre Val de Loire
            </div>
          </div>
        </div>
        
        {/* Floating elements */}
        <div className="absolute top-20 left-10 animate-pulse-soft">
          <div className="w-16 h-16 bg-orange-400/20 rounded-full blur-xl"></div>
        </div>
        <div className="absolute bottom-20 right-10 animate-pulse-soft" style={{ animationDelay: '1s' }}>
          <div className="w-24 h-24 bg-yellow-400/20 rounded-full blur-xl"></div>
        </div>
      </section>

      {/* Core Features Section */}
      <section className="py-24 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Condition-Based Game Creation
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Create complex interactive stories where every action has consequences and unlocks new possibilities
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <Puzzle className="h-8 w-8" />,
                title: 'Scene Editor',
                description: 'Create scenes with fixed background images and add interactive clickable objects with drag-and-drop simplicity.',
                color: 'blue',
              },
              {
                icon: <Lock className="h-8 w-8" />,
                title: 'Condition System',
                description: 'Set up password locks, item combinations, and sequential puzzles that unlock new areas and content.',
                color: 'orange',
              },
              {
                icon: <Key className="h-8 w-8" />,
                title: 'Object Interactions',
                description: 'Use items on other objects, activate switches across different zones, and create complex puzzle chains.',
                color: 'green',
              },
              {
                icon: <FileText className="h-8 w-8" />,
                title: 'Text & Dialogue',
                description: 'Add pop-up text bubbles, create dialogue trees with multiple choice responses and branching stories.',
                color: 'purple',
              },
              {
                icon: <Gamepad2 className="h-8 w-8" />,
                title: 'Player Inventory',
                description: 'Manage player items, currency system, health/lives, and track game progress with persistent status.',
                color: 'red',
              },
              {
                icon: <Save className="h-8 w-8" />,
                title: 'Auto-Save System',
                description: 'Built-in save functionality ensures players never lose progress in your complex adventure games.',
                color: 'indigo',
              },
            ].map((feature, index) => (
              <div
                key={index}
                className="group bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 border border-gray-100 dark:border-gray-700"
              >
                <div className={`inline-flex p-3 rounded-xl bg-${feature.color}-100 dark:bg-${feature.color}-900/20 text-${feature.color}-600 dark:text-${feature.color}-400 group-hover:scale-110 transition-transform`}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Game Mechanics Section */}
      <section className="py-20 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              What You Can Create
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Interactive Puzzle Mechanics</h3>
              <ul className="space-y-4 text-gray-600 dark:text-gray-300">
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3"></span>
                  Password-protected doors, chests, and secret areas
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-orange-500 rounded-full mt-2 mr-3"></span>
                  Sequential clicking puzzles that unlock rewards
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-green-500 rounded-full mt-2 mr-3"></span>
                  Item combination system (keys, tools, ingredients)
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-purple-500 rounded-full mt-2 mr-3"></span>
                  Multi-zone switch activation challenges
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-red-500 rounded-full mt-2 mr-3"></span>
                  Economic systems with money and shops
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-indigo-500 rounded-full mt-2 mr-3"></span>
                  Failure consequences and life systems
                </li>
              </ul>
            </div>
            
            <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-700 dark:to-gray-600 p-8 rounded-2xl">
              <div className="space-y-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                  <div className="flex items-center mb-2">
                    <Lock className="h-5 w-5 text-blue-500 mr-2" />
                    <span className="font-semibold">Scene Navigation</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Connect scenes with clickable arrows and conditional transitions
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                  <div className="flex items-center mb-2">
                    <FileText className="h-5 w-5 text-green-500 mr-2" />
                    <span className="font-semibold">Rich Storytelling</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Create immersive narratives with text bubbles and dialogue choices
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                  <div className="flex items-center mb-2">
                    <Zap className="h-5 w-5 text-orange-500 mr-2" />
                    <span className="font-semibold">Real-time Testing</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Play-test your game instantly as you build it
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Project Info Section */}
      <section className="py-16 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Built for Learning & Creativity
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              This project was developed as part of our studies at INSA Centre Val de Loire, 
              focusing on web-based game development and interactive media creation.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto">
                <Users className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Student Project</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Developed by engineering students to explore interactive media and game development
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mx-auto">
                <Lightbulb className="h-8 w-8 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Learning Focus</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Emphasis on database design, web technologies, and user experience design
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto">
                <Star className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Open Source</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Built with modern web technologies and available for educational purposes
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-blue-600 to-indigo-700">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Ready to Create Your Adventure?
          </h2>
          <p className="text-xl text-blue-100 mb-8 leading-relaxed">
            Start building your own condition-based point-and-click game. 
            Design puzzles, create interactions, and bring your story to life.
          </p>
          <Link
            to={isAuthenticated ? "/dashboard" : "/editor"}
            className="inline-flex items-center px-8 py-4 bg-orange-500 text-white font-semibold rounded-xl hover:bg-orange-600 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            {isAuthenticated ? "Go to Dashboard" : "Open Game Editor"}
            <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
};