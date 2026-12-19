# Capability Model

Une capability signifie qu'une fonction est déclarée disponible par HA, pas que l'utilisateur est autorisé à l'exécuter. HA tranche les permissions à l'appel.

Un binding associe `{ capability, entityId, evidence }`. Les cartes résolvent leurs actions sur ce binding ; elles ne connaissent aucune marque. L'adapter générique utilise domain, device_class, supported_color_modes et supported_features. Les adapters vendeurs futurs peuvent enrichir les preuves sans modifier le layout.

Contrat lumière : POWER, DIM, COLOR_TEMP, RGB, RGBW, RGBWW, EFFECT. POWER découle du domain light ; DIM des modes brightness/color_temp/hs/xy/rgb/rgbw/rgbww/white. Jamais DIM à partir de la seule présence de l'attribut brightness. COLOR_TEMP requiert color_temp. RGB/XY/HS ne sont pas confondus avec RGBW/RGBWW. La carte Light expose POWER et DIM. La fenêtre Détails propose température de couleur et couleur lorsque la lumière les déclare. Les capabilities restent inspectables dans « Pourquoi cette carte ? ».

Les valeurs absentes, inconnues, unavailable ou non finies n'activent pas de contrôles. Une action n'invente pas de succès local : attendre le prochain état HA. Échec réseau ou permission : message local, possibilité de réessayer.

Confidence : >= 0,90 automatique, [0,65;0,90[ à vérifier, <0,65 non classé. Score heuristique explicable, jamais présenté comme probabilité statistiquement calibrée. Une lumière standard a un signal domain explicite ; un domaine inconnu conserve le fallback. Une attribution forcée par override ne fabrique aucune capability.

Les bindings de capability restent limités aux lumières. Depuis 0.8.0, le plan 3D commande volets et lecteurs d’après `supported_features`, sans carte de page dédiée. La fenêtre Détails et la v2 commandent aussi thermostat, volet et lecteur selon ce que l’entité déclare. Les cartes Lovelace Climate, Cover et TV restent un sujet de roadmap. Chaque extension de carte exige fixtures et tests sur l’API HA courante.
