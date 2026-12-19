# Guide intégrateur

Préparer les Floors/Areas et associations dans Home Assistant. MP Nexus exploite ces informations ; les corrections effectuées dans MP Nexus sont des overrides projet et ne modifient pas le registry HA.

Une installation neuve ouvre MP Nexus v2. Le Studio crée le dashboard. Le panneau présente le nombre d'équipements, les classés automatiquement et les éléments sans pièce. Un appareil automatique peut néanmoins figurer dans « Sans pièce » : les compteurs ne sont pas trois catégories disjointes. Passer en **Mode expert** pour la section Équipements complète. La v1 reste disponible dans Interface.

Enregistrer met à jour le dashboard. « Pourquoi cette carte ? » donne la classification en phrases ; « Données techniques » expose les codes de preuve et bindings. Un fallback signifie que la carte de page n’a pas de présentation spécialisée ; le plan et la v2 peuvent quand même montrer et commander l’équipement. Une sauvegarde concurrente affiche ce qui diffère.

Exporter télécharge seulement le Project Config ; Importer le recharge sur une autre instance avec un résumé des différences avant enregistrement (les identifiants d'entités doivent exister sur l'instance cible pour que les overrides s'appliquent). Traiter l'export comme une donnée privée : il ne contient pas de credentials, mais peut contenir des noms et mappings du chantier. L’éditeur graphique de rôles et les templates ne sont pas livrés.
