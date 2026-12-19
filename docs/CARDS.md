# Cartes et commandes

Le registre de cartes Lovelace produit aujourd’hui trois cartes. Les autres équipements se commandent ailleurs : fenêtre Détails, plan 3D, pages v2.

| Carte | Affichage | Commandes |
| --- | --- | --- |
| MP Nexus Light | Nom, état, luminosité déclarée | Allumer/éteindre, brightness_pct si DIM, fenêtre Détails |
| MP Nexus Generic | Nom et état | Fenêtre Détails |
| MP Nexus Lave-linge | Buanderie, cycle, temps, programme, progression, puissance, énergie, hublot si disponibles | Aucune commande ; détection automatique des machines |

La carte lave-linge se choisit dans le sélecteur Home Assistant. Elle regroupe les capteurs d’un appareil. L’aperçu fictif est sur `/?laundry`.

La découverte des cartes de page classe une entité `light` comme lumière, et le reste comme générique. Le plan, lui, reconnaît aussi volet, thermostat, température, humidité, lecteur, lave-linge, ouverture et présence. Ces types ne créent pas encore de carte Lovelace dédiée.

En mode MANUAL, ajouter MP Nexus Light et choisir une lumière. `debug` montre les preuves lorsque l’administrateur l’active dans la stratégie.

Unavailable ou unknown désactive les commandes. Une erreur de service s’affiche. Les noms passent par Lit.

## Fenêtre Détails

« Détails » ouvre `mp-glass-detail` : luminosité, température de couleur et couleur d’une lumière ; position et inclinaison d’un volet ; consigne, modes et préréglages d’un thermostat ; transport, volume et source d’un lecteur ; serrure, interrupteur, ventilateur, scène. Échap, la croix ou le fond ferment la fenêtre. « Réglages Home Assistant » ouvre le dialogue natif.

Les barres et cadrans n’envoient la commande qu’au relâcher, puis attendent l’état Home Assistant.

## Historique

`frontend/history.ts` lit l’historique de l’utilisateur : courbe pour une grandeur, bande d’états sinon. Périodes : 12 h, 24 h, 7 jours.

## MP Nexus v2

L’interface principale n’utilise pas ces cartes comme mise en page. Elle montre l’accueil, les lumières, les pièces, le multimédia et Plus, avec le plan. Les lecteurs se commandent sur Multimédia. Le climat et les volets détectés ont des commandes dans cette interface. Ce n’est pas la livraison des cartes Lovelace Climate, Cover et TV, qui restent dans la roadmap.

Voir [registre](CARD_REGISTRY.md).
