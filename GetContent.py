import os
import sys

def lister_fichiers_recursif(dossier_base, fichier_sortie, dossiers_exclus=None):
    """
    Liste récursivement tous les fichiers dans un dossier de base
    et enregistre leurs emplacements, noms et contenus dans un fichier texte.
    Ignore les dossiers spécifiés dans dossiers_exclus.
    
    Args:
        dossier_base (str): Le chemin du dossier à analyser
        fichier_sortie (str): Le nom du fichier de sortie
        dossiers_exclus (list): Liste des noms de dossiers à exclure
    """
    if dossiers_exclus is None:
        dossiers_exclus = ['static', 'assets', '__pycache__']
    # Define files to exclude
    fichiers_exclus = ['.gitignore', 'package-lock.json']
    
    
    try:
        # Ouvrir le fichier de sortie en mode écriture
        with open(fichier_sortie, 'w', encoding='utf-8', errors='replace') as f_sortie:
            # Parcourir récursivement le dossier
            for dossier_courant, sous_dossiers, fichiers in os.walk(dossier_base):
                # Modifier sous_dossiers en place pour éviter de parcourir les dossiers exclus
                sous_dossiers[:] = [d for d in sous_dossiers if d not in dossiers_exclus]
                
                # Vérifier si le dossier courant contient 'static' dans son chemin
                if any(exclu in dossier_courant.split(os.sep) for exclu in dossiers_exclus):
                    continue
                
                fichiers = [f for f in fichiers if f not in fichiers_exclus]

                for nom_fichier in fichiers:
                    chemin_complet = os.path.join(dossier_courant, nom_fichier)
                    
                    # Écrire l'emplacement et le nom du fichier
                    f_sortie.write(f"{'='*80}\n")
                    f_sortie.write(f"FICHIER: {chemin_complet}\n")
                    f_sortie.write(f"{'='*80}\n\n")
                    
                    # Essayer de lire et écrire le contenu du fichier
                    try:
                        # Essayer d'abord en UTF-8
                        with open(chemin_complet, 'r', encoding='utf-8', errors='replace') as f_entree:
                            contenu = f_entree.read()
                            f_sortie.write(contenu)
                    except Exception as e:
                        # En cas d'erreur (fichier binaire ou autre problème)
                        f_sortie.write(f"[IMPOSSIBLE DE LIRE LE CONTENU: {str(e)}]\n")
                    
                    f_sortie.write("\n\n")
        
        print(f"Analyse terminée. Résultats enregistrés dans '{fichier_sortie}'")
        
    except Exception as e:
        print(f"Erreur: {str(e)}")
        return False
    
    return True

if __name__ == "__main__":
    # Vérifier les arguments
    if len(sys.argv) < 2:
        print("Usage: python script.py <dossier_base> [fichier_sortie]")
        print("Si fichier_sortie n'est pas spécifié, 'resultats.txt' sera utilisé par défaut.")
        sys.exit(1)
    
    dossier_base = sys.argv[1]
    fichier_sortie = sys.argv[2] if len(sys.argv) > 2 else "resultats.txt"
    
    # Vérifier que le dossier existe
    if not os.path.isdir(dossier_base):
        print(f"Erreur: Le dossier '{dossier_base}' n'existe pas.")
        sys.exit(1)
    
    # Liste des dossiers à exclure
    dossiers_exclus = ['static']
    
    # Lancer l'analyse
    if lister_fichiers_recursif(dossier_base, fichier_sortie, dossiers_exclus):
        print("Traitement terminé avec succès.")
    else:
        print("Le traitement a échoué.")