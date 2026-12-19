# MP Nexus — architecture

État constaté dans le code 0.64.x. La [roadmap](ROADMAP.md) distingue ce qui est livré de ce qui reste ouvert.

L’intégration Home Assistant `mp_glass` sert le frontend compilé, le projet enregistré et les options. Le Studio crée le dashboard par les commandes Lovelace publiques. Une installation neuve enregistre `interface.version = 2` et ouvre MP Nexus v2. Un projet stocké sans ce champ reste sur la v1.

Le plan 3D est dans `frontend/spatial` (Three.js, chargé à la demande) et `project.spatial`. Gemini direct est le mode d’import par défaut : le navigateur prépare la page choisie, l’intégration vérifie taille, type et signature, puis appelle Google. La clé reste dans les options. L’add-on `addons/mp_glass_spatial` rasterise localement puis envoie l’image. Un échec ne bascule pas d’un mode à l’autre.

Nexus est un agent de conversation Home Assistant (`conversation.py`). Les phrases comprises par Assist, et les minuteurs reconnus sur place, restent dans la maison. Le reste appelle le fournisseur des options.

## Frontières

```text
HA registries / states / services
  → HARegistryReader (frontend, session HA courante)
  → MPDiscoveryEngine → MPHomeGraph
  → MPCapabilityEngine (lumières) et planKind (plan, détails, v2)
  → overrides projet
  → MPCardRegistry / MPPresentationResolver
  → MPDashboardComposer → strategy custom:mp-glass
  → vue v1 ou v2 → HA callService (identité utilisateur)
```

`shared/` : TypeScript sans DOM ni stockage. `frontend/ha/` : frontière API HA. `frontend/cards/` : cartes lumière, générique et lave-linge. `frontend/v2/` : interface principale. `custom_components/mp_glass/` : Config Flow, Options Flow, stockage versionné, API authentifiée, assets publics sans données d’installation. Les écritures projet sont administrateur. Les commandes d’appareils passent par l’identité de l’utilisateur.

## Installation

Le paquet HACS contient le JS compilé. Le backend charge le module. Le Studio crée le dashboard **MP Nexus** s’il manque, par `lovelace/dashboards/create` et `lovelace/config/save`. Pas d’écriture directe dans `.storage/lovelace*`.

## Durabilité

Overrides, rôles, interface et plans appartiennent au projet. Une entité sans registre a une référence provisoire `state:<entity_id>`. Un schéma futur est refusé. La migration d’un projet de schéma 1 n’impose pas la v2.

## Rendu

Lit, sans CDN. La v1 dispose les cartes lumière et génériques. La v2 dessine chaque page, avec le plan à côté sur grand écran. Le cache structurel n’est pas invalidé par un simple changement d’état.

## Expérience

Un seul parcours, deux profondeurs : [ADR 0006](docs/adr/0006-one-path-two-depths.md). Le Studio présente la v2 comme interface principale, et la v1 comme interface d’origine encore disponible.

## Modes

MANAGED est le mode du dashboard généré. MANUAL permet d’ajouter les cartes MP Nexus dans un dashboard ordinaire. HYBRID reste un sujet de roadmap, non tranché ici.

## Risques

1. Compatibilité HA ciblée 2026.6+ ; l’instance de développement est 2026.9.1. Le support d’une version ne se déduit pas sans test.
2. Chargement global du module : à revérifier après une mise à jour HA.
3. Un refus de lecture des registres ne doit pas devenir un scan vide.
4. Identifiants provisoires, changements de pièce, appareils parents.
5. HACS dépend du dépôt public et d’une release dont le tag correspond au code servi.
6. Les envois Nexus et Gemini sortent de la maison : voir [SECURITY](docs/SECURITY.md).
7. Accessibilité, Safari et tablette murale demandent des essais réels.

Voir `docs/adr/`, `docs/HA_API_RESEARCH.md`, `DATA_MODEL.md`, `CAPABILITY_MODEL.md`, `PROJECT_CONFIG.md`.
