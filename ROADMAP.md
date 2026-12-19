# Roadmap et portes d'acceptation

## État constaté

Le code courant est 0.64.x. MP Nexus v2 est l’interface principale d’une installation neuve. Le plan 3D, l’import Gemini, Music Assistant, les scènes, le kiosque, les invités et l’assistant Nexus sont dans le produit. Le plan commande déjà volets et lecteurs. Les pages v2 montrent le multimédia, et des commandes de climat et de volets lorsqu’ils sont détectés.

Les cartes Lovelace Climate, Cover et TV/Remote, le catalogue complet, le mode hybride et le brouillon/publication restent des sujets de roadmap. Cette page ne les déclare pas tranchés.

L’appel Gemini réel, Safari/iOS et plusieurs portes sur instance réelle restent à consigner dans [VALIDATION](docs/VALIDATION.md) lorsqu’ils auront été faits.

## MP Spatial

Le plan 3D, l’éditeur et Gemini direct sont livrés. [Détails](docs/FLOORPLAN.md). Meubles, reconnaissance des ouvertures par Gemini et historique undo/redo du plan restent futurs.

## Incrément 0 — fondations

Audit, recherche API datée, architecture, modèles, ADR, registre de cartes. Documentation créée avant le code.

## Incrément 1 — lumière (travail immédiat)

Config Flow + Options Flow ; backend projet versionné ; registry reader ; graphe ; capabilities ; classification ; priorité overrides ; card registry ; strategy ; vue responsive ; Light Card POWER/DIM + fallback + editor ; réglages scan/audit ; tests unitaires/composants/build ; instance HA de développement et procédure de validation réelle.

Porte : nouvelle instance HA → installer → configurer → détecter une lumière en Salon → générer → commande de service HA effective → état HA actualisé. Un test avec doubles frontend ne valide pas cette porte. Matériel physique et Safari/iOS sont des vérifications supplémentaires explicitement consignées. Porte passée le 11 septembre 2026 sur HA 2026.9.1.

## Doctrine transversale — un seul chemin, deux profondeurs

[ADR 0006](docs/adr/0006-one-path-two-depths.md) s'applique à tous les incréments suivants : parcours unique installer → analyser → regarder → ajuster, profondeur essentielle sans jargon par défaut, profondeur expert révélée à la demande, toute action unitaire dotée d'un équivalent en masse. Chaque incrément passe deux tests réels en plus de sa porte technique : **néophyte** (dashboard pilotant ses lumières en moins de cinq minutes sans documentation, sait où sont les équipements sans pièce) et **professionnel** (50 équipements sur 10 pièces assignés en moins de trois minutes, export puis import sur instance vierge identique). Un incrément est incomplet tant que l'un des deux tests échoue.

## Incrément 1.5 — parcours guidé (avant l'extension du catalogue)

Livré en 0.10.0 :

1. Mode essentiel au lancement de Studio : trois étapes (Analyser → Pièces → Style) avec progression, « Voir le dashboard » disponible à chaque étape, plan 3D présenté comme option.
2. Libellés humains : « Sans pièce » remplace « À vérifier » ; « Pourquoi cette carte ? » en phrases ; JSON conservé sous « Données techniques ».
3. Retour visuel : indicateur d'analyse en cours, aperçu avant enregistrement, annulation de la dernière modification.
4. Passage à l'échelle : sélection multiple, filtre par type et recherche, « Pièce pour la sélection » et « Masquer la sélection » ; export/import du projet depuis Studio avec résumé des différences ; conflit de sauvegarde résolu sans perte (reprendre la version enregistrée ou conserver ses modifications).
5. Bascule « Mode expert » persistante par utilisateur révélant les huit sections.

Porte : les tests néophyte et professionnel sont automatisés sur doubles (`tests/browser/settings.spec.ts`) ; leur passage sur instance réelle reste à consigner dans VALIDATION.md avant de déclarer l'incrément clos.

## Incrément 2 — terminer MVP 1

Toujours ouvert pour les cartes Lovelace Climate, Cover, puis TV + Remote, et pour Alarm et Camera. La fenêtre de détail est livrée depuis 0.12.0. Le plan de base est livré. Le wizard du Studio existe en mode essentiel. Les préférences personnelles, le catalogue et le mode hybride ne sont pas déclarés terminés ici. Aucun trackpad si l’adaptateur ne déclare pas les commandes réelles.

## Phase 2

Familles covers/curtains, locks/security, PTZ/doorbell, multiroom, énergie et MP Spatial WYSIWYG. SVG sécurisé, géométrie normalisée, historique undo/redo, couches et interactions accessibles.

## Phase 3

EV, piscine, irrigation, vacuum/mower, appareils et réseau, templates sans entity_id, visibilité adaptative. Dataset 3 floors/18 areas et tous les équipements du cahier des charges ; cas limites et benchmark 20/100/500/1000 entités.

## Phase 4

Bibliothèque intégrateur, presets supplémentaires, documentation marketplace, adapters optionnels. Compatibilité multi-version, revue confidentialité et livraison HACS stable.

## Release

SemVer, changelog, artefact déterministe, CI lint/typecheck/unit/component/build/hassfest/HACS. Pas de publication stable si la CI est rouge ou si une porte réelle exigée n’est pas passée. Le dépôt produit est `Micpi/mp-glass`, public. La publication HACS passe par `npm run release` sur `main`.
