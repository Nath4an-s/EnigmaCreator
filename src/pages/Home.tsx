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
                Jeux Interactifs
                <span className="block bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                  Aventures Point & Click
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto leading-relaxed">
                Cr&eacute;ez des jeux de puzzle bas&eacute;s sur des conditions avec notre &eacute;diteur visuel. 
                Concevez des sc&egrave;nes, cr&eacute;ez des objets interactifs et cr&eacute;ez des intrigues captivantes.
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
                Jouer aux jeux
              </Link>
            </div>
            
            <div className="text-blue-200 text-sm">
              Un projet par des &eacute;tudiants de l'INSA Centre Val de Loire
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
              Cr&eacute;ation de jeux bas&eacute;s sur des conditions
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Cr&eacute;ez des histoires interactives complexes o&ugrave; chaque action a des cons&eacute;quences et d&eacute;bloque de nouvelles possibilit&eacute;s
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <Puzzle className="h-8 w-8" />,
                title: 'Éditeur de scène',
                description: 'Créez des scènes avec des images de fond fixes et ajoutez des objets interactifs cliquables avec une simplicité de drag-and-drop.',
                color: 'blue',
              },
              {
                icon: <Lock className="h-8 w-8" />,
                title: 'Système de conditions',
                description: 'Configurez des serrures à mots de passe, des combinaisons d\'objets et des puzzles séquentiels qui débloquent de nouveaux domaines et du contenu.',
                color: 'orange',
              },
              {
                icon: <Key className="h-8 w-8" />,
                title: 'Interactions d\'objets',
                description: 'Utilisez des objets sur d\'autres objets, activez des interrupteurs dans des zones différentes et créez des chaînes de puzzles complexes.',
                color: 'green',
              },
              {
                icon: <FileText className="h-8 w-8" />,
                title: 'Texte & Dialogue',
                description: 'Ajoutez des bulles de texte contextuelles, créez des arbres de dialogue avec des réponses multiples et des histoires ramifiées.',
                color: 'purple',
              },
              {
                icon: <Gamepad2 className="h-8 w-8" />,
                title: 'Inventaire du joueur',
                description: 'Gérez les objets du joueur, le système de monnaie, la santé/les vies et suivez la progression du jeu avec un statut persistant.',
                color: 'red',
              },
              {
                icon: <Save className="h-8 w-8" />,
                title: 'Système d\'enregistrement automatique',
                description: 'Le système d\'enregistrement intégré assure que les joueurs ne perdent jamais de progrès dans vos jeux d\'aventure complexes.',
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
              Ce Que Vous Pouvez Créer
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Mécaniques de puzzle interactives</h3>
              <ul className="space-y-4 text-gray-600 dark:text-gray-300">
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3"></span>
                  Portes, coffres et zones secrètes protégés par mot de passe
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-orange-500 rounded-full mt-2 mr-3"></span>
                  Puzzles de clics séquentiels qui débloquent des récompenses
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-green-500 rounded-full mt-2 mr-3"></span>
                  Système de combinaison d'objets (clés, outils, ingrédients)
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-purple-500 rounded-full mt-2 mr-3"></span>
                  Défis d'activation de commutateurs multi-zones
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-red-500 rounded-full mt-2 mr-3"></span>
                  Systèmes économiques avec argent et magasins
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-2 h-2 bg-indigo-500 rounded-full mt-2 mr-3"></span>
                  Cons&eacute;quences d'&eacute;chec et syst&egrave;mes de vie
                </li>
              </ul>
            </div>
            
            <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-700 dark:to-gray-600 p-8 rounded-2xl">
              <div className="space-y-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                  <div className="flex items-center mb-2">
                    <Lock className="h-5 w-5 text-blue-500 mr-2" />
                    <span className="font-semibold">Navigation entre les sc&egrave;nes</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Connectez des sc&egrave;nes avec des fl&egrave;ches cliquables et des transitions conditionnelles
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                  <div className="flex items-center mb-2">
                    <FileText className="h-5 w-5 text-green-500 mr-2" />
                    <span className="font-semibold">R&eacute;cits enrichis</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Créez des récits immersifs avec des bulles de texte et des choix de dialogue
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm">
                  <div className="flex items-center mb-2">
                    <Zap className="h-5 w-5 text-orange-500 mr-2" />
                    <span className="font-semibold">Real-time Testing</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Testez votre jeu en direct &agrave; mesure que vous le construisez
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
              Conçu pour l'apprentissage et la créativité
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Ce projet a été développé dans le cadre de nos études à l'INSA Centre Val de Loire, 
              en mettant l'accent sur le développement de jeux web et la création de médias interactifs.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto">
                <Users className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Projet &eacute;tudiant</h3>
              <p className="text-gray-600 dark:text-gray-300">
                D&eacute;velopp&eacute; par des &eacute;tudiants en ing&eacute;nierie pour explorer les m&eacute;dias interactifs et le d&eacute;veloppement de jeux
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mx-auto">
                <Lightbulb className="h-8 w-8 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Accent sur l'apprentissage</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Accent sur la conception de base de donn&eacute;es, les technologies web et la conception d'exp&eacute;rience utilisateur
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto">
                <Star className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Open Source</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Construit avec des technologies web modernes et disponible à des fins éducatives
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-blue-600 to-indigo-700">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Prêt à créer votre aventure ?
          </h2>
          <p className="text-xl text-blue-100 mb-8 leading-relaxed">
            Commencez &agrave; construire votre propre aventure de point-and-click bas&eacute;e sur des conditions. 
            Concevez des &eacute;nigmes, cr&eacute;ez des interactions, et faites vivre votre histoire.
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