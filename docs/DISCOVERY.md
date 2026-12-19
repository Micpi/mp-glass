# Découverte

Le lecteur frontend demande les listes area, device, entity et floor par le WebSocket de la session courante. Les états viennent du `hass` courant. Le cache structurel dure 60 secondes par connexion. Un rescan l’invalide. Ce n’est pas encore un abonnement aux événements de registre. Un dashboard déjà ouvert se régénère pour refléter un changement de structure.

Un refus des registres principaux est une erreur explicite. Une API d’étages absente donne un avertissement et le dashboard continue sans étages. Un refus de permission n’est pas traité comme une API absente.

La classification des cartes de page reste volontairement étroite : le domaine `light` donne une carte lumière, tout le reste une carte générique. Aucun nom de marque n’est cherché dans l’identifiant.

À côté, `planKind` reconnaît pour le plan, les détails et la v2 : lumière, volet, thermostat, température, humidité, lecteur, lave-linge, ouverture, présence. Le diagnostic et les entités de configuration restent hors de cette liste. Ce classement n’ajoute pas de carte Lovelace Climate, Cover ou TV.

Les relations `via_device_id` sont conservées, sans fusion automatique. Une entité sans registre porte un identifiant provisoire. « Sans pièce » compte les équipements sans zone, y compris ceux qui n’ont pas de carte spécialisée.
