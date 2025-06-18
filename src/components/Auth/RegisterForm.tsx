import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export const RegisterForm: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="bg-yellow-100 dark:bg-yellow-900/20 p-6 rounded-lg border border-yellow-200 dark:border-yellow-700">
            <AlertCircle className="h-12 w-12 text-yellow-600 dark:text-yellow-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Inscription restreinte
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              L'inscription publique est actuellement désactivée. Les nouveaux comptes ne peuvent être créés que par les administrateurs système.
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Si vous avez besoin d'un compte, veuillez contacter votre administrateur système.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              Aller à la connexion
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};