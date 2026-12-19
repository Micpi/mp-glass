# Sécurité et confidentialité

Le dashboard, le Studio et les commandes d’appareils restent dans Home Assistant. Il n’y a ni CDN ni télémétrie d’application. Le JavaScript servi ne contient pas les données de l’installation. Le projet est lu par le WebSocket HA authentifié. Les écritures exigent un administrateur. Les commandes passent par `callService` avec l’identité courante.

Le schéma projet est fermé : pas de jeton, PIN ou mot de passe. Un secret collé dans un nom libre n’est pas détectable. Les diagnostics ne contiennent ni noms, ni états, ni correspondances. L’export du projet contient les noms et correspondances choisis : le traiter comme une donnée privée. Les clés Gemini et Nexus restent dans les options de l’intégration, hors export et hors diagnostics.

Lit échappe les noms. Le plan 3D et les photos de fond sont en place : les images importées restent dans le stockage Home Assistant et ne sont servies qu’aux utilisateurs connectés. Les caméras n’ont pas de carte dédiée dans ce dépôt.

Sauvegarde : révision attendue, verrou serveur, copie avant remplacement. Un simple rescan n’écrit pas le projet.

Les droits admin / non-admin doivent être vérifiés sur une instance réelle. L’architecture seule ne prouve pas l’exécution.

## Ce qui sort de la maison

Deux fonctions envoient des données à un service extérieur, seulement lorsqu’une clé est configurée et que la fonction est utilisée.

### Assistant Nexus

Fournisseur par défaut : Groq, `https://api.groq.com/openai/v1`. Modèle par défaut : `openai/gpt-oss-120b`. Les options permettent une autre URL compatible avec l’API de chat OpenAI, et un autre modèle. Sans clé, Nexus répond qu’il faut l’IA seulement lorsque Assist n’a pas compris la demande.

Restent dans Home Assistant :

- les minuteurs et réveils reconnus sur place ;
- les phrases que l’agent Assist comprend, sur les entités exposées à Assist.

Partent vers le fournisseur configuré, lorsque la demande n’est pas traitée localement :

- la consigne de Nexus, le style de réponse et les faits que le foyer a demandé de retenir ;
- la demande de l’utilisateur et l’historique court de la conversation ;
- la liste des appareils exposés à Assist, regroupée par pièce, puis les résultats des outils appelés, y compris des états en direct ;
- si le modèle appelle l’outil foyer : les noms et états des personnes, la météo et jusqu’à quatre mesures de puissance, même si ces entités ne sont pas exposées à Assist.

La dictée envoie l’enregistrement audio au même fournisseur, vers `/audio/transcriptions`. Sur Groq, le modèle est `whisper-large-v3-turbo`, avec repli `whisper-large-v3`.

La voix « Voix Nexus » envoie le texte à prononcer au service de lecture à voix haute de Microsoft Edge, via `edge-tts`. Ce n’est pas le fournisseur de conversation.

Les clés ne sont pas journalisées. Un quota atteint est annoncé sans renvoyer la clé.

### Gemini et le plan

L’import d’un plan envoie à Google uniquement la page choisie : une image, ou la page PDF dessinée dans le navigateur. Les autres pages et les métadonnées du fichier ne partent pas. L’intégration vérifie taille, type et signature. Aucune entité ni aucun état Home Assistant n’est joint. Le modèle par défaut est `gemini-3.8-flash` ; `gemini-3.5-flash-lite` est le modèle rapide. En mode add-on, le worker rasterise la page puis envoie l’image.

Selon Google, les données du palier gratuit peuvent servir à améliorer leurs produits. L’accord d’envoi est demandé pour chaque fichier. Détail : [FLOORPLAN](FLOORPLAN.md#gemini-et-gratuité) et [GEMINI_QUICKSTART](GEMINI_QUICKSTART.md).

Cette documentation décrit le code. Elle ne remplace pas un essai réel d’appel Gemini, Groq ou Edge.

## Mode kiosque

MP Nexus peut s’afficher sans la barre ni le menu de Home Assistant. Les non-administrateurs sont ramenés sur le dashboard MP Nexus. La commande `mp_glass/kiosk` ne leur donne que l’adresse de ce dashboard.

C’est une règle d’interface. Un utilisateur connecté garde les droits que Home Assistant lui donne. Pour un invité, utiliser « Lecture seule ». Pour un écran partagé, ne pas utiliser un compte administrateur.

## Invités par lien ou QR code

**Plus → Utilisateurs** crée des invités. Chaque invité est un utilisateur Home Assistant, jamais administrateur. Home Assistant n’a pas de droits par appareil : un invité autorisé à commander peut tout commander.

- Invitation : 256 bits aléatoires, seule l’empreinte SHA-256 est enregistrée. Usage unique, 15 minutes pour un QR code, 24 heures pour un lien.
- Le secret est placé après `#`, puis envoyé en POST à `/api/mp_glass/invite`.
- L’échange vérifie l’empreinte, l’expiration, le compte invité, `local_only` et HTTPS hors du réseau local.
- À la fin de l’accès, l’utilisateur est désactivé. « Supprimer » le retire de Home Assistant.
- Derrière un proxy mal configuré, `local_only` ne protège plus. L’écran Utilisateurs le signale.
