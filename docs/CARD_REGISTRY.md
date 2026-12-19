# Card Registry

Source : `shared/presentation.ts`. Un descripteur porte type Lovelace, catégories, capabilities requises, priorité et variantes réellement disponibles. Résolution par correspondance de catégorie/capabilities, priorité décroissante et ordre lexical stable. Enregistrement doublon refusé ; fallback obligatoire.

La priorité d'un override de présentation ne permet jamais une fonction incompatible : le domain source et les capabilities gardent leur autorité. Le composer ne connaît ni modèle constructeur ni DOM. Ajouter une carte implique un descripteur et son Web Component, pas une condition supplémentaire dans le layout.

Cartes enregistrées : `custom:mp-glass-light-v4` (POWER/DIM), `custom:mp-glass-generic-v4` (état et fenêtre Détails) et `custom:mp-glass-laundry` (buanderie, hors composition automatique du dashboard). Les alias plus anciens restent déclarés pour les dashboards déjà générés. `getEntitySuggestion` ne suggère Light que pour le domain light. Generic n'envahit pas le picker. L'editor utilise `ha-selector` lorsqu'il existe déjà ; sinon un select HTML alimenté par les états accessibles, sans chargement de composant HA privé. Il n’y a pas encore de carte Climate, Cover ou TV dans ce registre.
