# Régler MP Nexus avec Claude

Claude peut construire votre plan 3D à partir d’un plan de maison (DWG, DXF, PDF, JPEG, PNG ou WebP), le corriger, le meubler, et changer les autres réglages de MP Nexus.

Il ne touche jamais directement à votre maison : il envoie une **proposition**, que vous acceptez ou refusez dans le Studio.

## Ce qu’il faut

- [Claude Desktop](https://claude.ai/download) sous Windows, ou Claude Code sur tout système avec Node.js 20 ou plus.
- MP Nexus installé dans Home Assistant. Les propositions demandent la version **0.94.0** ou plus récente (**0.95.0** pour les scènes, la voix, ce que Nexus sait et les invités), et la version correspondante de l’extension.
- Un compte **administrateur** de Home Assistant.

## 1. Créer le jeton

Dans Home Assistant : votre profil (en bas à gauche) → **Sécurité** → **Jetons d’accès longue durée** → **Créer un jeton**. Copiez-le tout de suite, il ne sera plus affiché.

Ce jeton ouvre toute votre maison. **Ne le collez jamais dans une conversation**, seulement dans les réglages ci-dessous. Pour l’annuler, supprimez-le sur la même page.

## 2. Installer dans Claude Desktop (Windows)

1. Téléchargez `mp-nexus-plan-3d-windows.mcpb` depuis la [dernière version de MP Nexus](https://github.com/Micpi/mp-glass/releases/latest).
2. Dans Claude Desktop : **Paramètres → Extensions**, puis glissez-y le fichier (ou double-cliquez dessus) et choisissez **Installer**.
3. Remplissez le nom de la maison, son adresse (exemple : `http://homeassistant.local:8123`), le jeton et le dossier où vous rangez vos plans.
4. Activez l’extension.

### Ou dans Claude Code

Depuis le dossier du projet, après `npm ci` et `node mcp/construire.mjs` :

```powershell
node mcp/dist/serveur.mjs configurer
```

La commande demande le nom, l’adresse et le jeton (qui ne s’affiche pas), puis teste la liaison. Ensuite :

```powershell
claude mcp add --scope user mp-nexus-plan -- node "C:/chemin/vers/mcp/dist/serveur.mjs"
```

### Plusieurs maisons

Lancez `configurer` une fois par maison. Les réglages sont dans `.mp-nexus/maisons.json`, dans votre dossier utilisateur ; Claude Desktop les lit aussi. Le jeton y est écrit en clair : gardez ce fichier pour vous.

## 3. S’en servir

> Ouvre le plan `maison.pdf`, construis le rez-de-chaussée et montre-moi le résultat.

Claude ouvre le plan, cale l’échelle, pose les pièces et vous questionne sur ce qui n’est pas sûr. Pour aller vite, préparez **une mesure réelle** (la longueur d’un mur, par exemple) et les noms des pièces.

Sans aucun plan sous la main, partez de la maison telle qu’elle est :

> Meuble les chambres de l’étage, et tourne le canapé du salon vers la baie.

> Donne à Nexus une ambiance plus chaude, et masque l’horloge.

> Crée une scène « Soirée film » : salon à 15 %, volets fermés.

> Retiens qu’on appelle le salon « le séjour », et prends le ton du majordome.

### Accepter ou refuser

Quand Claude a fini, une notification s’affiche dans Home Assistant et le Studio signale la proposition. Ouvrez **Studio → Assistants → Propositions** :

- **Maintenant** et **Avec ce changement** montrent votre maison avant et après.
- S’il y a plusieurs parties (un niveau, l’apparence…), décochez celles dont vous ne voulez pas.
- **Accepter** enregistre. **Refuser** ne change rien ; vous pouvez laisser un mot, que Claude lira.
- **Revenir à avant** annule une proposition acceptée, sans toucher à ce que vous avez changé depuis.

### Ce que Claude peut régler

| Partie | Réglages |
| --- | --- |
| Plan 3D | Niveaux, pièces, murs, portes, fenêtres, meubles, écrans, enceintes, linge, sauna, plusieurs maisons sur un terrain |
| Apparence | Ambiances, couleurs, photos de la bibliothèque, verre, textes, éléments affichés |
| Maison | Nom, menu, interface, noms et pièces des équipements |
| Écrans et personnes | Écrans réglés à part, présence sur le plan |
| Scènes | Créer, modifier, supprimer une scène de MP Nexus ; l’aperçu montre la maison telle que la scène la laisserait |
| Nexus | Voix de la maison, personnalité, ce qu’il sait de vous |
| Invités | Proposer un nom, une durée et des droits |

**Invités.** Claude ne voit et ne crée jamais ni lien, ni QR code, ni mot de passe. Quand vous acceptez, le Studio ouvre la page Invités déjà remplie : c’est vous qui créez l’accès. Il se retire sur cette même page, pas avec « Revenir à avant ».

**Ce que Nexus sait.** Les mots de passe, codes et clés sont refusés.

Restent à faire vous-même : importer une photo personnelle (dans le Studio) et choisir le mot d’éveil (sur chaque écran, car il demande son micro).

### Avec une version plus ancienne de MP Nexus

Avant la 0.94.0, il n’y a pas de proposition dans le Studio : Claude vous montre le plan et ce qui change, puis l’enregistre après votre oui. Une copie du projet est faite avant ; pour revenir en arrière, dites : « Remets le plan d’avant ».

## Selon le format

| Format | Ce qui est lu | À prévoir |
| --- | --- | --- |
| DWG, DXF | Murs, noms, surfaces, portes, fenêtres et meubles si le dessin les nomme | Le DWG doit être converti (voir plus bas) |
| PDF d’architecte | Murs, noms et surfaces ; portes et fenêtres d’après les vides des murs | Confirmer le type des ouvertures |
| Photo, scan, image | Murs épais et ouvertures ; Claude lit les noms et les meubles sur l’image | Une mesure réelle, et une relecture plus attentive |

Une photo prise de biais déforme les pièces : préférez un scan à plat.

### Fichiers DWG

Le DWG est un format fermé d’Autodesk. L’outil le convertit **sur votre ordinateur** avec un programme déjà installé. Il utilise le premier trouvé :

1. **AutoCAD ou AutoCAD LT**, s’il est installé : rien d’autre à faire. Il fonctionne sous votre propre licence.
2. **ODA File Converter**, gratuit, à télécharger sur [opendesign.com](https://www.opendesign.com/guestfiles/oda_file_converter). Son éditeur n’autorise pas à le redistribuer, il n’est donc pas fourni ici.
3. **LibreDWG** (`dwg2dxf`), logiciel libre sous licence GPL : indiquez son chemin dans la variable `MP_NEXUS_DWG2DXF`.

Sans aucun des trois, enregistrez le dessin en **DXF** depuis votre logiciel de dessin, ou demandez un DXF à votre architecte.

## Vie privée

- Le fichier du plan reste sur votre ordinateur. **Les images et les textes que Claude consulte sont envoyés à Claude**, comme tout ce que vous partagez avec lui.
- L’image du plan n’est envoyée dans Home Assistant que si vous demandez un fond de plan pour le Studio.
- Le jeton n’est jamais montré à Claude ni écrit dans un brouillon, une sauvegarde ou un message d’erreur. Une adresse Internet sans `https` est refusée.
- Brouillons et sauvegardes sont dans `.mp-nexus`, dans votre dossier utilisateur.

## Limites

- Les murs en biais sont lus ; les murs courbes sont lus en segments droits.
- Le sens d’un meuble est déduit du mur le plus proche quand le dessin ne le dit pas.
- La hauteur sous plafond ne se lit pas sur un plan : elle est supposée à 2,50 m et signalée.
- L’extension toute prête existe pour Windows. Sur Mac et Linux, passez par Claude Code.
- Essayé sur la maison d’exemple de `mcp/exemples` dans les cinq formats et sur une maison de démonstration. Les propositions ont été essayées sur une maison de démonstration. Pas encore validé sur une maison réelle.

## En cas de problème

- **« refuse le jeton »** : le jeton a été supprimé ou mal copié ; créez-en un nouveau.
- **« intégration mp_glass absente »** : installez MP Nexus dans Home Assistant.
- **La proposition n’apparaît pas** : vérifiez que MP Nexus est en 0.94.0 ou plus, que Home Assistant a redémarré, et que votre compte est administrateur.
- **Il manque des pièces** : dites à Claude quels calques ou quels traits sont les murs, ou de tracer la pièce à la main.
