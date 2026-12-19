# MPHomeGraph

Le snapshot HA est une entrée, pas une configuration de chantier.

| Objet | Identifiant | Données |
| --- | --- | --- |
| Floor | floor_id | nom, niveau, labels éventuels |
| Area | area_id | nom, floor_id, icône, image |
| SourceDevice | registry id | area_id, fabricant, modèle, via_device_id, relations supplémentaires conservables |
| Entity | registry id, sinon state:entity_id | entity_id courant, domain, device, area, disabled, hidden |
| LogicalDevice | logical:<stable entity id> initialement | source IDs, entités, area, catégorie (`light` ou `generic` pour les cartes de page), confidence, preuves, capabilities, `planKind` (lumière, lave-linge, volet, thermostat, température, humidité, lecteur multimédia, ouverture, présence ; absent pour le diagnostic et les réglages) |
| Role | identifiant projet | référence stable vers logical device ou entity |
| Floorplan | identifiant projet | plan de masse du domaine (`site`, lu d’un DXF : calques en mètres, nord en haut, 40 000 points au plus), maisons du domaine (`buildings`, facultatives : sans elles, une seule maison ; chacune placée sur le plan de masse par `site.at` et le contour de ses murs), niveaux rattachés chacun à une maison (`buildingId`, 8 par maison, 32 en tout) et pièces en mètres (`project.spatial`) ; par pièce, portes et fenêtres sur ses côtés avec leurs volets et capteurs, téléviseurs et enceintes placés avec leur lecteur |

La priorité de localisation est override projet > entity area > device area. Un floor est dérivé de l'area. Une area inconnue génère un avertissement. Ni nom identique, ni area partagée ne justifient seuls une fusion.

Une lumière correspond à un appareil logique même si un device comporte plusieurs circuits : aucune fusion abusive. Il n’y a pas encore de resolver média qui fusionne des appareils. States et availability restent hors graphe persistant. L'inventaire conserve hidden/disabled pour l'audit, mais le composer les exclut par défaut. Les lecteurs placés sur le plan et ceux détectés alimentent la page Multimédia de la v2.

Les explications sont des codes de preuve traduisibles, pas des textes liés à la langue du navigateur. Tri explicite par ID pour une génération indépendante de l'ordre reçu du réseau.
