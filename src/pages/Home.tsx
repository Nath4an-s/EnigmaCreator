import React from 'react';
import { Link } from 'react-router-dom';
import { Puzzle, Users, Gamepad2, Lightbulb, ArrowRight, Star, Zap } from 'lucide-react';

export const Home: React.FC = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-purple-800">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center space-y-8">
            <div className="animate-bounce-in">
              <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
                Create Amazing
                <span className="block bg-gradient-to-r from-accent-300 to-secondary-300 bg-clip-text text-transparent">
                  Point & Click Games
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-primary-100 max-w-3xl mx-auto leading-relaxed">
                Build immersive interactive adventures with our intuitive drag-and-drop editor. 
                No coding required – just pure creativity.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in">
              <Link
                to="/register"
                className="group px-8 py-4 bg-accent-500 text-white font-semibold rounded-xl hover:bg-accent-600 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
              >
                Start Creating Free
                <ArrowRight className="ml-2 h-5 w-5 inline-block group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/games"
                className="px-8 py-4 border-2 border-white text-white font-semibold rounded-xl hover:bg-white hover:text-primary-700 transition-colors"
              >
                Explore Games
              </Link>
            </div>
          </div>
        </div>
        
        {/* Floating elements */}
        <div className="absolute top-20 left-10 animate-pulse-soft">
          <div className="w-16 h-16 bg-accent-400/20 rounded-full blur-xl"></div>
        </div>
        <div className="absolute bottom-20 right-10 animate-pulse-soft" style={{ animationDelay: '1s' }}>
          <div className="w-24 h-24 bg-secondary-400/20 rounded-full blur-xl"></div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Everything You Need to Create
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Professional game development tools made simple for creators of all skill levels
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <Puzzle className="h-8 w-8" />,
                title: 'Visual Scene Editor',
                description: 'Drag and drop interface with real-time preview. Create beautiful scenes without any coding knowledge.',
                color: 'primary',
              },
              {
                icon: <Gamepad2 className="h-8 w-8" />,
                title: 'Interactive Objects',
                description: 'Add clickable zones, collectible items, and scene transitions with powerful condition systems.',
                color: 'secondary',
              },
              {
                icon: <Users className="h-8 w-8" />,
                title: 'Share & Publish',
                description: 'Publish your games instantly and share them with the community. Build your audience effortlessly.',
                color: 'accent',
              },
              {
                icon: <Lightbulb className="h-8 w-8" />,
                title: 'Smart Tutorials',
                description: 'Built-in guidance system helps you learn as you create. Master advanced techniques step by step.',
                color: 'primary',
              },
              {
                icon: <Zap className="h-8 w-8" />,
                title: 'Instant Preview',
                description: 'Test your game in real-time as you build. See exactly how players will experience your creation.',
                color: 'secondary',
              },
              {
                icon: <Star className="h-8 w-8" />,
                title: 'Cloud Saves',
                description: 'Never lose your work. Automatic cloud saving keeps your projects safe and accessible anywhere.',
                color: 'accent',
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

      {/* Stats Section */}
      <section className="py-16 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { number: '10K+', label: 'Games Created' },
              { number: '50K+', label: 'Active Players' },
              { number: '2K+', label: 'Game Creators' },
              { number: '100K+', label: 'Hours Played' },
            ].map((stat, index) => (
              <div key={index} className="space-y-2">
                <div className="text-3xl md:text-4xl font-bold text-primary-600 dark:text-primary-400">
                  {stat.number}
                </div>
                <div className="text-gray-600 dark:text-gray-300 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-primary-600 to-purple-700">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Ready to Bring Your Ideas to Life?
          </h2>
          <p className="text-xl text-primary-100 mb-8 leading-relaxed">
            Join thousands of creators who are already building amazing point-and-click adventures. 
            Your next masterpiece is just a click away.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center px-8 py-4 bg-accent-500 text-white font-semibold rounded-xl hover:bg-accent-600 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            Get Started Now - It's Free
            <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
};