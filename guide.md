🚀 Guide d'Utilisation : Créez Votre Propre Point-and-Click

Bienvenue dans l'éditeur de jeu ! Ce guide vous accompagnera pas à pas, de la création de votre compte jusqu'au test de votre première énigme.

1. Démarrage

Avant de pouvoir créer, vous devez suivre ces quelques étapes initiales :

    Demander la creation d'un compte a votre administrateur.

    Connectez-vous avec les identifiants données.

    Une fois connecté, vous arriverez sur votre Dashboard, qui listera tous vos projets.

![Exemple de Dashboard](/img/dashboard.png)

2. Créer Votre Premier Jeu et Votre Première Scène

C'est ici que l'aventure commence !

    Sur le Dashboard, cliquez sur le bouton + New Game.

    Entrez le nom de votre jeu et une description attrayante.

    Une fois le jeu créé, il est temps de créer votre première scène. Vous devrez charger une image de fond qui servira de décor pour cette scène.

![Création d'un jeu](/img/new-game.png)
![Ajout d'une image de fond](/img/background-upload.png)

3. L'Éditeur de Scène : Le Cœur de la Création

Vous êtes maintenant dans l'éditeur de scène. C'est ici que vous donnerez vie à votre jeu. L'interface se compose d'une zone centrale (votre scène), des outils de creations d'objets (2) d'un panneau de propriétés (3) qui s'ouvrira à droite lorsque vous sélectionnerez un objet.

![Éditeur de scène](/img/scene-editor.png)

Outils de Création

En haut de l'éditeur, vous trouverez une barre d'outils :

    Pointeur (🖱️ Select) : Pour sélectionner les objets existants.

    Déplacer (↔️ Drag) : Pour bouger les objets sur la scène.

    Rectangle (⏹️ Rectangle) et Cercle (🔵 Circle) : Pour dessiner de nouvelles zones interactives sur votre scène.

![Barre d'outils](/img/barre.png)


Créer et Configurer un Objet Interactif

    Sélectionnez l'outil Rectangle ou Cercle.

    Cliquez et dessinez une zone sur votre scène.

    Une fois la zone créée, le panneau "Propriétés de l'objet" s'ouvre. C'est ici que vous définissez son comportement.

![Propriétés de l'objet](/img/prop.png)

Dans la section Action Type, choisissez ce que l'objet doit faire lorsqu'on clique dessus :

    Afficher un message : Affiche une simple boîte de texte. Parfait pour des descriptions ou des pensées du personnage.

    Collecter un objet : Le joueur ramasse l'objet, qui est alors ajouté à son inventaire. Idéal pour les clés, les notes, etc.

    Changer de scène : Transporte le joueur vers une autre scène. Sélectionnez la destination dans le menu déroulant Scène cible.

    Afficher un dialogue : Similaire au message, mais souvent utilisé pour des interactions plus longues.

    Tester un mot-de-passe : Demande au joueur de saisir un mot de passe pour déclencher une action. Vous pouvez configurer le message d'invite, de succès et d'échec.

    Utiliser un objet : Nécessite que le joueur ait un objet spécifique dans son inventaire pour que l'action fonctionne (ex: utiliser une clé sur une porte).

    Séquence d'objets : Permet de créer des énigmes où le joueur doit cliquer sur plusieurs objets dans un ordre précis.

    Switch : Agit comme un interrupteur qui peut être activé ou désactivé, et dont l'état peut être utilisé comme condition pour d'autres objets.

![Differentes actions](/img/action.png)

    💡 Astuce : La case Supprimer l'objet lorsque l'action est complétée
    Cochez cette option pour faire disparaître un objet après que son action a été réussie. C'est très utile pour les actions à usage unique. Par exemple, une fois qu'un coffre est ouvert avec un mot de passe, il est inutile de pouvoir cliquer à nouveau dessus pour entrer le mot de passe.

4. Peaufiner Votre Scène

Donnez plus de vie à vos objets avec ces réglages.
🎨 Paramètres du Sprite (Sprite Settings)

Ne vous contentez pas d'une zone de couleur ! Vous pouvez assigner une image à votre objet :

    URL du Sprite : Collez ici le lien direct vers votre image (ex: https://.../cle.png). L'image s'affichera dans la zone que vous avez dessinée.

    Sprite Scale : Ajustez la taille de l'image du sprite pour qu'elle corresponde parfaitement à votre scène.

![Sprite](/img/sprite.png)

🔊 Réglages Sonores (Sound Settings)

Ajoutez une dimension sonore à votre jeu :

    Click Sound : Un son qui se joue à chaque fois que l'objet est cliqué.

    Success Sound / Error Sound : Pour les actions comme les mots de passe ou les séquences, vous pouvez définir des sons spécifiques pour la réussite ou l'échec.

    Collect Sound : Un son satisfaisant lorsque le joueur ramasse un objet.

![Sound](/img/sound.png)

⚙️ Réglages Avancés (Advanced Settings)

Pour un contrôle total, cette section vous permet d'ajuster manuellement la position (X, Y) et la taille (Largeur, Hauteur) de votre zone interactive au pixel près.
5. Tester et Sauvegarder

Un bon créateur est avant tout un bon testeur !

    Preview (👁️) : À tout moment, cliquez sur ce bouton en haut à droite pour lancer une session de test de votre jeu. Vous pourrez interagir avec vos objets comme le ferait un joueur.

    Save (💾) : Situé juste à côté, ce bouton sauvegarde toutes les modifications que vous avez apportées à la scène. N'oubliez pas de sauvegarder régulièrement !

6. Gérer Vos Jeux

Une fois votre jeu bien avancé, vous pouvez retourner au Dashboard. De là, vous aurez une vision globale de tous vos projets. Vous pourrez :

    Modifier un jeu pour y ajouter des scènes ou des énigmes.

    Jouer à vos créations dans leur intégralité.

    Supprimer les projets que vous ne souhaitez plus conserver.