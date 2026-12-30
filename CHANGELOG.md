# Changelog

## 0.104.4 — Pincer pour zoomer, où que soient les doigts

- **La maison ne tourne plus dans tous les sens quand on pince.** Si un doigt tombait sur le nom d’une pièce, une ampoule, une pochette de musique, le soleil, un appareil ou la réglette des étages, la 3D ne comptait qu’un doigt sur deux, et tournait en sautant de l’un à l’autre. Les deux doigts comptent maintenant ensemble, quel que soit celui qui se pose le premier.
- **Pincer n’ouvre plus rien par erreur.** Un doigt resté immobile pendant le pincement ne touche plus la pièce, le nom ou la pochette qui se trouve dessous.
- **Rien ne change avec un seul doigt.** Toucher un nom, rester appuyé sur une pièce ou déplacer une pochette fonctionne comme avant.

## 0.104.3 — Recentrer répond tout de suite

- **Recentrer n’ignore plus un toucher.** Sur le plan 3D, après un appui long sur Recentrer pour enregistrer la vue, le bouton restait sourd pendant presque une seconde. Il répond maintenant dès le toucher suivant.
- **Encore deux vérifications fiabilisées.** L’une touchait un étage pendant que la maison bougeait encore, l’autre saisissait une pochette de musique avant qu’elle soit posée sur sa pièce.

## 0.104.2 — Des vérifications fiables

- **Rien ne change à l’écran.** Cette version concerne les vérifications automatiques faites avant et après chaque publication : elles échouaient souvent sans qu’il y ait de défaut dans Nexus.
- **Des tests qui attendent ce qu’ils regardent.** Certains arrivaient après la fin d’une animation, ou visaient un mot encore en mouvement. Ils suivent maintenant l’état réel de l’écran ; ce qu’ils vérifient reste le même.
- **Une machine par test à la fois.** Sur GitHub, deux maisons en 3D dessinées en même temps se ralentissaient jusqu’à dépasser les délais. Quatre machines se partagent désormais la suite, chacune un test après l’autre.
- **Validation.** Les tests instables répétés quatre fois de suite sur un ordinateur chargé : 152 réussites sur 152.

## 0.104.1 — Le centre de la maison s’ouvre

- **Les cloisons sont enfin reconnues.** Quand un plan laisse l’épaisseur des murs entre les pièces, Nexus prenait chaque cloison pour une façade et la dessinait aussi vive que le contour. La version 0.104.0 n’y changeait donc presque rien. C’est corrigé, sans rien modifier au plan.
- **Un plan ouvert vu de loin.** Sur la vue d’ensemble de l’hologramme, les cloisons ne sont plus qu’un tracé au sol et les portes intérieures fermées disparaissent. Une porte ouverte reste visible, et Volets ou Ouvrants les remontre toutes.
- **Du relief.** Les façades du fond passent derrière celles de devant, et suivent quand on tourne la maison.
- **Une pièce allumée se détache.** Ses murs reviennent avec sa lumière.
- **Rien ne change à l’intérieur d’une pièce**, ni pour la maison à plusieurs étages vue en entier, ni dans le Studio.
- **Validation.** Comparé avant et après sur un plan de onze pièces aux murs épais, de haut et presque à l’horizontale ; pas encore dans une vraie maison.

## 0.104.0 — Une maison plus lisible en un coup d’œil

- **Chaque trait à sa place.** Sur la vue d’ensemble de l’hologramme, le contour de la maison reste vif et les murs intérieurs s’affinent. Les pièces allumées ressortent tout de suite.
- **Ce qui est ouvert se voit.** Une porte ou une fenêtre fermée se fait discrète ; ouverte, elle garde tout son éclat. En choisissant Volets ou Ouvrants, toutes reviennent au premier plan.
- **Les meubles quand il faut.** De loin, seuls les grands restent, en léger : lit, canapé, table, baignoire, plan de travail, escalier. En entrant dans une pièce, tous ses meubles et ses détails reviennent.
- **Des noms plus nets.** Les larges ombres derrière les noms des pièces laissent place à un fin contour sombre, et les noms sont mieux centrés.
- **Une ampoule veut dire « allumé ».** L’ampoule à côté d’un nom ne s’affiche plus que si la pièce est éclairée. À la souris ou au clavier, celle d’une pièce éteinte revient sur son nom ; au doigt, on entre dans la pièce pour l’allumer.
- **Rien d’autre ne change.** La maison à plusieurs étages vue en entier, le Studio, la sphère et les couleurs restent les mêmes.
- **Validation.** Comparé avant et après sur une maison de démonstration de onze pièces très meublées, sur ordinateur, écran large et téléphone ; pas encore dans une vraie maison.

## 0.103.0 — Nexus propose les ambiances de vos habitudes

- **Nexus remarque ce que vous faites souvent.** Quand une pièce est réglée à la main de la même façon et au même moment, à 30 minutes près, au moins cinq jours sur quatorze, une carte le dit sur l’accueil : « Salon : en semaine, vers 19:00, vous réglez les lumières à 40 %. En faire une ambiance ? »
- **Trois réponses.** « Créer l’ambiance » : elle rejoint vos scènes. « La lancer en semaine » (ou chaque jour, ou le week-end) : Nexus crée aussi la routine, que vous retrouvez dans Routines et dans Home Assistant. « Non merci » : cette habitude n’est plus proposée. Rien n’est créé sans votre réponse.
- **Discret.** Une seule carte à la fois, et pas deux le même jour. Elle ne s’affiche que pour un administrateur.
- **La semaine et le week-end à part.** Pour le week-end seul, il faut quatre jours sur quatre semaines. Un volet fermé en suivant le soleil est proposé au coucher du soleil plutôt qu’à une heure fixe.
- **Ce qui compte.** Les lumières et les volets réglés sur un écran ou à l’interrupteur. Les gestes venus d’une automatisation, d’un script ou d’une scène sont écartés. Un interrupteur qui passe par une automatisation n’est donc pas compté. Portails, portes de garage et serrures ne sont jamais suivis.
- **Vos données restent chez vous.** Nexus garde au plus 28 jours de réglages dans Home Assistant, sans noter qui les a faits. Dans Plus → Routines, un interrupteur arrête tout et efface ces notes ; un bouton les efface sans arrêter.
- **Patience.** L’observation commence à l’installation de cette version : la première proposition demande environ une semaine. Les habitudes sont relues chaque nuit.
- **Démo.** Ajouter `&habits` à l’adresse de la démo Nexus (`?spatial&v2`) montre une habitude déjà apprise.
- **Validation.** Essayé sur la maison de démonstration, au téléphone et sur ordinateur. La reconnaissance est vérifiée avec des semaines de réglages simulées, pas encore dans une vraie maison.

## 0.102.0 — Nexus s’ouvre deux fois plus vite

- **Une ouverture plus rapide.** L’interface et la maison 3D se chargent ensemble, au lieu de s’attendre. Sur nos mesures, avec un appareil volontairement ralenti, l’interface apparaît en 2,6 s au lieu de 6,7 s à la première visite, et la maison en 4,7 s au lieu de 9,1 s aux visites suivantes.
- **Nexus se prépare d’avance.** Si Home Assistant s’ouvre sur une autre page, un appareil qui a déjà affiché Nexus en charge les fichiers sans bruit, une fois la page tranquille. Rien n’est préparé quand l’économie de données est active, ni sur un appareil qui n’a jamais ouvert Nexus.
- **Moins à télécharger.** Le Studio, les autres langues et les photos ne se chargent que s’ils servent : 630 Ko au lieu de 820 pour ouvrir la maison.
- **Un écran plus disponible.** Quand un capteur change dans la maison, la mise à jour de l’écran demande 6 ms au lieu de 45 : les alertes et la place de chaque appareil ne sont plus recalculées pour rien, et plusieurs changements ne font plus qu’un seul dessin.
- **La photo ne fait plus attendre la maison.** Son analyse, qui règle la lumière du jour, se fait à côté de l’affichage. Un navigateur qui ne le permet pas garde l’ancienne méthode.
- **Rien ne change à l’écran** : mêmes images, mêmes gestes, mêmes réglages.
- **Validation.** Mesuré avant et après sur la même maison de démonstration (trois étages, plus de 900 capteurs), sans carte graphique ; les temps réels dépendent de l’appareil. Ouverture vérifiée en français, anglais, russe et allemand.

## 0.101.0 — Les mots du bas règlent la maison

- **Un mot, un réglage.** Toucher Lumières, Climat, Volets ou Musique en bas de l’écran montre toujours cette ambiance sur la maison, et ouvre maintenant son réglage dans la sphère : on touche une pièce pour ne régler qu’elle, ou l’on règle tout l’étage affiché ou toute la maison.
- **Les mots restent en vue** pendant le réglage : on passe des lumières aux volets d’un seul geste. Toucher le même mot, la flèche de retour ou la sphère referme le réglage, et la maison garde l’ambiance choisie.
- **Les mêmes mots partout.** « Ouvrants » devient « Volets » et « Médias » devient « Musique » en bas de l’écran, comme dans la sphère, dès que la maison a des volets ou de la musique à régler. Sinon, l’ancien mot reste et ne fait que montrer.
- **Rien d’autre ne change.** La sphère garde tous ses réglages, les scènes et la voix ; l’historique et les boutons de droite restent à leur place. Pendant l’historique et les prévisions, les mots ne font que changer l’ambiance.
- **Validation.** Essayé au doigt simulé et à la souris de 320 × 568 à 3440 × 1440, sur une maison de démonstration à trois étages.

## 0.100.0 — Le vrai soleil, les prévisions, et quatre gestes de plus

- **La course du soleil.** Le soleil suit maintenant un grand arc au-dessus de la maison, de son lever à son coucher réels, plus haut en été qu’en hiver. La photo est éclairée depuis l’endroit où il se trouve. La nuit, la lune prend sa place, avec sa vraie forme du jour et ses propres heures. Quand elle n’est pas levée, le ciel reste vide.
- **Le soleil ne se déplace plus à la main**, sauf dans les prévisions.
- **Les prévisions.** On touche le soleil, ou « 17° dehors » dans la phrase : les jours à venir s’ouvrent, avec leur courbe de température et leur pluie heure par heure. En glissant sur la frise, ou en tirant le soleil, la lumière, le ciel, la pluie et la neige de cette heure se montrent autour de la maison. Rien n’est commandé dans la maison. Il faut une entité météo qui donne ses prévisions par heure ; sinon, l’entrée n’apparaît pas.
- **Rester appuyé sur une pièce.** Ses réglages sortent autour du doigt : lumières, volets, musique, climat. On glisse vers l’un d’eux et on lâche pour l’éteindre, l’allumer, le fermer ou l’ouvrir ; en y restant, on monte ou descend le doigt pour doser. Lâchés tout de suite, les mots restent à toucher.
- **La phrase se touche.** « 3 pièces allumées », « 1 pièce en chauffe » : on touche les mots, la maison montre lesquelles, et la commande utile se place à côté : Éteindre, Baisser de 1°, Monter de 1°.
- **Derniers gestes.** Un bouton à droite garde les huit derniers gestes faits sur l’écran. Toucher l’un d’eux montre un instant la maison sans lui ; Annuler remet comme avant, même plus tard. Les portails, les serrures et les changements de morceau n’y figurent jamais.
- **Le geste montré.** Tant qu’un geste n’a jamais été fait sur cet appareil, un point de lumière le montre de temps en temps, quand personne ne touche l’écran. Il s’arrête dès que le geste est fait, ou après quatre fois.
- **Corrigé.** Après un simple appui sur la maison, elle ne se recadrait plus à l’ouverture d’un panneau. Sur les très petits téléphones, les mots sous la sphère ne se touchent plus.
- **Validation.** Essayé au doigt simulé et à la souris de 320 × 568 à 3440 × 1440, sur une maison de démonstration à un étage et à trois.

## 0.99.0 — Les gestes, directement sur la maison

- **Montrer la pièce.** Avec Lumières, Volets, Musique ou Climat, les pièces ne sont plus des signes au-dessus de la sphère : chacune porte un point sur la maison, à sa place, avec son nom et son état. Le point le plus proche du doigt répond.
- **La sphère se remplit.** Elle affiche la valeur et se remplit jusqu’à elle, dans la couleur de ce qu’on règle. Une fois une pièce choisie, on glisse sur la sphère elle-même pour monter ou descendre, sans quitter le menu. Au clavier, les flèches font de même.
- **Dans les deux sens.** Pendant un réglage, le doigt va aussi de côté : du blanc chaud au blanc froid, morceau précédent ou suivant, chauffer, auto ou rafraîchir. Seulement ce que les appareils savent faire. Un climatiseur arrêté n’est jamais rallumé par ce geste.
- **Plusieurs pièces à la fois.** On touche plusieurs pièces, ou on passe dessus en glissant : elles se règlent ensemble et gardent leurs écarts.
- **Entourer.** On dessine un trait autour de plusieurs pièces, et elles sont choisies ensemble.
- **Lampe par lampe.** On touche une pièce une deuxième fois, ou on reste dessus en glissant : ses lampes s’ouvrent autour d’elle, chacune avec son nom. De même pour ses volets, ses enceintes et ses climatiseurs.
- **Emporter.** On tire une pièce vers une autre. L’éclairage et sa teinte, l’ouverture des volets ou la température y sont copiés. La musique continue dans l’autre pièce avec Music Assistant ou Sonos ; ailleurs, les enceintes d’un même système jouent ensemble, et Nexus dit quand aucune pièce ne peut la reprendre.
- **Et aussi.** Après un geste, Nexus propose la suite dans les mêmes pièces : fermer les volets, tamiser ou éteindre la lumière, couper la musique, baisser à 18°. Annuler remet tout comme avant, sauf la musique déplacée d’une pièce à l’autre.
- **Tout reste à portée.** Quand la sphère est basse sur l’écran, la course du doigt se raccourcit pour atteindre zéro.
- **Trois blancs** (Chaud, Neutre, Froid) sous la sphère, les mêmes que dans les pièces, pour les lampes qui le permettent.
- **Ce qui change.** Depuis toute la maison, on va droit aux pièces de tous les étages, sans passer par le choix de l’étage. Dans une pièce, l’arc garde ses appareils.
- **Validation.** Essayé au doigt simulé et à la souris de 320 × 568 à 3440 × 1440, sur une maison de démonstration à un étage et à trois.

## 0.98.0 — La sphère règle toute la maison

- **Quoi, où, combien.** La sphère n’ouvre plus seulement les scènes : cinq mots en sortent, Lumières, Volets, Scènes, Musique et Climat. Un mot sans appareil dans la maison n’apparaît pas.
- **En un seul geste.** On glisse de la sphère vers un mot, puis vers un lieu, et on lâche : la lumière s’éteint ou s’allume, le volet se ferme ou s’ouvre, la musique se met en pause ou reprend. En s’arrêtant sur le lieu, ou en continuant au-dessus, on monte ou descend le doigt pour doser. La maison montre le résultat avant que l’ordre parte. Revenir sur la sphère annule le geste.
- **Ou au toucher.** Un mot, un lieu, puis la même barre que dans les pièces, avec ses commandes : éteindre, tamiser, plein feu ; ouvrir, arrêter, fermer ; pause, précédent, suivant ; plus ou moins chaud. Retoucher un lieu ouvre ce qu’il contient, jusqu’à la lampe ou au volet.
- **Selon la vue.** Depuis toute la maison : les étages, ou les pièces s’il n’y a qu’un étage. Depuis un étage : ses pièces. Depuis une pièce : ses appareils. Le lieu le plus large se trouve juste au-dessus de la sphère, et toute la maison reste à portée.
- **Les scènes** gardent leur arc, leur aperçu et la scène conseillée, derrière le mot Scènes.
- **Annuler** est proposé après chaque geste et à côté des commandes.
- **Parler et Écrire** encadrent la sphère. Rester appuyé dessus sert toujours à parler.
- **Ce qui change.** Tourner le doigt autour de la sphère ne règle plus les lumières ; la molette et les flèches du clavier le font encore. Portes de garage et portails ne sont jamais commandés depuis la sphère.
- **Corrigé.** Sur téléphone, la scène conseillée pouvait se décaler et recouvrir sa voisine.
- **Validation.** Essayé au doigt simulé et à la souris de 320 × 568 à 3440 × 1440, sur une maison de démonstration à un étage et à trois.

## 0.97.0 — Une seule barre dans la pièce

- **La vue d’une pièce est allégée.** Le nom de la pièce, quatre mots (Lumière, Volets, Climat, Médias) et une seule barre. Seuls les mots utiles à la pièce apparaissent.
- **La barre se déplie.** On touche le mot choisi une deuxième fois : les appareils et les commandes apparaissent autour de la barre. Encore une fois, et tout se replie.
- **Lampe par lampe.** Toutes ensemble ou une seule, éteindre, et trois blancs (Chaud, Neutre, Froid) pour les lampes qui le permettent.
- **Volet par volet.** Ouvrir, arrêter, fermer, tous ou un seul.
- **Climat.** La température demandée, les modes de l’appareil (chauffer, rafraîchir, auto, arrêter) et la vitesse de ventilation.
- **Médias.** Le volume, précédent, pause, suivant, le choix de la source et Nexus Music. Pour une télévision, la télécommande s’ouvre par-dessus la pièce et la rend en se fermant.
- **En option : régler en touchant la pièce.** Chaque lampe, volet, télévision ou climatisation porte un petit repère sur le dessin ; on le touche et la barre s’en occupe. Désactivé par défaut. Dans le Studio, page Apparence, Maison 3D, ou dans Plus, Personnaliser.
- **La sphère reste visible** dans les pièces, et s’utilise comme sur l’accueil.
- **On change de pièce** avec les flèches, ou en glissant le doigt sur son nom, même en partant d’une flèche.
- **Ce qui quitte la pièce.** Les deux colonnes et leurs fils, la grande pochette du morceau, l’humidité et la ligne « Quelqu’un est ici ». Le bouton « Tous les équipements » donne toujours la liste complète.
- **Claude peut proposer l’option.** Il faut installer la nouvelle extension pour cela.
- **Validation.** Chaque commande essayée avec de vrais appuis en 390 × 844, 320 × 568, 844 × 390, 820 × 1180 et 1024 × 768, et à la souris en 1440 × 900 et 3440 × 1440, sur une maison de démonstration.

## 0.96.0 — Quatre façons d’apparaître

- **Plus de galaxie.** Il ne reste que l’effet : des points de lumière qui se rassemblent pour former la maison, à l’ouverture de Nexus et en allant vers l’écran de repos.
- **Quatre apparitions au choix.** Étoiles (par défaut) : les points descendent doucement et se posent. Levée : les murs montent du sol, étage par étage. Balayage : une vague de lumière révèle la maison d’un côté à l’autre. Brume : une poussière de lumière se resserre autour d’elle.
- **Un réglage « Apparition de la maison ».** Dans le Studio, page Apparence, Maison 3D : la maison affichée à côté rejoue aussitôt l’apparition choisie. Aussi dans Plus, Personnaliser, pour un seul écran ou pour toute la maison.
- **Plus rapide.** Les points se rassemblent en 3 secondes environ au lieu de 4, sur un étage comme sur plusieurs.
- **Au retour après une absence**, une maison à plusieurs étages rejoue maintenant toute son apparition, points compris.
- **Claude peut le proposer.** Le réglage rejoint ceux que l’extension connaît ; il faut installer la nouvelle extension pour cela.
- **Validation.** Quatre apparitions comparées sur un étage et sur trois, ordinateur et téléphone. Réglage regardé en 390 × 844, 320 × 568, 820 × 1180 et 1440 × 900, dans le Studio et dans Personnaliser.

## 0.95.0 — Écrans, personnes, scènes, invités et voix

- **La même constellation partout.** Une maison d’un seul étage naît maintenant de la galaxie, comme une maison à plusieurs niveaux, et la traverse aussi pour aller à l’écran de repos. L’ancien dessin en traits disparaît.
- **Page Écrans.** Chaque écran est une ligne à toucher : son style, sa pièce de départ, l’affichage TV et ce qu’il montre des personnes. L’écran ouvert s’affiche à côté dans le vrai Nexus.
- **Page Personnes.** Les occupants d’abord, chacun avec sa couleur et ses appareils. Les réglages plus rares sont rangés dessous, repliés.
- **Invités dans le Studio.** Inviter pour une soirée ou pour toujours, donner un QR code, un lien ou un mot de passe, arrêter l’accès.
- **Scènes dans le Studio.** Les créer et les modifier dans la page. La maison affichée à côté montre le résultat, sans rien commander.
- **Voix de la maison.** Une voix commune à tous les écrans qui n’ont pas choisi la leur, le ton de Nexus, et ce qu’il sait de la maison, à compléter ou à oublier.
- **Claude peut les proposer aussi.** Scènes, voix, personnalité, faits à retenir et invités rejoignent les propositions, avec l’aperçu, le choix partie par partie et « Revenir à avant ». Pour un invité, Claude ne propose que le nom, la durée et les droits : vous créez vous-même l’accès.
- **Navigation.** Scènes et Assistants (propositions et voix) ont leur place dans la barre. Sur téléphone, un menu « Plus » range les dernières pages.
- **Corrigé.** Avec l’hologramme, un écran réglé sur Immersion avec une pièce choisie s’ouvre maintenant dans cette pièce.
- **Limites.** Le mot d’éveil se choisit toujours sur chaque écran, car il demande son micro. Un invité accepté se retire depuis la page Invités, pas avec « Revenir à avant ». ChatGPT n’est pas encore relié.
- **Validation.** Chaque nouvelle page essayée avec de vrais appuis en 390 × 844, 320 × 568, 820 × 1180, 1024 × 768 et regardée en 3440 × 1440. Scène créée puis enregistrée sans rien commander, invitation donnée une seule fois puis arrêtée, proposition annulée proprement si la maison la refuse. Apparition vérifiée sur un étage et sur plusieurs.

## 0.94.0 — Claude propose, vous décidez

- **Claude peut régler Nexus.** On lui demande « Meuble le salon » ou « Donne à Nexus une ambiance plus chaude », et il prépare le changement. Il ne touche jamais directement à la maison : il envoie une proposition.
- **Une page Propositions dans le Studio.** On y voit la maison « Maintenant » et « Avec ce changement », et la liste de ce qui change en quelques mots. S’il y a plusieurs parties, on garde seulement celles qui plaisent.
- **Accepter, refuser, revenir à avant.** Rien n’est enregistré sans accord. Un refus peut porter un petit mot, que Claude lira. Une proposition acceptée s’annule plus tard, sans toucher à ce qui a été changé depuis.
- **Rien ne s’écrase en silence.** Les réglages en cours sont enregistrés à part avant d’accepter. Si la maison a changé ailleurs entre-temps, le Studio le signale et demande de regarder à nouveau.
- **Une notification** dans Home Assistant prévient qu’une proposition attend, sans en dire le contenu. Seuls les administrateurs peuvent la lire et répondre.
- **Tout le plan 3D.** Claude peut maintenant partir de la maison telle qu’elle est, sans plan à fournir : tirer le coin d’une pièce, proposer des meubles, régler l’épaisseur et les capteurs d’une ouverture, tourner un écran, placer plusieurs maisons sur un terrain, choisir les appareils d’une pièce.
- **Les autres réglages.** Nom, menu, interface, apparence, écrans, présence, noms et pièces des équipements.
- **À faire de votre côté.** Installer la nouvelle extension `mp-nexus-plan-3d-windows.mcpb` dans Claude Desktop : l’ancienne ne connaît pas les propositions.
- **Limites.** Les scènes, les invités et la voix se règlent encore dans le Studio, tout comme l’ajout d’une photo personnelle. La liaison avec ChatGPT viendra plus tard. Essayé sur une maison de démonstration, pas encore sur une vraie maison.
- **Validation.** Essais de bout en bout : l’outil propose, la maison ne change pas, l’accord l’enregistre, le retour l’annule. Page essayée au doigt sur téléphone et tablette, et regardée de 320 à 3440 px de large.

## 0.93.0 — Le plan 3D se règle en le touchant

- **La maison en grand, les réglages à côté.** Dans le Studio, la page Plan 3D montre la vraie maison sur toute la hauteur. On touche une pièce, un mur, une porte ou un meuble, et ses réglages s’ouvrent à droite. Sur téléphone, le plan reste visible en haut et les réglages défilent dessous.
- **Une chose à la fois.** Le long formulaire disparaît. On va de la maison au niveau, à la pièce, puis à ce qu’elle contient ; un mot en haut ramène toujours un pas en arrière.
- **Agrandir une pièce en tirant un coin.** Les angles restent droits, le mur partagé avec la pièce voisine suit, et le coin s’aligne sur les autres murs. « Annuler » remet tout en place. La longueur d’un mur se tape aussi au clavier.
- **Tout se déplace au même endroit.** Meubles, portes, fenêtres, téléviseurs, enceintes et machines se glissent depuis la page de la pièce, sans choisir d’onglet. « Déplacer » se désactive pour regarder le plan sans rien bouger.
- **Mesurer.** On touche deux points du plan et la distance s’affiche.
- **Ce que contient la pièce, d’un coup d’œil.** Lampes, volets, chauffage, capteurs, portes, appareils et meubles, chacun sur sa ligne.
- **Poser un appareil derrière un mur.** Les murs sont transparents : toucher le sol d’une pièce vue à travers un mur y pose bien l’appareil, au lieu de ne rien faire.
- **Limites.** Le dessin précis d’un niveau, l’import d’un plan et la proposition de meubles gardent leurs fenêtres actuelles. Un mur courbe se règle par sa courbure, pas par sa longueur. Les pages Écrans et Personnes seront refaites dans une prochaine version.
- **Validation.** Page comparée avec la maquette validée, de 320 à 3440 px de large. Pièce, mur, meuble, coin et mesure essayés à la souris ; ajout et navigation essayés au doigt sur quatre tailles d’écran. Les anciens essais de l’éditeur ont été repris sur la nouvelle page.

## 0.92.0 — Le Studio à l’image de Nexus

- **Votre vraie page à côté des réglages.** Le Studio affiche maintenant le vrai Nexus, avec votre photo et votre maison, à la place d’un dessin simplifié. Chaque réglage s’y voit tout de suite. Cet aperçu ne commande rien : on peut le regarder sans risque d’allumer une lampe.
- **Un seul Studio.** Le mode essentiel et le mode expert disparaissent. En haut, cinq mots : Maison, Plan 3D, Apparence, Écrans, Personnes. Sur téléphone, la maison reste visible au-dessus des réglages et ces mots sont en bas, sous le pouce.
- **La page Maison dit ce qu’il reste à faire.** Équipements à ranger, pièces du plan à relier, pièces sans meubles : chaque ligne a son bouton pour y aller. Dessous, ce que contient la maison et la recherche d’un réglage.
- **Apparence complète.** Ces choix n’existaient que sur le dashboard, ils sont maintenant aussi dans le Studio : les ambiances, le fond de nuit, la lumière et la météo sur la photo, la maison en hologramme et son dessin à l’ouverture, les palettes et les douze couleurs du plan, l’intensité des halos, les calques, le nord du plan, le résumé et les scènes de l’accueil.
- **Tous les équipements au même endroit.** Un équipement déjà rangé peut être renommé, changé de pièce ou masqué, avec une recherche.
- **Un écran qui a ses propres réglages le dit.** Le Studio propose alors de les prendre pour toute la maison, ou de les retirer.
- **Limites.** La page Plan 3D garde ses outils actuels dans le nouveau cadre. Les pages Interface et Personnes montrent encore un aperçu simplifié. Les appareils suivis ne sont pas dessinés dans l’aperçu des autres pages. Avec l’ancienne interface v1, l’aperçu reste simplifié.
- **Validation.** Pages comparées avec la maquette validée, de 320 à 3440 px de large, et touchées au doigt sur deux tailles de téléphone. La recherche mène à chacun des réglages qu’elle propose.

## 0.91.0 — Constellation

- **La maison en points de lumière.** En hologramme, « Toute la maison » se dessine en fins contours et en étoiles posées sur les murs. À l’ouverture, une galaxie se rassemble et devient la maison. Les lumières et les températures brillent à leur vraie place, à l’intérieur.
- **Passer d’un étage ou d’une pièce à l’autre.** Les points coulent d’un dessin au suivant. L’étage ouvert est seul à l’écran : les autres ne se replient plus en tranches.
- **La maison suit la vie.** Les personnes présentes sont au-dessus du toit, avec leur initiale. Un orage passe dans le ciel de la maison. Pendant les heures de nuit, elle s’assombrit une fois toutes les lampes éteintes.
- **L’écran de repos.** La maison devient une galaxie quelques secondes, reprend sa place, puis tourne lentement. L’heure est écrite en étoiles.
- **La musique d’une pièce à l’autre.** Sur « Médias », la pochette de ce qui joue se pose sur sa pièce. On la glisse vers une autre pièce et la musique y continue. En restant un instant au-dessus, les deux pièces jouent ensemble. Un simple toucher ouvre la pièce.
- **Une seule écriture partout.** Accueil, pièces, réglages, historique et pages du menu partagent les mêmes lettres, couleurs et marges. Rien n’est écrit en dessous de 13 px, et des boutons encadrés deviennent de simples mots. La sphère reste violette quand la musique joue, quelle que soit la pochette.
- **Plus d’informations qui se superposent.** Les noms des étages et la maison suivent la hauteur réelle du résumé, même avec une suggestion longue. Sur les très petits téléphones, le bouton « Lumières » ne recouvre plus le dernier étage.
- **Limites.** Continuer la musique ailleurs demande Music Assistant ou Sonos. Les autres enceintes d’un même système jouent seulement ensemble ; entre deux systèmes différents, rien n’est proposé. La maison en points concerne les plans à plusieurs étages en hologramme. Avec les effets coupés, tout reste immobile.
- **Validation.** Pages comparées avec la maquette validée et recherche des textes qui se touchent, sur dix tailles de 320 à 3440 px. Pochette glissée au doigt sur téléphone et tablette, et au clavier.

## 0.90.1 — La maison entière, sans traits qui se croisent

- **Des volumes nets.** Dans la vue « Toute la maison » de l’hologramme, les murs de devant cachent ceux de derrière. Il ne reste que le contour des étages et le dessin des pièces sur le dessus.
- **Chaque couleur dans sa pièce.** Lumières et températures remplissent exactement la pièce dessinée, au lieu de flotter au niveau du sol. Celles d’un étage recouvert se voient encore, en transparence.
- **Le cadran passe derrière la maison** au lieu de la traverser.
- **Limites.** Un étage ouvert seul garde ses murs transparents, pour voir l’intérieur. Le plan classique ne change pas.
- **Validation.** Images comparées avant et après sur deux maisons fictives à trois étages, dont une aux contours irréguliers avec un mur courbe, de 390 à 3440 px de large.

## 0.90.0 — Une maison à plusieurs étages, enfin lisible

- **La maison rassemblée.** Sur la page Nexus en hologramme, les étages ne flottent plus loin les uns des autres : ils se posent l’un sur l’autre, à leur vraie place. La maison redevient une maison, bien plus grande à l’écran.
- **Un étage en avant.** L’étage choisi s’ouvre en grand avec ses pièces, ses meubles et ses mesures ; les autres se replient en fines tranches au-dessus et en dessous. Le passage de l’un à l’autre est animé et garde l’angle de vue.
- **L’ascenseur.** Un fil de lumière à gauche, avec un arrêt pour toute la maison et un par étage. On touche un arrêt, ou on glisse le long du fil et la maison change d’étage sous le doigt. Il remplace les étiquettes encadrées et la rangée « Tous / Sous-sol / … ».
- **Chaque étage dit l’essentiel.** À côté de son arrêt : lumières, températures, ouvrants ou médias selon le bouton choisi en bas, les personnes présentes, et en doré une alerte de sécurité, un chauffage fenêtre ouverte ou un sauna prêt. Sur téléphone, seul l’étage affiché est écrit ; les autres apparaissent sous le doigt.
- **Le bouton choisi reste choisi.** Climat, Ouvrants ou Médias ne disparaissent plus en passant par un étage qui n’en a pas.
- **Studio.** « Placer le niveau dans la maison » décale un étage de gauche à droite et d’avant en arrière si son alignement n’est pas le bon.
- **Limites.** Des étages dessinés chacun de leur côté, sans coins communs, sont centrés les uns sur les autres : à corriger dans le Studio si besoin. Le plan classique, hors hologramme pleine page, garde ses étages écartés et ses étiquettes.
- **Validation.** Ascenseur touché et glissé du doigt en 320, 390, 820 et 844 px de large, à la souris et au clavier sur ordinateur ; images vérifiées de 390 à 3440 px, avec des étages de même taille et de tailles différentes.

## 0.89.1 — « Parler » et « Régler » répondent au toucher

- **Au téléphone.** Quand les scènes étaient ouvertes, l’anneau des boutons, pourtant invisible, recevait le toucher à la place de « Parler » et de « Régler ». Il s’efface maintenant pour de bon.
- **Lumières.** Pour la même raison, le cercle de réglage autour de la sphère ne pouvait pas être repris du doigt sur téléphone. C’est corrigé aussi.
- **Validation.** Chaque bouton autour de la sphère est désormais touché du doigt en 320, 390, 820 et 844 px de large.

## 0.89.0 — La sphère Nexus prend vie

- **Les scènes sortent de la sphère.** Touchez-la : vos scènes se posent sur un arc de lumière au-dessus d’elle, sans boîte ni nuage sombre. La maison recule et les autres boutons s’effacent. Au-delà de cinq scènes, l’arc glisse sous le doigt.
- **Un geste, une action.** Toucher ouvre les scènes ; rester appuyé lance tout de suite la parole. La réponse de Nexus s’écrit au-dessus de la sphère. « Parler » et « Régler » restent à portée, en petit, de chaque côté.
- **Voir avant de lancer.** Gardez le doigt sur une scène, ou posez la souris dessus : la maison montre ce qu’elle deviendrait, sans rien commander. Relâchez pour lancer, glissez ailleurs pour renoncer.
- **La bonne scène au milieu.** Selon l’heure, le film en cours ou la maison vide, la scène qui convient vient au centre. Si tout le monde est parti en laissant des lumières, « Tout éteindre » y est proposé.
- **Nexus répond.** La sphère prend la couleur de la scène, une onde part vers la maison, puis Nexus dit ce qui a changé : « Bonne nuit — 2 lumières éteintes », avec « Annuler » pour revenir à l’état d’avant.
- **Tourner pour la lumière.** Un doigt qui sort de la sphère par le haut et tourne autour règle ensemble toutes les lumières allumées, ou celles de la pièce ouverte, chacune gardant sa proportion. L’ordre part quand le doigt se lève. La molette et les flèches haut et bas font de même.
- **Limites.** Home Assistant ne dit pas ce que contiennent ses propres scènes : pour elles, l’aperçu éclaire seulement les pièces concernées ; il est complet pour les scènes créées dans Nexus. « Annuler » ne touche ni aux serrures ni à l’alarme. Sur téléphone, un glissement de côté depuis la sphère fait toujours tourner l’anneau des boutons.
- **Validation.** Gestes, aperçu, lancement, annulation et réglage des lumières essayés en tailles ordinateur et téléphone ; comparaison avec les maquettes de 390 à 3440 px de large.

## 0.88.2 — La maison se dessine à chaque ouverture

- **À chaque ouverture.** La maison en hologramme se trace en lumière chaque fois que Nexus s’ouvre ou se recharge, et non plus une seule fois par jour. Toucher l’écran accélère toujours le dessin.
- **Au retour aussi.** Revenir sur Nexus après au moins 30 secondes ailleurs compte comme une ouverture. Un coup d’œil à une notification ou le passage d’une page de Nexus à l’autre ne relance rien.
- **Écran de veille.** Une tablette murale qui sort de veille ne redessine la maison qu’une fois par jour, pour répondre tout de suite le reste du temps.
- **Limites.** Rien ne se dessine si le réglage « La maison se dessine à l’ouverture » est coupé dans Plus → Personnaliser, si les effets sont désactivés ou si l’appareil demande de réduire les animations.
- **Validation.** Ouverture, rechargement, court passage ailleurs et retour après une minute essayés en tailles ordinateur et téléphone.

## 0.88.1 — Le plan se lit mieux sur la photo

- **Un flou à la taille de l’écran.** Derrière la maison en hologramme, le flou de la photo restait à 22 px : trop faible sur un grand écran. Il grandit maintenant avec la largeur de l’écran, comme dans la démo.
- **Un verre à la taille de la maison.** Il s’arrêtait avant les murs extérieurs, posés sur une photo nette. Il couvre maintenant toute la maison et fond toujours dans la photo, sans bord.
- **Toujours lisible.** Le réglage « Flou du verre » s’applique aux autres panneaux ; derrière la maison, un flou minimum reste toujours.
- **Limites.** Sur un écran très étroit ou très large, la photo est moins visible au centre qu’avant.
- **Validation.** Comparaison en images avant et après à 3440, 1440 et 390 px de large, et contrôle que chaque nom de pièce est posé sur le verre.

## 0.88.0 — Portes, fenêtres et appareils se déplacent au doigt

- **Tout se fait depuis le Studio.** Les onglets « Ouvertures » et « Médias et buanderie » d’une pièce permettent de déplacer leurs éléments sur le plan, comme les meubles. Le tableau de bord montre le résultat, sans jamais rien laisser déplacer.
- **Portes et fenêtres le long des murs.** Elles glissent d’un mur à l’autre avec leurs volets et rideaux, se centrent près du milieu et s’arrêtent à côté des autres ouvertures. Un mur trop court les refuse.
- **Télés et enceintes.** Elles restent dans la pièce et se collent au mur proche ; un téléviseur tourne le dos à ce mur.
- **Machines de la buanderie.** Elles se déplacent et se tournent avec leur anneau ; un sèche-linge posé sur un lave-linge le suit.
- **Annuler plus précis.** « Annuler » remet seulement l’élément déplacé ou retiré, sans effacer un nom ou un réglage changé entre-temps.
- **Limites.** Le passage dans le mur suit la porte ou la fenêtre au moment où elle est lâchée. Une ouverture reste dans sa pièce : pour la changer de pièce, il faut la recréer. Rien n’est gardé tant que le Studio n’est pas enregistré.
- **Validation.** Déplacement d’une fenêtre, d’un téléviseur et d’un lave-linge à la souris dans le Studio, rotation, retrait, annulation, et contrôle que le tableau de bord ne propose rien à déplacer.

## 0.87.0 — Les meubles se déplacent au doigt

- **Glisser un meuble sur le plan.** Dans le Studio, onglet « Mobilier » d’une pièce, un meuble se prend au doigt ou à la souris et suit le geste. La maison ne tourne pas pendant ce temps ; à côté des meubles, elle se manipule comme avant.
- **Il reste dans la pièce.** Le meuble s’arrête aux murs, glisse le long et s’y colle quand il en est proche, même dans une pièce de biais ou en L.
- **Tourner avec l’anneau.** Le meuble choisi porte un anneau : son point se tire pour le tourner par pas de 15°, comptés depuis les murs. « Tourner » fait un quart de tour.
- **Une petite barre sur le plan.** Elle nomme le meuble choisi et permet de le tourner, de le retirer ou d’annuler, jusqu’à trente changements en arrière.
- **Corrigé.** Pendant l’ameublement automatique, les noms de pièces cachés bloquaient encore le toucher sur le plan.
- **Limites.** Deux meubles peuvent se chevaucher, comme une chaise sous une table, et rien n’empêche de poser un meuble devant une porte. Pendant l’ameublement automatique, un meuble se déplace après avoir été accepté. Rien n’est gardé tant que le Studio n’est pas enregistré.
- **Validation.** Gestes essayés à la souris et au toucher simulé d’un téléphone : déplacer, buter contre un mur, tourner, retirer, annuler, et tourner la maison à côté.

## 0.86.0 — La maison se meuble toute seule

- **Des meubles proposés pièce par pièce.** Dans le Studio, onglet « Plan 3D », « Proposer des meubles » parcourt les pièces encore vides et montre chacune déjà meublée dans le plan. Vous acceptez, refusez ou demandez une autre disposition, jusqu’à quatre par pièce.
- **Selon la pièce.** Canapé tourné vers le téléviseur, table et chaises, cuisine avec réfrigérateur, évier et plaque, lit et armoire, bureau, baignoire ou douche : le choix suit le nom de la pièce et sa surface. Une cuisine ouverte sur le salon reçoit les meubles des deux.
- **Sans gêner.** Les portes restent dégagées, y compris celles dessinées dans la pièce voisine ; les meubles hauts évitent les fenêtres ; un passage reste libre d’une porte à l’autre ; téléviseur, enceintes et machines déjà placés sont contournés.
- **À votre main.** Un meuble dont vous ne voulez pas se décoche avant d’accepter. Si le nom ne dit rien (« Léo »), MP Nexus demande à quoi sert la pièce. « Accepter celle-ci et les suivantes » meuble tout le reste d’un coup, et « Mobilier » propose aussi des meubles pour une seule pièce.
- **Limites.** Une pièce qui a déjà des meubles n’est jamais modifiée ; couloirs, escaliers, jardins et saunas restent vides. Sans porte placée sur le niveau, le passage ne peut pas être vérifié, et le Studio le signale. Rien n’est gardé tant que le Studio n’est pas enregistré.
- **Validation.** Calcul vérifié sur 13 usages, 5 tailles et des pièces de biais : rien ne dépasse, ne se chevauche ni ne bloque une porte. Parcours complet essayé sur ordinateur et téléphone. Un test des rideaux, trop court pour un serveur lent, reçoit plus de temps.

## 0.85.0 — Des meubles en verre

- **Du verre fin.** Les meubles placés dans le plan ont maintenant des coins arrondis, des arêtes lumineuses et des reflets qui glissent quand la maison tourne. Une ombre douce les pose au sol.
- **Éclairés par leur pièce.** Dans l’hologramme, ils prennent la couleur et l’intensité des lampes proches. Quand une lampe s’allume, sa lumière les atteint en passant ; éteinte, ils redeviennent bleutés.
- **Mieux dessinés.** Le canapé et le fauteuil ont leurs coussins, le lit a son matelas, sa couette et ses oreillers.
- **Partout où le plan s’affiche.** Le Plan 3D habituel montre les mêmes meubles, sans la lumière des lampes.
- **Où les placer.** Studio → la pièce → Mobilier, comme avant. Les meubles déjà placés changent d’eux-mêmes, sans rien refaire.
- **Limites.** Un plan sans meubles reste sans meubles. La vue de toute la maison sur plusieurs niveaux ne les montre pas : ils apparaissent en ouvrant un niveau.
- **Validation.** Essayé sur la maison de démonstration meublée en 1600 × 900, 1440 × 900, 820 × 1180 et 390 × 844, de jour et de nuit. Pas encore essayé sur un vrai téléphone ni sur la tablette murale.

## 0.84.0 — La maison se dessine en lumière

- **En traits de lumière.** À la première ouverture du jour, la maison en hologramme se dessine : le trait part du coin le plus proche, court le long des murs, monte aux angles, puis la maison se remplit pendant qu’elle vient se placer.
- **Les lampes, une à une.** Les pièces allumées s’éclairent ensuite l’une après l’autre, et les noms des pièces apparaissent.
- **Une fois par jour et par écran.** La journée commence à 4 h du matin. Cela vaut aussi quand l’application revient au premier plan, ou quand la tablette sort d’un écran de veille Photos, Plan 3D ou Horloge.
- **Jamais dans le passage.** Le dessin dure environ trois secondes, un peu plus avec plusieurs niveaux. Les commandes restent utilisables, et toucher la maison le termine aussitôt.
- **Réglage.** Personnaliser → « La maison se dessine à l’ouverture ». L’éteindre puis le rallumer permet de la revoir au prochain retour à l’accueil.
- **Correction.** La lumière du soleil au sol des autres pièces s’efface maintenant avec elles quand une pièce est ouverte.
- **Limites.** Il faut l’apparence Hologramme. Sans effets animés ou en mouvement réduit, la maison est là tout de suite. Au réveil de l’écran « Maison vivante », elle ne se redessine pas.
- **Validation.** Essayé sur la maison de démonstration en 1600 × 900, 1280 × 800 avec trois niveaux, 820 × 1180 et 390 × 844. Pas encore essayé sur un vrai téléphone ni sur la tablette murale.

## 0.83.0 — La maison vivante en écran de veille

- **Maison vivante.** Un nouvel écran de veille pour l’apparence Hologramme : la maison prend tout l’écran et tourne lentement, avec ses lampes allumées, la lumière de l’heure et la météo du moment.
- **Sans coupure.** Depuis l’accueil, la même maison continue : les commandes s’effacent, elle recule un peu et se met à tourner. Au toucher, elle revient à sa place, et dans la pièce qui était ouverte.
- **Toujours entière.** Quel que soit le côté montré, la maison tient dans l’écran, en paysage comme en portrait.
- **L’heure à côté.** L’heure, la date et les informations choisies sont écrites sans cadre, et se décalent de quelques points chaque minute pour ménager l’écran.
- **Où la choisir.** Plus → Écran de veille → « Maison vivante ». Le délai, la vitesse de rotation et l’assombrissement de nuit sont les réglages habituels. Les autres écrans de veille ne changent pas.
- **Limites.** Sans l’apparence Hologramme, c’est le Plan 3D habituel qui s’affiche. La maison montre un niveau à la fois. Sans effets animés ou en mouvement réduit, elle reste immobile.
- **Validation.** Essayé sur la maison de démonstration en 1600 × 900, 1280 × 800, 820 × 1180 et 390 × 844. Pas encore essayé des heures durant sur une vraie tablette murale.

## 0.82.0 — La météo sur la maison

- **La pluie ruisselle.** Quand il pleut dehors, de fines gouttes coulent sur les murs extérieurs de l’hologramme, chacune à son allure, et de petits ronds s’ouvrent au sol. Une averse en montre plus qu’une petite pluie.
- **La neige se pose.** Elle s’amasse peu à peu sur le haut des murs et à leur pied, avec quelques flocons autour, puis fond quand la météo change. Rien ne tombe dans les pièces.
- **Les rideaux au vent.** À partir d’environ 16 km/h, les rideaux du plan bougent doucement ; ils se gonflent si le capteur de leur fenêtre la dit ouverte. Les volets et les stores ne bougent pas.
- **Dans l’Historique aussi.** La météo de l’heure regardée est celle que montre la maison.
- **Le même réglage.** « Lumière et météo sur la photo » coupe aussi la météo sur la maison. Sans effets animés ou en mouvement réduit, la neige est posée et rien ne bouge.
- **Limites.** Il faut une entité météo dans Home Assistant et l’apparence Hologramme avec les murs, un niveau à la fois. La neige suit la météo annoncée, pas l’épaisseur réelle dehors. Les rideaux doivent être placés dans le plan.
- **Validation.** Essayé sur la maison de démonstration en 1600 × 900 et 390 × 844, de jour et de nuit, par pluie, neige et vent. Pas encore essayé sur un vrai téléphone ni sur la tablette murale.

## 0.81.0 — De pièce en pièce, et une sphère vivante

- **Passer d’une pièce à l’autre.** Depuis une pièce, un glissement vif du doigt sur la maison fait voler la caméra jusqu’à la pièce voisine, dont les réglages arrivent du même côté. Un glissement lent tourne toujours la maison.
- **Les voisines nommées.** De chaque côté, le nom de la pièce précédente et de la suivante se touche aussi, sur téléphone, tablette et ordinateur. Sur téléphone, glisser le titre de côté fait de même.
- **L’ordre d’une visite.** On tourne autour de chaque niveau, puis on passe au suivant ; les pièces sans équipement sont sautées, et la visite revient à son départ.
- **La sphère suit la musique.** Quand un lecteur joue, elle prend la couleur de la pochette et bat doucement, un anneau partant à chaque battement.
- **Ses autres humeurs.** Elle rougit pour une alarme, ondule quand Nexus écoute ou parle, et tournoie quand il réfléchit.
- **Limites.** Le battement est régulier : Home Assistant ne donne pas le rythme du morceau. Une pochette que la page ne peut pas lire laisse la sphère violette. Rien ne bat en mouvement réduit.
- **Validation.** Essayé sur la maison de démonstration en 1600 × 900, 820 × 1180, 390 × 844 et 844 × 390, au toucher simulé. Pas encore essayé sur un vrai téléphone.

## 0.80.0 — L’anneau tourne sous le doigt

- **Médias sur la courbe.** Sur téléphone, Médias et les autres vues du plan quittent le Menu et rejoignent Lumières, Climat et Ouvrants autour de la sphère.
- **Glisser le long de l’anneau.** Quand tout ne tient pas, les boutons suivent la courbe sous le doigt, passent derrière la sphère et reviennent par l’autre bord. La graduation tourne avec eux, un geste rapide garde son élan, puis les boutons se posent à leur place.
- **Sans erreur de geste.** Glisser depuis un bouton ou depuis la sphère ne choisit rien ; une simple touche fonctionne comme avant. La vue choisie revient toujours en vue.
- **À l’arrivée,** l’anneau tourne d’un cran pour montrer qu’il se fait glisser ; rien ne s’anime en mouvement réduit. Au clavier, les flèches passent d’un bouton à l’autre.
- **Tablette en portrait et téléphone couché.** Toutes les vues tiennent sur l’anneau, sans glisser tant que la place suffit. L’ordinateur ne change pas.
- **Limites.** Sur téléphone, Historique n’est plus visible d’emblée : il attend à un cran de l’anneau.
- **Validation.** Essayé au toucher simulé sur la maison de démonstration, en 390 × 844, 320 × 568, 820 × 1180 et 844 × 390. Pas encore essayé sur un vrai téléphone.

## 0.79.0 — Sur téléphone, la pièce d’abord

- **L’essentiel.** En entrant dans une pièce sur téléphone, le menu ne montre plus que son nom, sa lumière et une ligne sur le reste : température, volets, musique. La pièce occupe la place gagnée.
- **Glisser pour le reste.** Glisser le menu vers le haut ouvre tous les réglages, y compris « Lampe par lampe » ; glisser son en-tête vers le bas les range. Toucher la poignée ou une information de la ligne fait de même.
- **Pas de geste perdu.** Glisser vers le haut en partant de la lumière ne l’allume ni ne l’éteint, et la touche qui suit un glissement est bien prise.
- **Petits téléphones.** En portrait, un écran de moins de 620 points de haut reçoit le même menu en bas, au lieu d’une colonne sur la pièce.
- **Limites.** Une pièce à un seul type de réglage montre tout, sans poignée. Tablette, ordinateur et téléphone couché ne changent pas.
- **Validation.** Essayé au toucher simulé sur la maison de démonstration, en 390 × 844, 360 × 640 et 320 × 568. Pas encore essayé sur un vrai téléphone.

## 0.78.0 — Nexus Music, les pochettes d’abord

- **Grandes pochettes.** Nexus Music s’ouvre sur les albums en grand, puis les playlists, les artistes et les radios, une ligne chacun. Toucher une pochette lance la lecture ; « Voir tout » ouvre l’étagère entière.
- **Écoutés en dernier.** Chaque ligne commence par ce qui a été écouté le plus récemment, si Music Assistant sait le dire ; sinon, l’ordre alphabétique.
- **Le reste ensuite.** Morceaux, podcasts, sources, puis les services connectés tout en bas. Un service à activer ou à reconnecter reste signalé en premier quand la musique n’est pas prête.
- **Téléphone.** Le lecteur tient en haut de l’écran, pochette à gauche, et les albums se voient sans faire défiler.
- **Limites.** Les pochettes demandent Music Assistant. La page Multimédia ne change pas. Redémarrer Home Assistant après la mise à jour, sans quoi l’ordre d’écoute n’est pas disponible.
- **Validation.** Regardé sur la maison de démonstration, sur ordinateur et téléphone. Pas encore vu avec une vraie bibliothèque Music Assistant.

## 0.77.0 — Des pièces vivantes

- **Lumière nuancée.** Chaque lampe de l’hologramme a un cœur clair, une flaque de lumière, puis un reste qui s’éteint vers les murs, au lieu d’un aplat. Les murs de verre reçoivent aussi la lumière, plus forte près des ampoules.
- **Vraies couleurs.** Une lampe réglée sur une couleur, un blanc chaud ou un blanc froid éclaire de cette couleur, et les murs prennent le mélange. Changer de couleur glisse de l’une à l’autre.
- **Télévision.** Son écran montre l’image de ce qui passe et en éclaire le sol. Sans image, ou si elle est illisible depuis la page, elle montre un dégradé.
- **Enceinte.** Des ondes la quittent quand elle joue, à la couleur de la pochette. L’écran et les ondes ne bougent que dans la pièce regardée, une vingtaine de fois par seconde ; rien en mouvement réduit.
- **Lisibilité.** Dans une pièce, la photo s’assombrit doucement derrière les réglages de droite. Les noms, volets et objets des autres pièces disparaissent.
- **Limites.** La télévision et l’enceinte doivent être placées dans le plan. Une lampe qui ne donne ni couleur ni température garde la couleur du plan.
- **Validation.** Regardé sur la maison de démonstration, de nuit et de jour, sur ordinateur et téléphone. Pas encore vu sur une maison réelle ; fluidité non mesurée sur une tablette.

## 0.76.0 — La lumière se répand, les volets et la musique se commandent dans la pièce

- **Allumage.** Dans l’hologramme, une lampe qu’on allume brille à son ampoule, puis sa lumière court jusqu’aux murs, avec un front lumineux ; les murs prennent sa teinte quand elle les atteint. Elle s’éteint en douceur. Chaque lampe a son propre départ, d’où que vienne la commande. Rien ne bouge à l’ouverture de la page, ni en mouvement réduit.
- **Volets.** La carte de la pièce montre une fenêtre dont les lames suivent la position, le curseur, et trois commandes : « Ouvrir », « Arrêter », « Fermer ». Elles agissent sur tous les volets de la pièce, jamais sur un garage ou un portail. « Volet par volet » reste là.
- **Médias.** Pochette, titre et artiste, précédent, lecture ou pause, suivant, volume. Toucher le volume coupe ou rétablit le son. Avec plusieurs lecteurs, on choisit celui qu’on commande ; un lecteur éteint reste visible et s’allume d’ici s’il le permet.
- **Nexus Music.** Un écran entier pour la musique, ouvert depuis une pièce ou le menu, sans quitter la maison : ce qui joue sur ce lecteur, la suite, la recherche, les étagères, les services connectés, et les pièces qui jouent ensemble. Il reprend tout ce que savait faire la page Multimédia, qui reste en place.
- **Limites.** L’effet demande au moins une lampe reliée à la pièce dans le plan. La recherche et les étagères demandent Music Assistant ; sans lui, Nexus Music propose de l’activer ou montre la bibliothèque du lecteur.
- **Validation.** Vérifié sur la maison de démonstration, sur ordinateur et téléphone. Pas encore vu sur une maison réelle.

## 0.75.0 — Entrer dans une pièce, comme dans la démonstration

- **Mouvement.** En touchant une pièce de l’hologramme, la maison pivote en s’approchant, avec un départ et une arrivée en douceur, et les autres pièces s’estompent au lieu de disparaître. En sortant, elle revient du côté d’où elle était regardée. Le cadrage glisse sans saut, aussi quand l’écran change en route.
- **Menu de la pièce.** Il se tient près de la pièce : son nom, puis un seul réglage par sujet. « Température » annonce celle de la pièce au-dessus de celle demandée.
- **Volets ensemble.** Un seul curseur règle tous les volets de la pièce ; « Volet par volet » les ouvre un à un, comme « Lampe par lampe ». Les portes de garage et portails n’en font jamais partie.
- **Qui est là.** Sous le nom de la pièce : la personne dont le téléphone y est repéré, ou ce que dit un détecteur de présence de la pièce. Sans l’un ni l’autre, la température ou l’humidité, jamais « Personne ici » au hasard.
- **Sortir et tout voir.** « Toute la maison » et « Tous les équipements » ont rejoint les boutons de droite. Échap sort aussi de la pièce.
- **Mouvement réduit.** Sans animation quand l’appareil ou Personnaliser le demande.
- **Validation.** Filmé image par image à côté de la démonstration, à l’aller et au retour, sur ordinateur et téléphone, plus tablette et téléphone couché. Pas encore vu sur une maison réelle.

## 0.74.0 — Le soleil se prend à la main, et chaque lampe brille

- **Soleil à déplacer.** Sur l’accueil de l’hologramme, le soleil a retrouvé son halo et se prend à la main : la photo, le ciel et la lumière qui entre par les fenêtres suivent l’heure choisie. L’heure affichée change aussi, rien n’est commandé dans la maison. Il revient à sa place huit secondes après avoir été lâché, ou avec « Revenir à maintenant ». Les flèches du clavier le déplacent d’un quart d’heure.
- **Lampe par lampe dans la maison.** Chaque lampe d’une pièce est un point de lumière sous le plafond, à sa propre intensité, qui éclaire le sol autour d’elle ; éteinte, elle reste une étincelle. Le trait du réglage de la lumière part d’une lampe.
- **Boussole.** Les quatre directions entourent la maison dès que « Nord du plan » est réglé dans Personnaliser.
- **Maison mieux détachée.** Le verre derrière la maison est plus profond et les sols moins pâles.
- **Températures lisibles.** En vue Climat, la température de chaque pièce est plus grande et en blanc.
- **Personnes et appareils repérés.** Leur bulle devient un visage et un nom, sans cadre.
- **Limites.** Le plan ne connaît pas l’emplacement des lampes : elles sont réparties dans la pièce, huit au plus. La lumière du soleil n’entre que par les fenêtres dessinées dans le plan, une fois le nord réglé. Avec plusieurs niveaux affichés ensemble, ni soleil ni boussole.
- **Validation.** Comparé côte à côte avec la démonstration, sur ordinateur et téléphone, de jour et au couchant. Pas encore vu sur une maison réelle.

## 0.73.1 — Une photo de fond profonde, sans voile laiteux

- **Brouillard au loin.** Par temps de brouillard, un voile gris couvrait toute la photo, premier plan compris. La brume se pose maintenant à l’horizon, sur la mer et les reliefs ; la maison, les rochers et les plantes gardent leurs noirs et leurs couleurs.
- **Pluie, neige et nuages.** La brume de ces temps épargne aussi ce qui est proche, et les nuages retirent moins de couleur au paysage.
- **Contraste et couleurs de jour.** Une photo prise au crépuscule et montrée en plein jour retrouve de vrais noirs, du relief et des couleurs plus franches. La nuit ne change pas, et une photo montrée à sa propre heure reste presque telle quelle.
- **Feuillages.** Les fins cernes clairs visibles de jour autour des reflets dans les feuilles ont disparu.
- **Coin de l’heure.** L’ombre qui garde l’heure lisible se fond dans le ciel au lieu d’y faire une tache.
- **Validation.** Comparé avant et après à plusieurs heures, par temps clair, couvert, pluie, neige et brouillard, et sur plusieurs photos de la bibliothèque. Pas encore vu sur une maison réelle.

## 0.73.0 — Entrer dans une pièce de l’hologramme, et des commandes sans cadre

- **Entrer dans une pièce.** Sur l’accueil de l’hologramme, toucher une pièce y fait entrer la vue : la pièce occupe l’écran, le reste de la maison n’est plus qu’une trace. L’ancien panneau de tuiles ne s’ouvre plus tout seul.
- **Réglages reliés à la pièce.** Lumière, volets, température et volume se règlent sur des barres : on glisse pour régler, on touche pour allumer, ouvrir ou mettre en pause. Sur ordinateur, un trait fin relie la lumière, le premier volet et le chauffage à leur place dans la pièce. Sur téléphone et tablette, les réglages sont sous la pièce.
- **Lampe par lampe.** Chaque lampe a sa barre ; celle de la pièce les règle ensemble et garde leurs écarts.
- **Commandes envoyées au relâchement.** Rien n’est envoyé pendant le glissement. Portes de garage, portails et portes motorisées ne sont pas sur ces barres, pour éviter une ouverture par erreur.
- **Le reste de la pièce.** « Tous les équipements » ouvre la liste complète. « Toute la maison », « Recentrer » ou Échap ramènent à la maison.
- **Boutons redessinés.** Lumières, Climat, Ouvrants, Médias et Historique sont des signes lumineux posés sur un arc gradué autour de la sphère Nexus, sans cadre ni fond. Les boutons de droite sont des icônes dont le nom apparaît au survol. Scènes et niveaux suivent le même dessin.
- **Limites.** Le plan ne connaît pas l’emplacement des lampes ni du thermostat : leurs traits mènent au centre et au sol de la pièce. Le trait des volets n’apparaît que si un volet est placé dans le plan.
- **Validation.** Essais automatiques et maison de démonstration sur ordinateur, tablette et téléphone. Pas encore validé sur une maison réelle.

## 0.72.0 — Construire le plan 3D avec Claude, et mobilier

- **Un plan donné à Claude devient votre plan 3D.** Le nouvel outil lit un plan DWG, DXF, PDF, JPEG, PNG ou WebP, en tire les pièces, les portes, les fenêtres et les meubles, puis les enregistre dans Home Assistant. Installation et mode d’emploi : [Construire le plan 3D avec Claude](docs/PLAN_3D_MCP.md).
- **Rien n’est inventé en silence.** Une échelle, un nom de pièce ou un type d’ouverture qui ne se lit pas avec certitude est signalé et reste à confirmer. Les surfaces écrites sur le plan servent à vérifier l’échelle.
- **Rien n’est écrasé en silence.** Avant d’enregistrer, l’outil montre un aperçu à plat et en volume, ce qui change et ce qui sera perdu. Il attend votre accord, sauvegarde le projet, relit le résultat et sait remettre le plan d’avant. Si le projet a changé entre-temps, il refuse.
- **Plusieurs maisons.** Chaque installation se règle par son adresse et son jeton, gardés sur votre ordinateur. Le jeton n’est jamais montré à Claude ni écrit dans un message.
- **Fichiers DWG.** Ils sont convertis sur votre ordinateur par AutoCAD, AutoCAD LT, ODA File Converter ou LibreDWG, si l’un d’eux est installé. Sinon, enregistrez le dessin en DXF.
- **Mobilier.** Le plan 3D montre maintenant 22 types de meubles et d’équipements stylisés : lits, canapés, tables, cuisine, sanitaires, escaliers… Ils s’ajoutent aussi à la main dans le Studio, onglet « Mobilier » de chaque pièce. Ils ne sont reliés à aucun appareil.
- **Limites.** Les murs courbes sont lus en segments droits. Sur une photo ou un scan, une mesure réelle et une relecture attentive sont nécessaires. L’extension toute prête existe pour Windows ; ailleurs, passez par Claude Code.
- **Validation.** Essais automatiques sur une maison d’exemple dans les cinq formats, et trajet complet jusqu’à une maison de démonstration simulée avec le vrai contrôle des données de MP Nexus. Pas encore validé sur un vrai plan ni sur une maison réelle.

## 0.71.0 — L’accueil de l’hologramme prend tout l’écran

- **Nouvel accueil.** Avec « Maison en hologramme », la maison occupe toute la page, posée sur la photo. La barre de menus, le panneau « En ce moment », les tuiles et les barres de défilement disparaissent de cet accueil. Les autres pages et l’affichage habituel ne changent pas.
- **Autour de la maison.** L’heure et une phrase qui résume la maison en haut à gauche, quelques boutons à droite, et la sphère Nexus en bas entre Lumières, Climat, Ouvrants et Historique. Toucher la sphère ouvre les scènes et la voix. Le bouton Menu mène aux autres pages, à « En ce moment » et aux raccourcis.
- **Cadrage.** La maison est aussi grande que l’écran le permet, sur ordinateur, tablette et téléphone, et se recadre quand un panneau ou la frise s’ouvre. Sur cet accueil, une vue enregistrée auparavant n’est pas reprise.
- **La photo suit le soleil.** Elle est rééclairée selon l’heure et la météo, à partir de la position indiquée dans Home Assistant. Tout est calculé dans le navigateur, la photo n’est pas envoyée. Sans WebGL 2, elle reste telle quelle. Le réglage « Lumière et météo sur la photo » la coupe.
- **Soleil et lune.** Le soleil suit sa course du jour autour de la maison. Un nouveau réglage, « Nord du plan », le fait entrer par les bonnes fenêtres, selon les volets et les nuages. Sans ce réglage, aucun rayon n’est dessiné.
- **Historique sur l’accueil.** La frise des 24 heures s’ouvre sous la maison ; la photo, le soleil et la météo suivent l’heure choisie.
- **Limites.** Les fenêtres, les portes et le mobilier n’apparaissent que s’ils sont placés dans le plan. La présence indique qui est à la maison, pas dans quelle pièce. La lune est un repère de nuit, pas sa position réelle. Avec tous les niveaux affichés, le soleil n’est pas dessiné.
- **Validation.** Essais automatiques et maison de démonstration sur ordinateur, tablette et téléphone. Pas encore validé sur une maison réelle.

## 0.70.0 — Météo sur la photo, frise des 24 heures et scènes dans l’hologramme

- **Météo sur la photo.** Avec la maison en hologramme, la photo suit la météo de Home Assistant : elle se voile quand le ciel se couvre, puis la pluie, la neige ou les rafales passent derrière la maison et les panneaux. Le vent mesuré incline la pluie. Le réglage « Météo sur la photo » se trouve sous « Maison en hologramme », dans Plus → Personnaliser.
- **Animations.** Rien ne tombe si « Effets animés » est coupé ou si l’appareil demande moins d’animations ; seul le voile reste. Par temps calme, ou quand la page est cachée, rien n’est redessiné.
- **Historique du plan.** « Revoir les dernières 24 h » montre maintenant la journée sur une frise : jour et nuit, présence, lumières, température moyenne et ouvertures. Des repères signalent les retours, les départs, les scènes, le lever et le coucher du soleil. On la parcourt du doigt ou au clavier, ou on fait défiler la journée en trente secondes. Les calques du plan restent disponibles. La frise sert aussi à l’affichage habituel.
- **Photo d’autrefois.** Pendant l’historique, la photo s’assombrit avec la nuit de l’heure choisie et prend votre fond de nuit s’il existe. Avec l’hologramme, elle retrouve aussi la météo enregistrée.
- **Données enregistrées seulement.** Une ligne sans historique n’apparaît pas. Les appareils localisés en direct ne sont plus affichés dans le passé.
- **Scènes.** Quand une scène s’exécute, un anneau traverse l’hologramme et les pièces concernées s’illuminent à son passage. L’effet part quand Home Assistant enregistre la scène, qu’elle vienne de cet écran, de la voix, d’un bouton ou d’une routine ; il ne confirme pas l’état de chaque appareil. En plein écran, les scènes sont aussi sous la maison.
- **Limites.** La photo n’est pas rééclairée selon l’heure : elle est voilée. La présence indique qui est à la maison, pas dans quelle pièce.
- **Validation.** Essais automatiques et maison de démonstration sur ordinateur et téléphone. Pas encore validé sur une maison réelle.

## 0.69.0 — Halos de température et réglage lampe par lampe

- **Climat, dans la maison en hologramme.** Le halo de chaque pièce passe en douceur du bleu au vert, à l’ambre puis au rouge, au lieu de changer d’un coup à 18, 21 et 24 °C. Quand une pièce chauffe ou se rafraîchit, une lueur part lentement de ses murs ; la légende la nomme. Elle n’apparaît que si le thermostat indique ce qu’il fait (`hvac_action`).
- **Animations.** La lueur reste immobile si « Effets animés » est coupé ou si l’appareil demande moins d’animations. Quand rien ne chauffe, le plan ne se redessine pas.
- **Lumières, lampe par lampe.** L’icône d’ampoule d’une pièce, sur le plan, ouvre maintenant ses lampes avec un interrupteur et un curseur de luminosité chacune. « Toute la pièce » les règle ensemble et garde leurs écarts. Une lampe qui ne varie pas n’a que son interrupteur. Ce panneau change aussi dans l’affichage habituel.
- **Halo des lumières.** Dans l’hologramme, chaque lampe compte dans la lumière de sa pièce : en baisser une se voit. Le plan ne connaît pas l’emplacement des lampes, le halo reste donc au centre de la pièce.
- **Affichage habituel.** Ses couleurs et ses halos ne changent pas.
- **Validation.** Essais automatiques sur ordinateur, tablette et téléphone, et maison de démonstration. Pas encore validé sur une maison réelle.

## 0.68.0 — La maison en hologramme, en option

- **Nouveau style du plan.** Dans Plus → Personnaliser, « Maison en hologramme » fait flotter la maison sur la photo : le grand panneau de l’accueil disparaît et un verre dépoli sans bord, aux proportions du plan, se fond dans l’image. La maison repose sur un fin disque gradué, et les murs d’une pièce éclairée prennent un peu de sa lumière.
- **Votre maison.** Il s’agit du même plan : vos pièces, vos étages, vos appareils, les calques, la vue de dessus et le plein écran fonctionnent comme avant.
- **Au choix.** L’option est désactivée par défaut et l’affichage habituel ne change pas. Elle se règle pour un écran ou pour toute la maison, comme les autres choix de Personnaliser. La teinte, l’opacité et le flou du verre suivent vos réglages.
- **Limites.** Interface v2 seulement. Le disque n’indique pas le nord : le plan ne connaît pas l’orientation de la maison.
- **Validation.** Essais automatiques du téléphone à l’écran ultra-large (3440 pixels) et maison de démonstration. Pas encore validé sur une maison réelle.

## 0.67.2 — Incidents isolés des tests GitHub

- **Tests.** Sur GitHub, un test navigateur en échec est relancé une fois. S’il passe, il est signalé « flaky » (instable) sans bloquer le contrôle ; un vrai défaut échoue deux fois et reste bloquant. Sur un poste de développement, rien n’est relancé.
- **Diagnostic.** Le premier essai en échec garde une image et un journal de la page (actions et console, dont les fichiers non chargés), joints au contrôle sous `browser-results`. Le test du diaporama de l’écran de veille est resté bloqué une fois sur GitHub sans laisser d’indice : la cause n’est pas connue.
- **Luminosité par glissement.** Son essai ne dépend plus de la vitesse de la machine : sur un PC chargé, le geste simulé tardait tant à démarrer que la tuile y voyait, à juste titre, un appui long.
- **Application.** Aucun changement depuis la 0.67.0.

## 0.67.1 — Test des minuteurs fiabilisé

- **Tests.** L’essai des minuteurs lisait l’heure deux fois de suite : quand une milliseconde passait entre les deux lectures, il trouvait 61 secondes au lieu de 60 et arrêtait les contrôles de GitHub avant les tests navigateur. L’heure y est maintenant figée.
- **Application.** Aucun changement : les minuteurs fonctionnaient normalement et le Studio V3 est celui de la 0.67.0.

## 0.67.0 — Studio V3 : cinq domaines, une recherche et un aperçu qui suit

- **Organisation.** Le mode expert range ses réglages en cinq domaines : Maison, Occupants, Écrans, Apparence et Fonctionnalités. Une vue d’ensemble donne l’état de chacun, dont les équipements qui n’ont pas encore de pièce, et y mène d’un geste. Aucun réglage n’est supprimé, et le projet enregistré garde le même format.
- **Recherche.** « Rechercher un réglage » trouve un réglage par son nom, sans tenir compte des accents, ouvre sa section et le sélectionne.
- **Mode essentiel.** Les trois étapes ne changent pas. Les cinq domaines sont proposés en dessous pour aller plus loin.
- **Barre du haut.** « Enregistrer » et « Déployer » restent toujours visibles : ils pouvaient sortir de l’écran en mode expert. L’état (déployé, brouillon, modifications non enregistrées) passe sous le titre. Le choix v1/v2, l’export, l’import et « Masquer le dashboard » sont dans le menu ⋯.
- **Aperçu.** La section Présence montre le plan 3D avec les marqueurs, mis à jour à chaque réglage, pour la maison ou pour l’écran en cours de réglage. En v2, l’aperçu montre l’accueil v2 dans presque toutes les sections. Équipements et Plan 3D prennent toute la largeur.
- **Tablette et téléphone.** Les domaines restent à portée, en bas de l’écran sur téléphone. L’aperçu s’ouvre à la demande au-dessus des réglages. La mise en page tient compte de la place laissée par la barre latérale de Home Assistant.
- **Liens.** L’adresse retient la section ouverte : un rechargement y revient.
- **Tests.** Douze essais du Studio, de 320 à 1920 pixels de large. Les captures de référence ignorent le monogramme, dont la police n’est pas présente sur toutes les machines : c’était la cause des six derniers échecs sur GitHub.
- **Validation.** Essais automatiques et maison de démonstration. Pas encore validé sur une maison réelle. Le Studio reste en anglais pour l’allemand et l’italien.

## 0.66.1 — Barre du plan entière sur les petits écrans et tests navigateur réparés

- **Plan 3D.** Dans l’interface d’origine, sur une fenêtre étroite ou basse utilisée à la souris, la barre de commandes touchait le bas du plan et son dernier bouton était rogné. Ses boutons y sont un peu plus compacts et restent tous dans le plan, y compris « À proximité ». Rien ne change sur un écran tactile, sur grand écran ni dans l’interface v2.
- **Tests navigateur.** Les 22 essais en échec depuis plusieurs versions sont réparés. Ils suivent maintenant l’interface actuelle : valeurs des pièces derrière leur icône (0.13.11 à 0.13.13), import Gemini replié et réglages de pièce en onglets, état « Déployé » du Studio, mot d’éveil actif avant un réveil, portail lu en français. Les six captures de référence sont refaites après contrôle visuel.
- **Fiabilité.** L’essai du thermostat ne dépend plus de la vitesse de la machine : ses données sont confiées à la page, qui se redessine toutes les 15 secondes, et non plus directement au plan.
- **Validation.** Un nouvel essai vérifie que chaque commande du plan reste visible sur quatre tailles d’écran.

## 0.66.0 — Présence et localisation dans le Studio

- **Studio.** Nouvelle rubrique « Présence et localisation » en mode expert : activation, types d’appareils, noms, photos, distance, taille, opacité, animations, couleurs, appareils exclus. Les changements passent par l’enregistrement, l’annulation et le contrôle des conflits habituels, puis s’appliquent en direct sur les écrans ouverts.
- **Par écran.** Chaque profil peut couper la présence, masquer les identités, choisir son regroupement et sa taille. Un écran peut masquer davantage que la maison, jamais révéler ce qu’elle masque. Le bouton du plan reste une préférence du navigateur, et le choix fait en 0.65.0 est conservé.
- **Par personne.** Un seul marqueur par occupant, placé d’après son appareil prioritaire (montre, téléphone ou balise) parmi ceux mesurés récemment. Sa description cite l’appareil utilisé : un téléphone présent ne prouve pas que son propriétaire l’est. L’association d’un appareil à un occupant peut être changée dans le Studio.
- **Stabilité.** Attente réglable, de 0 à 60 secondes, avant de changer de pièce, en plus de celle d’« À proximité ». Une entité momentanément indisponible garde sa dernière pièce pendant une minute. Un marqueur sans mesure récente est atténué et signalé « signal ancien ».
- **Récepteurs.** Un récepteur peut être relié à une autre pièce du plan. Un nom de pièce présent sur deux étages n’est plus placé au hasard quand un seul étage est affiché.
- **Confidentialité.** Mode invité, masquage des identités et choix des comptes qui voient la présence. Ces réglages changent l’affichage, pas les droits d’accès aux entités dans Home Assistant. L’écran de veille ne montre toujours pas la présence.
- **Compatibilité.** Sans réglage enregistré, les marqueurs gardent l’aspect de la 0.65.0. Après la mise à jour HACS, redémarrez Home Assistant et rechargez une fois les écrans ouverts.
- **Validation.** Essais automatiques et maison de démonstration. Pas encore validé sur une maison réelle ni pendant plusieurs heures sur une tablette murale.

## 0.65.0 — Téléphones, montres et balises sur le plan 3D

- **Plan.** Avec l’intégration « À proximité » (0.3.0 ou plus récente), chaque appareil Bluetooth suivi apparaît dans sa pièce : une balise lumineuse sort du sol, avec la photo de la personne ou l’icône de l’appareil, et son nom. Quand l’appareil change de pièce, la balise y glisse. Un appareil absent quitte le plan.
- **Pièce.** L’appareil est montré dans la pièce du récepteur qui le capte le mieux, liée à la même zone Home Assistant, sinon portant le même nom. Ce n’est pas une position exacte : il faut un récepteur dans chaque pièce à distinguer.
- **Commandes.** Un bouton du plan masque ou affiche les appareils sur cet écran. Toucher une balise ouvre l’historique de sa zone. Les appareils masqués dans Personnaliser restent hors du plan, et l’écran de veille ne les montre pas.
- **Sans l’intégration.** Rien ne change et aucun bouton n’est ajouté.
- **Validation.** Essais automatiques et plan de démonstration, à un et à plusieurs niveaux. Pas encore validé sur une maison réelle.

## 0.64.1 — Reprise de la synchronisation du Studio après une coupure

- **Démarrage.** Un écran peut se connecter avant que Home Assistant ait enregistré la commande de synchronisation. MP Nexus réessaie alors progressivement, en conservant la vue affichée. Les tentatives sont limitées si la commande reste inconnue et s’arrêtent immédiatement en cas de refus d’accès.
- **Reconnexion.** Si l’abonnement reprend normalement, MP Nexus le conserve, même lorsque le projet n’a pas changé. Si aucun état ne revient dans les trois secondes après la reconnexion, MP Nexus remplace l’abonnement silencieux et récupère les réglages enregistrés pendant la coupure.
- **Écrans ouverts.** Les vues continuent à partager un abonnement par connexion. Les messages d’un ancien abonnement sont ignorés et la fermeture de la dernière vue annule les tentatives en attente. Aucun rechargement de page, changement de profil ou renvoi de commande aux équipements n’est nécessaire pour cette reprise.

## 0.64.0 — Réglages du Studio en direct sur tous les écrans

- **Enregistrement.** Les écrans connectés au tableau de bord MP Nexus suivent le projet enregistré. Les essais, annulations dans le Studio, conflits et échecs de sauvegarde restent sans effet sur la maison. Les réglages propres à chaque appareil gardent la priorité.
- **Identité et apparence.** Le nom, le monogramme, les couleurs, la typographie, le verre, les fonds et les options de présentation se mettent à jour sur les vues qui les utilisent. Les textes personnalisés, la densité, les icônes, les commandes des cartes et les libellés de navigation sont aussi pris en compte en v2. Les éléments propres à chaque interface conservent leur présentation.
- **Plan et équipements.** Les vues sont recalculées avec le plan, les pièces, les changements d’affectation, les noms et la visibilité des appareils. Les cartes de l’interface classique sont mises à jour sur place. Les chemins des nouvelles pièces sont réservés dans le tableau de bord.
- **Navigation et interface.** Le changement de v1 à v2 ou de v2 à v1 s’applique sans rechargement du navigateur. Si la page en cours n’existe plus, l’accueil prend le relais. Les préférences locales et les profils associés sont conservés.
- **Déploiement.** Déployer ou masquer le tableau de bord met à jour les écrans des occupants, même si le projet n’a pas changé. Les administrateurs conservent leur accès au brouillon.
- **Synchronisation.** Une seule souscription WebSocket par connexion transmet les profils, la révision de la configuration et l’état du déploiement. Les écrans récupèrent le projet avec l’API existante uniquement quand la configuration change. Les vues partagent la lecture et ignorent les réponses arrivées en retard. Une modification de profil seule ne télécharge pas le plan.
- **Installation.** Après la mise à jour HACS, redémarrez Home Assistant et rechargez une fois les écrans déjà ouverts pour charger cette version. Les enregistrements suivants s’appliquent en direct.

## 0.63.1 — Styles synchronisés en direct depuis MP Nexus Studio

- **Écrans associés.** Dans Studio → Style ou Mode expert → Interface, choisissez le style d’un profil puis cliquez sur Enregistrer. Les écrans associés passent immédiatement à Original, Maison, Immersion ou Activité. La pièce de démarrage et le mode TV suivent aussi le profil. Les brouillons restent dans le Studio.
- **Configuration existante.** Les associations de la version 0.63.0 sont conservées. Pour associer un nouvel appareil, sélectionnez une fois son profil dans Plus → Apparence → Cet écran. Un écran en réglage local reste indépendant. Si son profil est supprimé, l’accueil revient à Original.
- **Synchronisation.** Une seule souscription WebSocket par connexion partage les profils entre les vues v2. Le serveur envoie la dernière version à l’abonnement puis diffuse les changements effectivement enregistrés, sans transmettre le reste du projet. Les messages obsolètes et les enregistrements refusés ne remplacent pas le profil actif.
- **Mise à jour.** Après l’installation par HACS, redémarrez Home Assistant et rechargez une fois les écrans déjà ouverts pour charger cette version. Les changements de style suivants se font sans recharger la page.

## 0.63.0 — Quatre styles d’accueil et profils par écran dans le Studio

- **Original** reste le style par défaut de MP Nexus v2. Le plan, le verre, les scènes et les raccourcis sont conservés. Les accès à surveiller remontent en tête du panneau « En ce moment ». Une installation en v1 garde sa version tant que vous ne choisissez pas la v2.
- **Maison** élargit la vue du plan et regroupe les raccourcis dans un bandeau. Sur téléphone et tablette verticale, ils se trouvent sous le plan. Sans favoris enregistrés, MP Nexus peut suggérer jusqu’à quatre lumières et ouvrants disponibles.
- **Immersion** ouvre une pièce au démarrage, avec son étage et ses commandes. Vous pouvez choisir une pièce, en changer dans la liste ou revenir à la vue de la maison. Les commandes apparaissent sous le plan sur téléphone.
- **Activité** associe au plan un lecteur multimédia repliable, avec choix du lecteur, commandes compatibles et accès aux équipements de la pièce. L’absence de lecteur disponible est signalée.
- **Studio** propose les quatre styles à l’étape Style et en mode expert dans Interface. L’aperçu simplifié suit le profil en cours de réglage. Le choix local s’applique au navigateur courant. Pour piloter plusieurs appareils, ajoutez un profil par écran, choisissez son style et enregistrez le projet.
- **Association** sur l’appareil dans Plus → Apparence → Cet écran → Profil de cet écran. Sélectionnez une fois son profil puis rechargez la page de cet appareil après chaque modification dans le Studio. « Réglage local » permet de dissocier l’écran. Un profil supprimé ramène l’écran à Original. Les choix restent les mêmes après rotation. Les onglets d’un même profil de navigateur sur la même adresse partagent le réglage local.
- **Affichage** avec option TV et navigation par flèches sur l’accueil. Les commandes du plan s’adaptent aux faibles hauteurs. Les profils font partie du projet exporté et suivent les règles d’enregistrement, d’annulation et de contrôle des conflits du Studio.

## 0.62.2 — Bilans fiables, commandes suivies et reprise après coupure

- **Accès.** L’accueil, Plus, Sécurité et les alertes utilisées pour le bilan de la maison partagent le même calcul. Les contacts et les portails ouverts sont distingués des serrures à vérifier. Les équipements masqués sont exclus. Un accès sans état ou une installation sans accès surveillé ne donnent plus un bilan « Tout est fermé ».
- **États inconnus.** Les compteurs de lumières et d’ouvrants signalent les données manquantes, y compris sur le plan par niveau. Un bilan incomplet est signalé à l’accueil et dans le résumé français. Les interrupteurs de groupe de la page Lumières ne ciblent que les lampes disponibles.
- **Commandes V2.** Les commandes rapides indiquent l’équipement et signalent les refus, échecs ou délais dépassés. Pour les lumières, l’attente se termine sur le retour de l’état marche/arrêt. Une nouvelle tentative manuelle est proposée après un échec explicite d’allumage ou d’extinction, sans répétition automatique.
- **Connexion.** Sur les deux interfaces, la perte de liaison suspend les commandes et affiche la dernière synchronisation connue, même sans horloge. La reprise attend une relecture des états. Si elle échoue, un bouton permet de relancer uniquement cette lecture.
- **Vérifications.** Tests des bilans partiels, des refus et réponses différées, du changement de connexion et de la reprise à 390, 820, 1 440 et 1 920 pixels. Messages d’interface disponibles en français, anglais, allemand, italien et russe.

## 0.62.1 — Portes mieux proportionnées et réglages par élément dans le Studio

- **Portes.** Hauteur usuelle ramenée à 2,04 m, vantail plus opaque, et cadre dessiné sur l’épaisseur du mur : une porte se lit comme une porte pleine, plus comme un voile fin.
- **Réglages par ouverture.** Chaque porte, fenêtre ou porte-fenêtre a des curseurs Largeur / Hauteur / Allège / Épaisseur (en cm, avec saisie précise), les valeurs modifiées sont mises en évidence, et « Rétablir les dimensions usuelles » remet tout à zéro. Nouveau champ `thickness` du plan.
- **Studio plus lisible.** Le panneau d’une pièce est découpé en onglets : Équipements, Ouvertures, Médias et buanderie, Pièce.
- À essayer sur place : aspect des portes sur le vrai plan, et enregistrement d’un plan avec épaisseur.

## 0.62.0 — Dashboard masqué tant qu’il n’est pas déployé

- **Brouillon / Déployé.** Une nouvelle installation démarre en brouillon : l’installateur règle tout dans MP Nexus Studio, et les utilisateurs qui ne sont pas administrateurs ne voient qu’un écran « Dashboard en préparation » à la place du dashboard (le kiosque les y garde). Les administrateurs voient le vrai dashboard pour le vérifier, et le Studio reste toujours accessible.
- **Déployer.** Dans l’en-tête du Studio, le bouton « Déployer » enregistre d’abord les modifications en attente puis ouvre le dashboard à tous. En mode expert, « Masquer le dashboard » le repasse en brouillon.
- **Installations existantes.** Elles sont considérées comme déployées : rien ne change pour elles.
- Technique : état stocké dans les options de l’intégration (`deployed`), lu via `mp_glass/project/get`, modifié par la commande administrateur `mp_glass/deploy`. À essayer sur place : recharger la page d’un utilisateur non administrateur en brouillon.
- **Inclut les préversions 0.61.1-beta.1 à beta.5** (carte thermostat du plan Climat, thermostats unifiés), détaillées ci-dessous.

## 0.61.1-beta.5 — Thermostats unifiés

- La carte animée du plan est aussi accessible depuis Climat, les raccourcis et les détails des appareils. Chaque thermostat conserve ses commandes compatibles, son historique et sa programmation Nexus.
- La carte dédiée au Sauna reste disponible.

## 0.61.1-beta.4 — Fond du popup Climat

- Le popup Climat et son volet Ventilation reprennent le verre et les fonds de commande du thème Nexus actif.

## 0.61.1-beta.3 — Flux et ventilation

- Le souffle dépasse la barre de consigne et s’estompe en chauffage et en climatisation.
- Le ventilateur s’anime aussi pendant une demande estimée si le thermostat ne fournit pas son état réel.

## 0.61.1-beta.2 — Animation du souffle

- Anime la demande de chauffage ou de climatisation selon l’écart à la consigne quand le thermostat ne fournit pas `hvac_action`.

## 0.61.1-beta.1 — Carte thermostat du plan Climat

Préversion publique prévue pour HACS. Le plan ouvre la carte du thermostat sélectionné avec consigne glissable, historique, ventilation et programme hebdomadaire. Validation sur équipements simulés.

## 0.61.0 — Le sauna dans Climat

- **Carte Sauna.** Dans Climat, une pièce de sauna (Klafs ou autre) a sa propre carte, au lieu d’un thermostat : une jauge de chauffe avec la température actuelle, « En chauffe / Prêt / À l’arrêt », le temps restant estimé (« Prêt dans environ 12 min », calculé d’après la vitesse de montée en température), la consigne réglable par pas de 5 °C, un grand bouton **Démarrer / Arrêter**, l’éclairage (Sunset) et la durée de la séance.
- **Sur le plan.** La pièce porte son propre badge (flamme, « En chauffe · 62 °C » ou « Prêt ») et sort de l’échelle de couleurs des pièces habitées, qui ne s’arrête plus à « ≥ 24 °C » à cause des 141 °C du sauna : elle prend une teinte braise quand elle chauffe. Sa température n’entre plus dans les pastilles de l’accueil ni dans l’écart chaud/froid de l’étage.
- **Détection.** Automatique pour une pièce nommée « Sauna », « Sanarium » ou « Hammam » et pour les entités Klafs ; pour les autres marques (Harvia, EOS…), Studio → pièce → « Pièce de sauna ». Le sauna se pilote avec son interrupteur (ou son thermostat), sa consigne avec son entité nombre, et sa lumière à part.
- **Notification.** Quand le sauna est prêt, une alerte apparaît dans la cloche, et l’écran le dit à voix haute si les annonces vocales sont réglées sur « Toutes ».
- **Nexus.** « Lance le sauna » allume le sauna lui-même (pas sa lumière) ; Nexus sait que sa température n’est pas celle de la maison.
- Vérifié par des tests unitaires ; le contrôle réel d’un Klafs (entités de l’intégration personnalisée) reste à essayer sur place.

## 0.60.0 — Multimédia : zones d’écoute, musique rangée, groupes et télécommande

- **Zones d’écoute.** En haut de la page Multimédia, une ligne montre où la maison écoute : chaque lecteur, et les pièces qui jouent ensemble réunies en une seule pastille (« Salon · Sonos Arc + Cuisine », avec le nombre de pièces et la pochette). On choisit d’abord où écouter, puis quoi ; les listes de lecteurs répétées en bas de chaque onglet disparaissent.
- **Sources du téléviseur.** Quand le téléviseur a plusieurs entrées (Canal+, Apple TV, Kaleidescape, Blu-ray…), la télécommande les propose en haut : un toucher bascule le téléviseur sur l’entrée et ouvre la télécommande de l’appareil qui y joue, trouvé par son nom (« Apple TV » → Salon · Apple TV). Une entrée dont le nom ne correspond à rien se relie à la main (« Télécommande de … », choix retenu sur cet écran), ou garde celle du téléviseur. Le volume reste celui du téléviseur. Quand le téléviseur change d’entrée de lui-même, la télécommande suit.
- **Parcourir** (ancien « Pour vous »). La page est rangée dans cet ordre : recherche, favoris de l’écran en pochettes, « Ma musique » (Playlists, Albums, Artistes, Morceaux, Radios, Podcasts), sources ou applis et entrées du lecteur, puis les services de streaming. Une étagère s’ouvre sur sa propre page, avec un retour et le passage direct d’une étagère à l’autre ; les morceaux s’affichent en liste avec leur durée, les artistes en portraits ronds.
- **Recherche.** Les résultats prennent la page et sont classés par type (morceaux, artistes, albums, playlists, radios, podcasts) ; chaque résultat porte le logo du service dont il vient (Spotify, Deezer…) quand son adresse le dit. « Fermer » ou la croix du champ ramène la bibliothèque.
- **Services de streaming.** Tant qu’il reste quelque chose à faire (activer la musique, connecter un premier service, terminer une connexion), le bloc reste en tête. Une fois les services connectés, « Mes services » passe sous la musique et ne prend plus la place de la bibliothèque.
- **Groupes** (ancien « Pièces »). Une carte montre la zone écoutée, ce qu’elle joue, lecture/pause et un **volume du groupe** qui déplace toutes ses enceintes du même écart, en gardant l’équilibre entre les pièces. Dessous, chaque enceinte groupable porte une coche : cochée, elle joue avec la zone et montre son propre volume ; décochée, elle indique « Disponible », ce qu’elle joue d’autre ou le groupe où elle se trouve. « Jouer partout » et « Tout séparer » agissent en une touche ; une pièce en cours d’ajout ou de retrait l’affiche jusqu’à la confirmation de Home Assistant. Les lecteurs qui ne se groupent pas (téléviseur) sont proposés à part.
- **Lecture.** Sous le titre, une pastille indique la zone et ouvre les groupes ; les deux boutons de favoris tiennent sur la même ligne. Pour une zone de plusieurs pièces, le curseur de volume et le bouton muet agissent sur tout le groupe.
- **Télécommande.** L'écran est la télécommande. En haut, la marque et un choix **Trackpad / Navigation classique** (retenu pour chaque téléviseur ; le trackpad est proposé d'abord quand le téléviseur le permet). Dessous : une grande surface à glisser (ou le pavé fléché classique, même emplacement), une barre de volume (muet, −, niveau, +), un dock de quatre touches (Retour, Accueil, la touche de menu de la marque, Éteindre), la lecture avec sauts, puis « Plus de touches » qui déplie 123, clavier, couleurs, applis et les autres touches de la marque. Les commandes envoyées à chaque intégration ne changent pas.
- Démonstration : `?v2&music=ready` montre une maison dont la musique est déjà connectée (trois services, six étagères, une recherche multi-services).
- Vérifié par 3 tests unitaires et 3 scénarios navigateur nouveaux, plus les 10 scénarios multimédia existants, sur la démonstration. Le groupement réel (Sonos, Music Assistant), le logo du service sur les résultats et la télécommande restent à confirmer sur les équipements de la maison.

## 0.59.0 — Un tableau de bord plus utile au quotidien

- **Fiche pièce.** Toucher une pièce ouvre ses appareils par type (lumières, ouvrants, climat, multimédia), ses mesures et ses actions rapides (tout allumer ou éteindre, scènes de la pièce), y compris pour une pièce du plan qui n’a pas de zone Home Assistant. Depuis l’accueil, « Ouvrir la pièce » fonctionne aussi pour ces pièces.
- **Tuiles de pièce.** Chaque tuile indique lumières allumées, température, ouvertures, position moyenne des volets et média en cours, ou le nombre d’équipements ; un bouton allume ou éteint les lumières de la pièce. Les tuiles sont plus grandes sur tablette et ordinateur.
- **Raccourcis.** Jusqu’à douze appareils ou scènes, choisis par une étoile et propres à chaque écran, s’affichent en haut de l’accueil (Accueil → « Choisir mes raccourcis », ou Plus → Raccourcis).
- **« En ce moment ».** Un téléviseur et sa barre de son, ou des enceintes groupées, ne donnent plus qu’une seule carte ; un lecteur n’apparaît jamais deux fois. La météo remonte sous les personnes présentes.
- **Pastilles de l’accueil.** Elles nomment ce qu’elles comptent (« Volets 3/4 ouverts », « Ouvert : Chambre · Fenêtre ») et ouvrent la page ou le panneau correspondant.
- **Scènes proposées.** Pour un administrateur, une maison avec peu de scènes se voit proposer Soirée, Cinéma, Nuit et Départ, construites à partir de ses appareils disponibles ; un toucher crée la scène, modifiable ensuite. « Ne plus proposer » les masque sur l’écran.
- **Lumières.** Glisser le doigt le long d’une tuile règle la luminosité d’une lumière variable ; la tuile prend la couleur de l’ampoule et indique depuis combien de temps elle est allumée (au-delà d’une heure).
- **Barre de navigation par écran.** Plus → Barre de navigation choisit jusqu’à quatre onglets entre Accueil et Plus, dont Climat, Ouvrants et Sécurité, qui s’ouvrent par-dessus la page en cours. Les pages retirées de la barre restent accessibles depuis Plus.
- **Plan 3D.** L’aide « Glissez la maison… » ne s’affiche plus après trois manipulations du plan sur un écran. Sur l’accueil, le plan garde une hauteur minimale et la page défile.
- **Téléphone.** Le nom de la maison s’affiche sur deux lignes au lieu d’être coupé, et les pastilles passent à la ligne.
- **Sécurité.** « Accès & caméras » devient « Sécurité » : alarme avec activation et désactivation (une alarme à code garde son clavier), caméras rafraîchies toutes les dix secondes tant que le panneau est ouvert, ouvertures en cours, serrures, portails et derniers passages.
- **Ranger.** Le bouton « Ranger » des pages Pièces et d’une pièce permet de déplacer les tuiles au doigt ; l’ordre est gardé sur l’écran. L’ordre des raccourcis se règle de la même façon.
- Vérifié par 9 tests unitaires et 12 scénarios navigateur sur la démonstration. Le glissement tactile des tuiles, les caméras et l’alarme restent à confirmer sur une tablette et des équipements réels.

## 0.58.4 — Voix courte et musique Android

- Sur Android, Voix Nexus est décodée hors ligne puis lue sur le lecteur média partagé en segments WAV d’au plus quatre secondes, dont la durée est connue avant le démarrage. Cela permet à Chromium de traiter chaque segment comme un son court, comme la sonnerie, afin de favoriser la baisse du média plutôt que sa mise en pause.
- Les segments restants sont abandonnés si l’utilisateur arrête la voix ou si un minuteur prend le lecteur. Si le décodage hors ligne est indisponible, la lecture vocale normale reste utilisée.
- Tests de découpage, d’interruption et de lecture dans Chromium ; le mélange réel avec l’application musicale et le Bluetooth dépend d’Android et reste à confirmer sur la tablette.

## 0.58.3 — Voix Nexus par la connexion du tableau de bord

- Sur Android, Voix Nexus reçoit son fichier audio par la connexion WebSocket authentifiée déjà utilisée par le tableau de bord. Le son est lu par le même lecteur média que la sonnerie, sans dépendre de la demande d’adresse TTS REST qui échouait sur la tablette.
- Le nouveau service est limité au moteur Voix Nexus installé ; les autres moteurs conservent leur fonctionnement. Un ancien serveur sans cette commande utilise le parcours précédent.
- Si le nouveau service échoue, l’écran indique si le moteur est introuvable, si le son reçu est inutilisable ou si sa génération a échoué.
- Tests du service et de l’interface avec moteur et lecteur simulés. Le résultat reste à confirmer sur la tablette et l’enceinte réelles.

## 0.58.2 — Lecture de la voix Android et diagnostic

- Sur Android, le fichier vocal du proxy Home Assistant est récupéré avant sa lecture dans le lecteur média partagé. Le fichier temporaire est libéré à la fin ou à l’arrêt de la réponse.
- Les erreurs distinguent la préparation de la voix, un fichier inaccessible et un blocage de lecture Android ; un code HTTP est affiché lorsqu’il est connu.
- Tests de récupération et de diagnostic avec des réponses simulées. La lecture et le routage Bluetooth restent à confirmer sur la tablette réelle.

## 0.58.1 — Retrouver la voix sur la tablette

- Les fichiers vocaux du proxy TTS Home Assistant sont lus depuis l’adresse utilisée par le tableau de bord. Home Assistant peut renvoyer une adresse interne ou `127.0.0.1` que la tablette ne peut pas joindre, même lorsque la sonnerie locale fonctionne.
- Les liens TTS qui ne proviennent pas du proxy Home Assistant conservent leur adresse d’origine ; les paramètres de l’URL sont conservés.
- Le micro et son contexte audio sont libérés avant la réponse, avec une attente limitée. Sur Android, le son d’écoute utilise le lecteur média partagé, sans ouvrir de contexte audio supplémentaire lors de l’activation de la voix.
- Vérifié avec des URL internes simulées et les tests de lecture audio. Le résultat reste à confirmer sur la tablette et l’enceinte réelles.

## 0.58.0 — Voix et sonnerie sur la sortie média Android

- Sur Android, les réponses produites par une voix Home Assistant et les sonneries de minuteur ou de réveil utilisent le même lecteur média. Avec la voix de l’appareil choisie, Voix Nexus est utilisée automatiquement lorsqu’elle est disponible ; le choix Muette et les autres moteurs Home Assistant restent respectés.
- L’effet hologramme est suspendu sur Android pour garder ce chemin média. L’aperçu vocal indique une erreur de lecture au lieu de rester silencieux si le lecteur ou le moteur Home Assistant échoue.
- Le minuteur propose « Activer la sonnerie » si Android bloque sa lecture. Un bouton « Tester la sonnerie » est disponible dans Plus → Sur cet écran.
- Une réponse vocale arrivée après le déclenchement d’un minuteur ne peut pas remplacer sa sonnerie ; annuler une écoute libère son micro immédiatement.
- Tests automatisés avec lecteur Android simulé. Le choix de sortie et la connexion Bluetooth restent gérés par Android : le fonctionnement doit être vérifié sur la tablette et l’enceinte réelles.

## 0.57.0 — Détection par l’application Android

- Dans le réglage du mot d’éveil sur un écran Android, l’option « Application Home Assistant Android » arrête l’écoute du navigateur MP Nexus et permet de choisir la notification du bon appareil.
- Les boutons demandent à l’application Home Assistant d’activer ou de désactiver sa détection. Home Assistant confirme l’envoi de la commande, pas sa réception ni sa prise en compte : vérifiez l’appareil.
- La commande Android disponible ne transmet ni le mot personnalisé ni l’assistant choisi. L’application Home Assistant doit être définie comme assistant par défaut ; son mot et l’assistant Nexus se règlent dans Home Assistant. La conversation s’ouvre dans Assist, pas dans l’orbe MP Nexus.
- Quitter ce mode demande l’arrêt de la détection sur l’appareil associé avant de lancer un autre moteur. La commande étant asynchrone, vérifiez sa prise en compte sur l’appareil.
- Tests avec un service Android simulé ; fonctionnement réel, permissions, assistant sélectionné et comportement Bluetooth restent à vérifier sur la tablette.

## 0.56.2 — Mot d’éveil et audio Android

- Désactiver le mot d’éveil arrête immédiatement son écoute et ferme la conversation déclenchée par celui-ci. Un réveil en attente d’un verrou ne peut plus ouvrir Nexus après sa désactivation ; un ancien chargement ne peut pas le réactiver.
- Après trois réveils sans demande en deux minutes, cet écran met le mot d’éveil en pause pendant une minute et libère le micro. Le bouton de l’orbe reste utilisable et les réglages permettent de réactiver le mot immédiatement.
- Sur Android, Nexus libère le micro pendant sa réponse et ne modifie plus le type de session audio, afin de limiter les changements de route Bluetooth. L’interruption vocale pendant la réponse est donc indisponible sur Android ; le bouton reste utilisable.
- Le routage et la connexion Bluetooth restent gérés par Android et l’enceinte : le résultat doit être vérifié sur la tablette et son haut-parleur.

## 0.56.1 — Un apprentissage plus fiable du mot Nexus

- Un appel manqué ne peut plus être enregistré automatiquement comme bruit de fond : l’audio ambiant non étiqueté n’est plus utilisé pour entraîner le mot, y compris lorsqu’il provient d’un écran avec une ancienne version.
- Au premier chargement après la mise à jour, les modèles vocaux existants sont reconstruits à partir des enregistrements, du bruit fourni et des retours explicites. Les enregistrements et les anciennes données ambiantes sont conservés ; en cas d’échec, le modèle précédent reste utilisable.
- Les réveils confirmés ou annulés mémorisent désormais la fenêtre sonore qui a produit le score le plus élevé, même lorsque le bloc du microphone contient plusieurs segments.
- Tests sur voix synthétiques et modèles de test ; une vérification avec les micros et les voix de la maison reste nécessaire.

## 0.56.0 — Premiers pas vers la maison vivante

- Demandez à Nexus « montre-moi ce qui se passe dans le salon » : le plan s’ouvre sur la pièce reconnue et Nexus résume ses états disponibles. Les pièces portant le même nom ne sont pas choisies au hasard ; aucune cause n’est inventée.
- Le plan 3D plein écran permet de revoir les états enregistrés pendant les dernières 24 heures. Les états sans historique restent inconnus et les commandes du plan sont suspendues pendant la relecture. La disponibilité dépend de l’historique Home Assistant ; cette première version est limitée à 250 entités par maison.
- Une suggestion signale une fenêtre ouverte depuis 20 minutes dans une pièce dont le chauffage ou la climatisation indique être réellement en action. Elle explique les mesures, ouvre les réglages de climat et peut être masquée sur l’écran, sans action automatique.
- La page Énergie précise les pièces associées aux compteurs et rappelle que des capteurs peuvent mesurer les mêmes usages ; les compteurs d’énergie sont distingués de la puissance instantanée.

## 0.55.0 — Nexus au quotidien

- Annonces vocales facultatives par écran pour les nouvelles alertes persistantes ; réglage alarmes ou toutes les alertes, avec respect de la nuit silencieuse.
- Proposition de routines vocales pour des lumières ou volets identifiés, avec confirmation explicite avant l’enregistrement par un administrateur.
- Commandes vocales de lecture et de volume pour un lecteur actif unique ; les situations ambiguës ne déclenchent aucune action.
- Transfert vocal d’une lecture Music Assistant vers un lecteur ou une pièce identifiée sans ambiguïté.
- Lecture des événements des prochaines 24 heures et consultation ou ajout à une liste de courses identifiée dans Home Assistant, sous réserve des autorisations.
- Les rappels acceptent aujourd’hui ou un jour de la semaine à heure précise ; une heure déjà passée aujourd’hui est refusée.

## 0.54.0 — Nexus connaît mieux la maison

- Un bilan vocal local résume les lumières allumées, les alertes et les équipements indisponibles selon les données du tableau de bord.
- Un diagnostic vocal indique l’état Home Assistant d’un appareil clairement identifié, sans prétendre connaître la cause d’une panne.
- Une tablette peut être associée à une pièce pour les commandes vocales génériques prises en charge.
- Les rappels pour demain à une heure précise sont enregistrés localement comme réveils ponctuels avec leur libellé.

## 0.53.1 — Conversations plus fluides

- Après une réponse en mains libres, Nexus accepte désormais jusqu’à 100 demandes successives sans répéter son nom, et ferme la fenêtre après une absence de réponse.
- Le temps laissé pour répondre est réglable sur chaque écran : 5, 7, 10 ou 15 secondes, lorsque la transcription Nexus est utilisée. La reconnaissance vocale de secours conserve son délai propre.

## 0.53.0 — Le son de la tablette baisse pendant l’écoute

- Nexus peut réduire temporairement le volume multimédia Android pendant son écoute et demander son rétablissement avant sa réponse. Les autres applications utilisant ce volume retrouvent elles aussi leur niveau sonore.
- Dans les réglages de cet écran, sélectionnez la notification de la tablette et son capteur de volume multimédia de l’application Home Assistant. Le niveau relevé est mémorisé ; une modification manuelle pendant l’écoute est respectée.
- La restauration prévoit les délais de livraison des commandes et laisse brièvement au capteur le temps de se mettre à jour avant la réponse. Son fonctionnement dépend de la disponibilité de l’application et des notifications Android.

## 0.52.7 — La fenêtre Nexus se ferme vraiment

- **La fenêtre de l'orbe se ferme après cinq secondes d'inactivité**, quel que soit le chemin qui l'a laissée sur « Touchez l'orbe pour parler » après une conversation. Cela fonctionne aussi lorsque Nexus est ouvert par-dessus l'écran de veille.
- **Une nouvelle demande garde la fenêtre ouverte.** Le délai s'annule dès que Nexus écoute, réfléchit ou parle ; l'attente de disponibilité de la transcription est également considérée comme une opération en cours.

## 0.52.6 — Nexus reste à l'écoute en veille et referme l'orbe

- **Le mot d'éveil garde son écoute active en veille.** Le traitement du micro est relié à une sortie muette : certains navigateurs pouvaient suspendre le graphe audio quand son résultat n'était relié à aucune sortie. Aucun son du micro n'est diffusé.
- Si le module audio ne démarre pas, ses ressources sont libérées afin qu'une nouvelle tentative reconstruise réellement l'écoute.
- **L'orbe se ferme après la conversation.** Une réponse lancée au toucher reste visible cinq secondes ; en mains libres, Nexus laisse le temps de poser une suite puis ferme en cas de silence ou de transcription vide. Les messages d'erreur restent visibles cinq secondes.
- **La dictée de secours récupère le micro proprement** lorsque la transcription de Nexus n'est pas disponible, afin d'éviter deux écoutes concurrentes.

## 0.52.5 — Nexus entend mieux son nom

- **Une détection adaptée à chaque mot enregistré.** Quand les enregistrements du mot sont suffisamment distincts du bruit appris, Nexus accepte une ressemblance moins forte si son second classifieur est très sûr de lui. Les profils où le bruit ressemble au mot gardent leur seuil précédent.
- Les modèles déjà enregistrés profitent de ce réglage sans être refaits. Le calcul côté écran et le calcul d'entraînement Home Assistant suivent la même règle.
- Sur le banc synthétique, un appel « Nexus » bruité manqué auparavant est reconnu en sensibilité normale ; les deux autres mots de contrôle restent sous le seuil. Des essais sur les micros et voix réels restent nécessaires.

## 0.52.4 — Mesurer Nexus dans le bruit

- Ajout d'un banc reproductible comparant les scores du mot « Nexus » et de deux autres mots à plusieurs niveaux de bruit synthétique, avec et sans réduction RNNoise et avec deux sensibilités.
- Ces mesures servent au développement : elles ne changent pas encore le filtre utilisé par les écrans. Les essais sur voix et micros réels restent nécessaires.

## 0.52.3 — Une écoute plus fiable

- **Une écoute annulée libère le micro**, même si sa demande d'accès n'a pas encore reçu de réponse.
- **Les sons analysés avant une pause ne déclenchent plus Nexus après la reprise.** Cela évite qu'un ancien résultat d'analyse ouvre la conversation au mauvais moment.

## 0.52.2 — Nexus ignore les consignes cachées dans les données de la maison

- **Les données de Home Assistant restent des données.** Nexus ignore les instructions qui pourraient se trouver dans un nom d'appareil, un état, une description, une note du foyer ou un résultat d'outil. Elles ne peuvent pas remplacer ses règles ni lui faire révéler ses instructions internes, sa clé ou d'autres secrets.
- **Même protection pour les réponses mémorisées.** Quand Nexus reformule des relevés frais pour répondre à une question déjà connue, il traite aussi ces relevés comme des données non fiables.

## 0.52.1 — Parler à Nexus sans quitter l'écran de veille

- **Le mot d'éveil marche sur l'écran de veille, et l'écran de veille reste.** Nexus répond dans une bulle par-dessus le plan 3D, la photo ou l'horloge, puis la bulle disparaît et l'écran de veille continue. Toucher l'écran le quitte toujours, comme avant.
- **Un écran chargé ne fait plus rater le mot.** Quand la tablette peinait (le plan 3D qui tourne sur l'écran de veille), le son attendait d'être analysé et le mot était reconnu trop tard, ou jamais. Le retard est maintenant rattrapé aussitôt.

## 0.52.0 — Nexus parle plus vite, et « Nexus » le coupe

Mesuré chez toi : Home Assistant prépare la voix en 0,1 s, mais le service de voix de Microsoft mettait 1,5 à 3 s à ouvrir sa connexion, à chaque réponse.

- **La voix démarre presque aussitôt.** La connexion de « Voix Nexus » s'ouvre dès que tu parles à Nexus, pendant qu'il comprend la demande, et reste prête pour les réponses suivantes. Mesuré sur ton PC : le premier son arrive en 0,2 s au lieu de 1,5 à 3 s. Si cette connexion n'est plus valable, Nexus en ouvre une autre sans rien changer pour toi.
- **Dire « Nexus » quand la fenêtre est ouverte** coupe la réponse en cours et le remet à l'écoute (sur ordinateur et Android ; l'iPhone ne permet pas d'écouter pendant que la page parle).
- **« Nexus » dit pendant qu'il écoute** ne part plus comme une question : il réécoute simplement, après son bip.

## 0.51.1 — Le mot d'éveil repart tout seul

Sur ton écran, le mot d'éveil affichait « Aucun » et « n'a pas pu démarrer », alors que ton mot « Nexus » existait bien. Le tableau de bord s'était ouvert pendant que Home Assistant redémarrait après la mise à jour : la liste des mots et le modèle n'avaient pas répondu, et l'écran ne redemandait jamais.

- **L'écran réessaie de lui-même** (après 5 s, puis de plus en plus espacé) quand Home Assistant ne répond pas encore, pour la liste des mots comme pour le démarrage de l'écoute.
- **Un « Nexus » retiré sur un autre écran** : les écrans qui l'écoutaient passent tout seuls au « Nexus » gardé. S'il n'en reste aucun du même nom, l'écran le dit clairement au lieu d'échouer à chaque ouverture.
- **Plus d'identifiant illisible** : « À l'écoute de « ab351cdc… » » affiche maintenant le nom du mot.

## 0.51.0 — Nexus ne cale plus sur les quotas

Testé sur ta maison avec dix questions d'affilée : après six réponses, Nexus a répondu « quota atteint » aux trois suivantes, et l'une d'elles a fait attendre près de 8 secondes avant d'échouer. Voici les causes et les corrections.

- **Un modèle occupé passe la main tout de suite.** Quand la minute gratuite d'un modèle était pleine, Nexus attendait jusqu'à 12 secondes avant d'essayer un autre modèle. Il passe maintenant aussitôt au suivant, et n'attend que si tous sont occupés, et jamais plus de 15 secondes.
- **Plus de modèles de secours, choisis selon ta clé.** Nexus lit la liste des modèles que ta clé Groq peut utiliser (gratuitement, sans dépenser de quota) et enchaîne Llama 4 Scout (une minute environ quatre fois plus large), gpt-oss-20b, Kimi K2, Qwen3, Llama 3.3 et Llama 3.1. Avant, deux des trois secours étaient refusés par ta clé et mis de côté pour la journée.
- **Une demande trop grosse pour un modèle va directement à un autre**, au lieu d'être prise pour un modèle disparu.
- **Moins de jetons par réponse**, pour qu'une minute gratuite tienne plus de questions.
- **« Qui est à la maison ? »** dit aussi où sont les absents quand Home Assistant le sait (« Mickael est au Bureau »).
- **Correctif « Voix Nexus »** : la bibliothèque de voix se charge hors de la boucle de Home Assistant, ce qui supprime l'avertissement « Detected blocking call » du journal.

## 0.50.0 — Le mot d'éveil prêt plus vite, sans doublons

- **Le mot d'éveil se prépare bien plus vite.** Le moteur d'écoute et ses modèles (environ 4 Mo) étaient retéléchargés à chaque ouverture de la page : 15 à 20 secondes mesurées à travers la Freebox. Ils sont maintenant gardés dans le navigateur, même après une mise à jour du tableau de bord : seule la toute première préparation les télécharge.
- **Plus de « Nexus » en double.** Créer un mot avec un nom déjà pris réenregistre ce mot au lieu d'en ajouter un second. Les doublons existants sont numérotés dans la liste (« Nexus · 1 », « Nexus · 2 »…), et le bouton « Garder seulement ce « Nexus » » retire les autres d'un coup.
- **Les listes déroulantes sont lisibles.** La liste ouverte a maintenant un fond sombre aux couleurs de la maison et un texte clair, au lieu du gris pâle illisible.

## 0.49.0 — Nexus parle tout de suite

- **La voix démarre pendant qu'elle se fabrique.** Avec « Voix Nexus », Home Assistant attendait la phrase entière (environ 2,5 secondes mesurées) avant d'envoyer le moindre son. Le son part maintenant morceau par morceau : les premiers mots se font entendre presque aussitôt, et la suite arrive pendant qu'il parle.
- **L'effet hologramme n'attend plus non plus.** Il téléchargeait toute la phrase avant de la jouer ; il colore maintenant le son pendant qu'il arrive.

## 0.48.0 — Douze voix multilingues

- **« Voix Nexus » ne propose plus que des voix multilingues.** Chacune parle toutes les langues du tableau de bord, avec un léger accent de son pays : Rémy et Vivienne (accent français), Andrew, Ava, Brian et Emma (américain), William (australien), Florian et Seraphina (allemand), Giuseppe (italien), Thalita (brésilienne) et Hyunsu (coréen). La voix choisie reste la même quand l'écran change de langue.
- Sans choix, Nexus prend Rémy en français, Andrew en anglais, Florian en allemand et Giuseppe en italien. Une ancienne voix non multilingue (Henri, Denise…) est remplacée par Rémy.

## 0.47.0 — Nexus répond dans la langue de l'écran

- **Sur un écran en anglais, allemand, italien ou russe, Nexus répond dans cette langue.** Ses instructions et les notes du foyer sont en français, et l'IA finissait par répondre en français. La langue choisie dans le tableau de bord passe maintenant avant tout le reste.
- **Ses propres messages aussi** (quota atteint, clé manquante, service indisponible) sont dits en anglais quand l'écran n'est pas en français.
- **La voix suit la langue.** Avec « Voix Nexus », une voix française comme Henri ne lit plus l'anglais avec un accent : sur un écran dans une autre langue, Nexus prend une voix de cette langue, sauf si la voix choisie est multilingue (Rémy, Vivienne…).

## 0.46.1 — « Voix Nexus » se trouve facilement

- **Les moteurs de voix portent leur nom.** Dans Plus → Sur cet écran → Voix de Nexus, on lit « Voix Nexus » au lieu de « tts.voix_nexus ».
- **Un moteur ajouté apparaît sans recharger la page.** La liste des moteurs est relue quand on revient sur le réglage.

## 0.46.0 — De nouvelles voix, et l'orbe parle avec celle choisie

- **L'orbe garde maintenant la voix choisie.** Home Assistant garde chaque vue du tableau de bord en mémoire : la vue de l'orbe gardait l'ancien réglage de voix tant que la page n'était pas rechargée, alors que la page Plus prenait le nouveau. Toutes les vues reprennent maintenant la voix, le timbre et l'effet choisis, aussitôt.
- **Une vingtaine de voix naturelles, gratuites, sans compte : « Voix Nexus ».** L'intégration ajoute un moteur de synthèse vocale à Home Assistant, avec les voix neuronales de Microsoft Edge : Henri, Denise, Rémy, Vivienne, Éloïse (France), Gérard et Charline (Belgique), Thierry, Sylvie, Antoine et Jean (Canada), Fabrice et Ariane (Suisse), et d'autres en anglais, allemand, italien, espagnol et russe. Choisissez dans Plus → Sur cet écran : voix « Home Assistant », moteur « Voix Nexus », puis le timbre. Ce moteur sert aussi aux automatisations et à Assist.
- **Les voix Home Assistant qui ne répondaient pas avec « fr » marchent.** Certains moteurs (Pico TTS par exemple) n'acceptent que « fr-FR » : Nexus réessaie avec la langue régionale au lieu de retomber sur la voix de l'appareil.

## 0.45.1 — La transcription a aussi son modèle de secours

- **La reconnaissance de la voix ne s'arrête plus avec son quota du jour.** Whisper a son propre quota gratuit chez Groq. Quand celui de whisper-large-v3-turbo est épuisé, whisper-large-v3, qui a son propre quota, prend le relais, jusqu'au retour du premier.

## 0.45.0 — Nexus ne tombe plus à court d'IA

- **Quand le quota gratuit du modèle principal est épuisé, un autre modèle prend le relais.** Groq compte le quota de chaque modèle à part : Nexus passe à gpt-oss-20b, puis Qwen3, puis Llama 3.1, et revient au modèle principal dès que son quota est rétabli. Le message « quota du jour atteint » n'apparaît plus que si tous les modèles sont épuisés. Un modèle de secours que Groq ne propose plus est simplement sauté.
- **Les bruits ne deviennent plus des demandes.** Dans un silence ou un bruit, Whisper « entend » parfois un mot au hasard (« Michel. », « Merci. », des crédits de sous-titres). Ces passages douteux sont maintenant écartés : rien n'est envoyé à l'IA, et le quota n'est plus gaspillé.

## 0.44.1 — Un seul Nexus répond au mot

- **Deux bips et deux réponses pour un seul « Nexus »** : quand la page était cachée puis réaffichée, ou que Home Assistant déplaçait la vue pendant que l'écoute démarrait, une deuxième écoute se lançait sans que la première s'arrête. Elle continuait dans une page invisible, et chaque mot déclenchait deux fois Nexus. L'écoute interrompue pendant son démarrage rend maintenant le micro et s'arrête vraiment.
- **Plusieurs onglets du tableau de bord sur le même appareil** : seul le premier qui entend le mot répond, les autres restent silencieux jusqu'à la fin de la conversation.

## 0.44.0 — Nexus en majordome

- **Personnalité « Majordome »**, au choix pour toute la maison (Plus → Sur cet écran → Personnalité). Nexus vous appelle « Monsieur », reste flegmatique et glisse un humour pince-sans-rire, sans jamais perdre en clarté. Même les réponses que Home Assistant donne seul (« Éteint ») passent en « Éteint, Monsieur. ».
- **Choix du timbre** : chaque écran peut choisir une voix précise, parmi les voix de l'appareil ou celles d'un moteur Home Assistant (Piper, Microsoft Edge TTS, ElevenLabs…). Toute voix ajoutée dans Home Assistant apparaît dans la liste.
- **Effet hologramme** : la voix devient légèrement irréelle, comme projetée, avec un fin miroitement et une petite résonance. Il est disponible avec les voix Home Assistant ; la voix de l'appareil ne peut pas être traitée par la page.
- **« Écouter la voix »** fait entendre une phrase avec les réglages choisis.

## 0.43.0 — Le mot d'éveil se déclenche vraiment

- **« Nexus » n'était jamais reconnu avec un mot enregistré de sa propre voix.** Le seuil exigeait que le mot ressemble plus aux enregistrements que les phrases lues de la même voix. Chez un vrai utilisateur, le mot atteignait 0,43 et le seuil était à 0,75 : il ne pouvait jamais être franchi. Quand le petit « juge » entraîné par Home Assistant est disponible, c'est lui qui écarte maintenant les bruits et les autres phrases. Le seuil des empreintes revient au niveau de la voix. Il n'y a rien à réenregistrer.
- **L'écoute démarre en quelques secondes au lieu de plusieurs minutes.** Le moteur d'écoute pèse 12 Mo. À travers l'accès à distance de la box, il mettait plus de cinq minutes à se télécharger, à chaque ouverture de page. Le mot restait sur « Préparation… ». Les fichiers sont maintenant envoyés compressés (2 Mo) et gardés par le navigateur, si bien qu'ils ne sont téléchargés qu'une fois par version.

## 0.42.2 — La sphère s'affiche dès que le mot est prononcé

- **La sphère s'ouvre tout de suite** quand le mot d'éveil est reconnu. Avant, l'écran attendait d'avoir relâché le micro et joué le bip d'écoute avant de l'afficher.
- **Le bip ne peut plus tout bloquer** : sans toucher récent de l'écran, certains navigateurs (notamment sur iPhone et sur les tablettes murales) laissent le son en attente indéfiniment. La sphère ne s'ouvrait alors jamais. Si le son n'est pas prêt en 0,3 s, Nexus passe sans bip et écoute quand même.

## 0.42.1 — Le tri des outils marche aussi sur Home Assistant 2026.10

- **Le tri des outils de la 0.42.0 ne s'appliquait pas sur Home Assistant 2026.10** : ses outils portent le nom de leur intégration (« intent__HassMediaPause »), et Nexus ne les reconnaissait pas. Une requête pesait donc encore 17 000 caractères (3 200 tokens) et le quota gratuit sautait dès la deuxième question. C'est corrigé.
- **« Qui est à la maison ? »** : Nexus sait maintenant où sont les absents quand leur zone est connue (« Mickael est au Bureau »).

## 0.42.0 — Nexus économe : deux fois moins de quota par question

- **Le quota gratuit sautait dès la deuxième question** : chaque requête à l'IA pesait environ 4 500 tokens (23 outils décrits en entier, plus la liste des appareils), et une question en demande souvent deux. Avec 8 000 tokens par minute chez Groq, le quota était épuisé presque à chaque fois.
- **Seulement les outils utiles** : les outils multimédia ne sont envoyés que si l'on parle de musique, de volume ou de télé ; ceux des minuteurs, que si l'on parle de minuteur ou de réveil ; ceux de la mémoire, que si l'on dit « retiens » ou « oublie », ou pendant une leçon. Un outil déjà utilisé dans la conversation reste proposé pour les questions de suivi. Les descriptions d'outils sont aussi allégées (listes de valeurs trop longues retirées). Résultat : environ 2 900 caractères d'outils au lieu de 10 600.
- **États de la maison en une ligne par appareil** : la réponse de GetLiveContext (YAML de cinq lignes par appareil) est condensée en « Solemio (climate, Salon): heat; temperature=20.5 », et les appareils indisponibles en sont retirés.
- Quand le quota refuse malgré tout une requête, le journal de Home Assistant indique sa taille et la raison donnée par le fournisseur.

## 0.41.0 — Nexus dit vrai, et voit la météo, les présences et la consommation

- **Plus d'action inventée** : quand l'IA annonçait « J'ai baissé le thermostat à 24 °C » sans avoir rien fait, Nexus le répétait. Désormais, une réponse qui prétend avoir agi sans qu'aucun outil n'ait agi est renvoyée une fois à l'IA pour qu'elle fasse vraiment l'action ; si elle insiste, Nexus dit honnêtement qu'il n'a rien changé.
- **Fini les « Personne » et « Aucun appareil »** : quand Home Assistant répond seul à une question sans rien trouver (souvent parce que l'entité n'est pas exposée à Assist), la question passe à l'IA, qui cherche plus loin et répond par une vraie phrase.
- **Météo, prévisions, présences et consommation** : l'outil NexusHousehold donne maintenant la météo du moment et des prochains jours, qui est à la maison et la puissance consommée (compteur principal en premier), comme le tableau de bord, même si ces entités ne sont pas exposées à Assist.
- **Une liste d'appareils plus propre pour l'IA** : les appareils exposés mais indisponibles (anciennes scènes, écrans éteints, prises débranchées) ne sont plus envoyés à l'IA. Chez certains foyers c'est plus de la moitié de la liste : moins de quota consommé et moins de confusions.

## 0.40.0 — Éduquer Nexus : des leçons pour qu'il connaisse vraiment votre maison

- **Programme d'éducation** : Plus → **Éduquer Nexus**. Six leçons guidées (faire connaissance, les pièces et leurs surnoms, vos appareils au quotidien, vos habitudes, vos ambiances, comment Nexus vous parle). Nexus mène la conversation à voix haute : il pose une question à la fois, vous répondez, et chaque réponse utile devient un **fait retenu** (« le salon, c'est la pièce Living », « on se réveille à 6 h 45 en semaine »). La leçon dure jusqu'à 12 échanges, on peut l'arrêter en disant « stop ».
- **Il s'en sert ensuite** : les faits appris accompagnent chaque demande à l'IA, donc ses réponses et ses actions suivent vos mots et vos habitudes. Quand il y en a beaucoup, seuls les plus pertinents pour la phrase sont envoyés, pour ménager le quota gratuit.
- **Vous gardez la main** : la liste « Ce que Nexus sait » se consulte, se complète (« Ajouter un fait ») et s'efface fait par fait. Nexus peut aussi retenir ou oublier de lui-même quand on le lui demande (« retiens que… », « oublie ce que je t'ai dit sur… »). Il **refuse** de garder mots de passe, codes, clés ou IBAN.
- **Un Nexus plus précis et plus interactif** : instructions réécrites (réponses courtes et exactes, jamais d'action inventée, une question de précision quand la demande est ambiguë, confirmation des actions sensibles), et un corpus de 100 phrases pour mesurer la compréhension des minuteurs et des réveils.
- Corrections : « une heure et demie », « le week-end », « prévenez-moi dans… » et les libellés comme « pour les œufs » pour les minuteurs.

## 0.39.0 — Minuteurs, réveils et le bip qui dit « je t'écoute »

- **Minuteurs** : « Nexus, mets un minuteur de 10 minutes pour les pâtes », « minuteur d'une demi-heure », « rappelle-moi dans 20 minutes de sortir le pain ». Compris à la maison, sans IA ni quota.
- **Réveils** : « réveille-moi à 7 h 30 », « réveil à 6 h 45 en semaine », « alarme le samedi à 9 h », « tous les jours à 7 h ». Les réveils répétés reviennent seuls.
- **Gérer** : « quels minuteurs j'ai ? », « combien de temps il reste ? », « annule le minuteur », « supprime tous les réveils ». Une pastille avec le compte à rebours apparaît en haut de l'écran d'accueil ; elle ouvre la liste (Annuler).
- **Ça sonne sur tous les écrans ouverts** de la maison, plein écran, avec **Arrêter** et **Reporter** (9 min pour un réveil, 1 min pour un minuteur). On peut aussi dire « stop » ou « reporte de 5 minutes ». Si aucun écran n'est ouvert, une notification Home Assistant prend le relais, et chaque sonnerie envoie un événement (`mp_glass_timer_done`, `mp_glass_alarm`) pour vos automatisations, par exemple pour sonner sur un téléphone. Ils survivent à un redémarrage de Home Assistant.
- **L'IA sait s'en servir** pour les formulations plus libres (quatre outils : démarrer, régler un réveil, lister, annuler).
- **Bip d'écoute** : après le mot, un petit son en deux notes dit que Nexus écoute (réglage « Bip d'écoute » dans les réglages du mot d'éveil). Sur iPhone, l'écran lâche d'abord le micro pour que le bip s'entende, puis reprend l'écoute. Un bip précède aussi chaque question suivante de la conversation mains libres.

## 0.38.2 — Réenregistrer un mot d'éveil

- **Mettre à jour une voix déjà enregistrée** : Plus → Sur cet écran → Mot d'éveil → « Réenregistrer « Nexus » » (administrateur). Les nouvelles prises remplacent les anciennes **sans changer le mot** : les écrans qui l'utilisent continuent de le choisir, les réglages de sensibilité restent, et ce que la maison lui a appris (réveils par erreur annulés, vraies demandes, sons de la maison) est conservé. On peut aussi le renommer au passage. Si l'entraînement échoue, les anciens enregistrements sont remis en place.

## 0.38.1 — Le mot d'éveil vous entend de loin, et Nexus se fait entendre sur iPhone

- **Le mot d'éveil à votre voix se déclenche enfin à distance** : l'enregistrement se fait près de l'écran, mais on parle ensuite depuis l'autre bout de la pièce, et l'écho de la pièce changeait assez la voix pour rester sous le seuil. L'enregistrement fabrique maintenant aussi des versions « de loin » de chaque prise (réverbération, voix plus faible, bruit de fond), et le seuil se règle sur elles. **Recréez votre mot** (Plus → Sur cet écran → Mot d'éveil → « + Créer un mot avec ma voix… ») : un mot créé en 0.38.0 l'indique dans ses réglages.
- **« Ce que l'écran entend »** : une barre en direct dans les réglages du mot. Dites le mot, elle doit atteindre « Reconnu » ; sinon, passez la sensibilité sur « Sensible ».
- **iPhone : la réponse de Nexus était inaudible** : tant que l'écran gardait le micro ouvert pour écouter le mot, l'iPhone jouait le son tout bas, dans l'écouteur. L'écran lâche maintenant le micro pendant que Nexus parle et demande le haut-parleur, puis reprend l'écoute.

## 0.38.0 — Un mot d'éveil à votre voix, qui apprend tout seul

- **Créer un mot avec sa voix** : Plus → Sur cet écran → Mot d'éveil → « + Créer un mot avec ma voix… » (administrateur). On tape le nom (« Nexus », « Maison », n'importe quelle langue), on le dit cinq fois, on lit deux phrases ordinaires : en quelques secondes le mot est prêt et proposé à tous les écrans. Plus besoin de Colab.
- **Comment il reconnaît le mot** : l'écran compare ce qu'il entend aux empreintes de votre voix, et un petit « décideur » entraîné par Home Assistant confirme. Il est entraîné contre des heures de conversations génériques (jeu openWakeWord/DiPCo, livré avec l'intégration) et contre vos deux phrases, pour ne pas se réveiller quand vous parlez normalement.
- **Il apprend en arrière-plan** : en écoutant, l'écran garde de temps en temps l'empreinte d'un son de la maison (télé, conversations) ; chaque nuit à 3 h 21, Home Assistant réentraîne le mot avec. Quand Nexus se réveille par erreur, fermez-le aussitôt : ce son est appris dans la minute et ne le réveillera plus. Quand une vraie demande suit le mot, l'exemple est gardé aussi.
- **Rien n'est enregistré en son** : seules des empreintes (96 nombres toutes les 80 ms, impossibles à réécouter) sont envoyées à Home Assistant et gardées dans ses sauvegardes. L'apprentissage se coupe par écran (« Apprendre en arrière-plan »).
- **Sensibilité** réglable par écran (Sensible, Normale, Stricte). Limite connue : un mot très proche à l'oreille (« Lexus » pour « Nexus ») peut le réveiller au début ; fermer Nexus le lui apprend.
- Les mots .onnx entraînés sur Colab et « Hey Jarvis » marchent comme avant.

## 0.37.0 — Nexus répond à son nom (phase 3)

- **Mot d'éveil** : un écran peut écouter un mot (Plus → Sur cet écran → Mot d'éveil). Dès qu'il l'entend, un petit son, l'orbe s'ouvre et Nexus écoute la demande, sans toucher l'écran. Il enchaîne jusqu'à trois demandes de suite, puis se referme seul dans le silence.
- **Tout se passe sur l'écran** : le mot est reconnu dans la page par openWakeWord (modèles ONNX en WebAssembly). Aucun son ne quitte l'appareil tant que le mot n'est pas entendu ; ensuite c'est le parcours habituel (Whisper, Nexus).
- **« Hey Jarvis » prêt à l'emploi**, et **votre propre mot** : un modèle entraîné pour la maison (« Nexus », avec le carnet d'entraînement de Home Assistant) s'ajoute en .onnx depuis le même menu, par un administrateur ; il est gardé par Home Assistant (sauvegardes comprises) et proposé à tous les écrans.
- L'orbe de l'en-tête porte un anneau quand l'écran écoute. Il faut que la page soit ouverte et l'écran allumé (une tablette murale, par exemple) ; sur téléphone et tablette, un premier toucher de l'écran autorise le micro. L'écran de veille se lève quand le mot est entendu.

## 0.36.0 — Nexus apprend vos demandes récurrentes

- **Nexus apprend** : quand l'IA a résolu une phrase (« mode cinéma », « donne-moi la température du salon ») et que tout a marché, Nexus la retient. La fois suivante, il la traite à la maison : une action est rejouée telle quelle, sans l'IA, avec la même réponse ; une question relit les valeurs du moment et l'IA ne fait que formuler la phrase, avec une requête de quelques centaines de jetons au lieu de plusieurs milliers.
- Peu importe la ponctuation, les majuscules, les accents ou un « s'il te plaît » : la phrase est reconnue.
- **Jamais pour ce qui est sensible** : rien n'est appris pour une serrure, une alarme, une porte de garage ou un portail, ni pour une demande conditionnelle (« s'il fait froid, allume le chauffage ») ou une suite de conversation (« et dans la cuisine ? »). Si une action apprise ne marche plus (appareil renommé, supprimé), Nexus l'oublie et redemande à l'IA.
- Jusqu'à 200 phrases, les moins utilisées partent d'abord. Le nombre de phrases apprises s'affiche dans les attributs de l'entité Nexus. Option « Apprendre les demandes récurrentes » dans l'intégration : la désactiver efface tout ce qui a été appris.
- **Requêtes plus légères** : la liste des appareils envoyée à l'IA est regroupée par pièce, environ trois fois moins de jetons qu'avant, et Nexus lit les états en filtrant par pièce ou appareil. Le quota gratuit par minute dure bien plus longtemps.

## 0.35.3 — Nexus trouve les outils de Home Assistant 2026.10

- **Correction** : depuis Home Assistant 2026.10, chaque outil porte le nom de son intégration (« intent__HassTurnOff »). L'IA appelait l'ancien nom (« HassTurnOff ») et Groq refusait la demande : « attempted to call tool 'HassTurnOff' which was not in request.tools ». MP Nexus propose maintenant les outils sous leur nom court et retrouve le vrai nom au moment d'agir.
- Si le fournisseur refuse malgré tout un appel d'outil mal formé, Nexus réessaie une fois avant d'afficher l'erreur.

## 0.35.2 — Nexus tient dans le quota gratuit

- **Plus de faux « quota atteint »** : quand l'IA avait déjà agi (la lumière s'éteignait bien) mais que le quota par minute de Groq bloquait sa phrase de confirmation, Nexus affichait une erreur. Il attend maintenant quelques secondes que le quota se libère, et s'il ne peut toujours pas, il confirme lui-même : « C'est fait : Cuisine. »
- **Les ordres polis restent à la maison** : « Éteins la cuisine s'il te plaît », « Nexus, allume le salon stp » sont reconnus par Home Assistant sans passer par l'IA, comme « Éteins la cuisine ». Plus rapide, et rien ne quitte la maison.
- **Moins de jetons par demande** : le modèle par défaut réfléchit brièvement et ses réponses sont plus courtes, ce qui laisse plus de place dans le quota gratuit par minute.
- Quand c'est le quota **du jour** qui est atteint, Nexus le dit : les commandes simples marchent toujours, le reste revient le lendemain.

## 0.35.1 — Nexus dit ce qui ne va pas, et suit Home Assistant 2026.10

- **Correction** : sur les Home Assistant récents (2026.10 et au-delà), Nexus répondait « Nexus ne répond pas » dès qu'une demande passait par l'IA. Home Assistant a changé la façon dont un outil rend son résultat et dont ses paramètres sont décrits ; MP Nexus accepte maintenant les deux formes, l'ancienne comme la nouvelle.
- **Le vrai message s'affiche** : quand quelque chose échoue (clé refusée, quota atteint, service injoignable), Nexus l'écrit à l'écran au lieu du message générique. Toute autre erreur est nommée, avec le détail dans le journal de Home Assistant.

## 0.35.0 — Nexus parle : l’orbe vocale (phase 2)

- **Orbe Nexus** dans l’en-tête de chaque page : on la touche, on parle, Nexus agit puis répond à voix haute. Pas besoin d’appuyer pour finir : il s’arrête seul après une courte pause (20 secondes au plus), ou dès qu’on retouche l’orbe.
- **On peut l’interrompre** : toucher l’orbe pendant qu’il parle le coupe et il écoute aussitôt. La conversation continue (« et dans la cuisine ? ») tant que la fenêtre reste ouverte.
- **Transcription par Whisper (Groq)**, avec la même clé que l’assistant : elle marche aussi sur iPhone, iPad et Firefox, où la dictée du navigateur manque. L’enregistrement passe par Home Assistant ; la clé ne quitte jamais le serveur. Sans clé, la dictée du navigateur prend le relais quand il en a une.
- **Voix de Nexus réglable par écran** (Plus → Sur cet écran) : la voix de l’appareil (gratuite, souvent hors ligne), une voix de Home Assistant (Piper, Home Assistant Cloud…) ou muette.
- Le micro de la recherche ouvre la même orbe. Les animations respectent le réglage « réduire les animations ».

## 0.34.0 — Nexus, l’assistant de MP Nexus (phase 1 : le cerveau)

- **Nouvel assistant « Nexus »** installé par l’intégration comme agent de conversation Home Assistant. Il répond dans la recherche de MP Nexus, mais aussi partout où Home Assistant propose un assistant (application, satellites vocaux, pipelines Assist) : il suffit de choisir « Nexus » comme agent de conversation.
- **D’abord à la maison** : les ordres simples que Home Assistant comprend seul (« allume le salon », « volet de la chambre à 50 % ») sont traités localement, sans IA, et rien ne quitte la maison.
- **Puis l’IA, au choix** : pour le reste (« mode cinéma », « qui est à la maison ? », « il fait froid dans le bureau »), Nexus interroge un modèle de langage, Groq par défaut (offre gratuite, clé à créer sur console.groq.com). Le modèle agit avec les outils Assist de Home Assistant, uniquement sur les appareils exposés à Assist, et avec les droits de la personne qui parle. Nexus sait aussi qui est à la maison.
- **Suivi de conversation** : « et dans la cuisine ? » reprend la demande précédente tant que la recherche reste ouverte.
- **Ce que Nexus a touché** s’affiche sous sa réponse : un bouton par appareil, avec sa pièce, qui ouvre sa fiche.
- **Réglages** dans les options de l’intégration MP Nexus : clé IA, modèle (openai/gpt-oss-120b par défaut, le modèle de production de Groq qui sait utiliser des outils ; openai/gpt-oss-20b est plus rapide) et adresse du service (tout service compatible OpenAI). Sans clé, les ordres simples marchent toujours et Nexus explique quoi faire pour le reste. La clé n’apparaît jamais dans les messages d’erreur.
- Avant de déverrouiller une serrure, désarmer une alarme ou ouvrir un portail, Nexus demande une confirmation. Home Assistant n’expose d’ailleurs pas ces appareils à Assist par défaut.

## 0.33.1 — L’apparence et les couleurs du plan s’appliquent partout sans recharger

- **Correction** : un changement d’apparence ou de couleurs du plan fait dans Plus n’apparaissait sur l’Accueil (et les autres pages) qu’après avoir rechargé la page. Home Assistant garde chaque page ouverte en mémoire ; chacune reçoit maintenant aussitôt le nouveau style, y compris une page revenue à l’écran plus tard et un autre onglet du même appareil. Après un enregistrement pour toute la maison, les pages reprennent le style enregistré, et non plus celui du chargement.
- **Bouton « Enregistrer et recharger »** en bas d’Apparence et de Personnaliser pour cet écran. Les choix sont gardés au fur et à mesure ; le bouton le confirme et recharge le tableau de bord. « Enregistrer pour la maison » recharge aussi la page une fois l’enregistrement fait.
- Test navigateur : une palette choisie dans Personnaliser atteint une page d’accueil gardée de côté, puis le bouton recharge avec le choix conservé.

## 0.33.0 — Chaque télécommande reprend la disposition de l’application de sa marque

- **Reculer et Avancer bien visibles** : une barre de lecture, juste sous le pad, avec un grand bouton lecture/pause au centre. Sur Apple TV et Kodi, ce sont des sauts de 10 secondes (−10 s / +10 s), comme dans la télécommande de l’iPhone. Sur les autres marques, ce sont le retour et l’avance rapides du téléviseur. Si la marque n’a pas ces touches, le lecteur saute de 10 secondes quand Home Assistant le permet.
- **Une disposition par marque**, inspirée de son application mobile officielle. Le pad et le trackpad sont communs à toutes.
  - Apple TV : Menu et Centre de contrôle en haut, grandes touches Retour et Accueil sous le pad, pas de touches Chaîne.
  - Google TV : Source et Réglages en haut, puis Retour, Accueil et une touche Assistant aux couleurs Google.
  - Samsung : Source et Guide TV en haut, Retour, Accueil et Quitter sous le pad.
  - LG : Réglages et Guide TV, puis Retour, Accueil et Info.
  - Sony : Source et Options, puis Retour, Accueil et Guide TV.
  - Panasonic : Source et Applis, puis Retour, Accueil et Menu.
  - Philips : Source et Ambilight, puis Retour, Accueil et Options.
  - Roku : Retour et Accueil en haut, Revoir et Options (✱) sous le pad, pas de touches Chaîne.
  - Kodi : Menu et Info en haut, Retour et Accueil sous le pad.
  - Les autres touches de la marque restent dans la grille du bas.
- Retour et avance rapides ajoutés pour Google TV, Samsung, Panasonic et Philips. Nouvelles icônes −10 s / +10 s et retour/avance rapides.
- Vérification locale : captures sur téléphone pour Apple TV, TCL Google TV, TCL Roku, Samsung, LG, Sony, Panasonic et Philips. Test navigateur du saut de 10 secondes Apple TV sous le pad et tests unitaires des nouvelles touches.

## 0.32.0 — Une icône TV pour la barre de son, et les lecteurs de l’accueil ouvrent le Multimédia

- **Icône TV dédiée** : quand une barre de son (Sonos Arc, Beam, Ray…) joue le son de la télévision (source TV, HDMI ou (e)ARC), la carte du panneau « En ce moment » et la pochette de la page Multimédia montrent un écran de télévision lumineux au lieu du dégradé générique. Même visuel pour un téléviseur allumé qui ne fournit pas d’image.
- **Toucher un lecteur ouvre la page Multimédia sur ce lecteur**, onglet Lecture. Les boutons Pause et Suivant de la carte agissent toujours sans changer de page. La carte s’éclaire au survol et s’ouvre aussi au clavier (Entrée ou Espace).
- Le lecteur choisi dans le Multimédia est gardé tant que le tableau de bord reste ouvert.
- Tests : reconnaissance de la source TV (unitaire) et test navigateur de la démo (`?sonos-tv`) : écran TV sur l’accueil et dans le Multimédia, boutons sans navigation, lien vers le bon lecteur. Pas d’essai sur une installation Home Assistant réelle.

## 0.31.0 — Personnaliser les couleurs du plan, masquer des lecteurs et plus

- **Nouveau panneau Plus → Personnaliser**, pour cet écran ou pour toute la maison (administrateur, avec Enregistrer/Annuler comme l’Apparence).
- **Couleurs du plan 3D au choix** : cinq palettes en un toucher (Classique, Accent qui reprend la couleur d’accentuation, Néon, Pastel, Chaleureux), puis chaque couleur réglable en touchant sa pastille : lumière allumée, pièce choisie, pièces au repos, halo sous la maison, porte ou fenêtre ouverte, volets ouverts, média en lecture, machine en cours, et les quatre paliers de température (< 18, 18–21, 21–24, ≥ 24 °C). Curseur **Intensité des halos** de 30 à 180 %. Les légendes du plan et les températures affichées sur les pièces prennent les mêmes couleurs. Bouton « Couleurs d’origine ».
- **Masquer des appareils** : lecteurs multimédia (ouverts en premier), lumières, volets et portails, climat, prises et interrupteurs, avec recherche. Un appareil masqué n’est plus affiché ni compté nulle part dans MP Nexus v2 : liste des lecteurs et pièces du multimédia (Music Assistant compris), « En ce moment », résumé de l’accueil, halos et télévisions/enceintes du plan, pages des pièces, recherche, alertes du climat. « Tout réafficher » annule d’un coup.
- **Calques du plan** : Climat, Ouvrants, Audio-vidéo et Buanderie peuvent être retirés des boutons du plan ; Lumières reste toujours proposé.
- **Accueil** : le résumé (pastilles lumières, température, ouvertures, lecture), les scènes et l’horloge se masquent séparément.
- Les nouveaux réglages sont validés par le schéma du projet (Home Assistant refuse une couleur ou un calque invalide) et nettoyés sur chaque écran. Tests unitaires : palettes, halos colorés, intensité, plan sans les appareils masqués, validation. Vérification visuelle locale dans la démo sur ordinateur et téléphone ; pas d’essai sur une installation Home Assistant réelle.

## 0.30.1 — Des touches de télécommande plus belles et plus faciles à toucher

- **Une vraie télécommande** : toutes les touches sont regroupées dans un corps centré, aux proportions d’une télécommande, sur téléphone, tablette et ordinateur. En haut, une rangée de touches rondes : Alimentation (en rouge), Retour, Accueil et Menu, avec leur nom écrit dessous.
- **Pavé directionnel redessiné**, plus grand, avec relief, anneau intérieur et bouton OK en relief. La direction touchée s’éclaire de la couleur d’accent. Le trackpad garde la même place.
- **Volume et chaînes** en grandes bascules de 52 px. Son coupé et lecture/pause sont au centre ; la touche du son devient jaune quand le son est coupé.
- Pavé numérique et clavier dans un sélecteur à deux positions. Chiffres en touches rondes de 64 px, disposés comme sur un téléphone. Touches de couleur lumineuses, applications en tuiles avec leur logo (Prime Video compris), raccourcis de la marque en grille de touches rondes avec leur nom.
- Les touches s’enfoncent légèrement au toucher. Sur les téléphones qui le permettent, une courte vibration confirme l’appui. L’animation est coupée quand le système demande moins de mouvements. Toutes les zones tactiles font au moins 50 px.
- Vérification locale : captures sur téléphone, tablette et ordinateur pour Apple TV, TCL Google TV, Samsung, LG, Sony et Panasonic, sans défilement horizontal, et tests navigateur de la télécommande.

## 0.30.0 — Une télécommande adaptée à chaque marque de téléviseur

- **Marque et système reconnus automatiquement** à partir de l’intégration Home Assistant du téléviseur et du fabricant inscrit dans le registre des appareils : Apple TV, Google TV / Android TV (TCL, Sony, Philips, Hisense, Xiaomi, NVIDIA…), Fire TV, Samsung Tizen, LG webOS, Sony Bravia, Panasonic Viera, Philips, Roku et Kodi. Un badge en haut de la télécommande indique la marque et le système détectés.
- **Commun à tous** : les flèches et OK, le trackpad (glisser pour naviguer, toucher pour OK), Retour, Accueil, Menu, le volume, les chaînes, le son coupé, lecture/pause et l’alimentation.
- **Touches propres à chaque marque**, affichées seulement quand l’intégration sait les envoyer : Source, Guide TV, Info, Réglages, Applis, Options, Rechercher, Assistant vocal, Sous-titres, Quitter, Revoir, Reculer/Avancer, Centre de contrôle (Apple TV), Ambilight (Philips), touches de couleur et pavé numérique « 123 ». Raccourcis Netflix, YouTube et Prime Video sur Google TV, LG, Sony et Panasonic.
- **Nouvelles intégrations** : Panasonic Viera (`panasonic_viera`) et Kodi ont désormais des flèches, OK et le trackpad.
- **Clavier** pour écrire sur le téléviseur (recherche, identifiants, titres) : Google TV / Android TV (`text:` du Android TV Remote), Android TV et Fire TV par ADB, LG webOS (clavier à l’écran), Apple TV (`apple_tv.append_keyboard_text`, avec Effacer) et Kodi. Sur Roku, le texte lance directement la recherche. Le bouton Clavier n’apparaît pas pour les marques dont l’intégration ne permet pas la saisie (Samsung, Sony Bravia, Panasonic, Philips). Le clavier reste caché tant qu’on ne le demande pas ; il s’ouvre tout seul, prêt à écrire, quand le téléviseur attend du texte (capteur « clavier actif » de l’Apple TV) et se referme d’un geste. Les invités en lecture seule ne peuvent rien envoyer.
- La démo accepte `?tv=<intégration>:<fabricant>` (par exemple `?tv=samsungtv:Samsung`) pour voir la télécommande de chaque marque. Tests unitaires des commandes de chaque marque, de la détection et du clavier ; test navigateur sur téléphone (badge, pavé numérique, envoi de texte, absence de clavier sur Samsung). Une installation Home Assistant réelle n’a pas été utilisée pour ce travail.

## 0.29.1 — Le popup des pièces adopte le style Alertes et Recherche

- Le bouton d’ambiance à côté du nom d’une pièce sur le plan 3D ouvre une vraie fenêtre de verre, au-dessus de l’interface, avec la même largeur, la même matière, les mêmes bordures et les mêmes arrondis que Recherche. Sur téléphone, elle s’ouvre en panneau en bas de l’écran ; elle n’est plus limitée ni coupée par le cadre du plan.
- En-tête avec le nom de la pièce, titre, icône et bouton de fermeture ; équipements présentés dans une liste de cartes cohérente avec les autres popups. Teinte, accentuation, flou et ombres suivent les réglages d’apparence. Les couleurs de fonctionnement du chauffage et de la climatisation restent distinctes.
- Recherche et défilement des longues listes dans le corps du panneau, avec fermeture toujours accessible. Le clic en dehors et Échap ferment la fenêtre et rendent le focus au bouton d’origine. Les commandes détaillées d’un appareil reviennent à la liste ; Échap ne ferme plus le plan en plein écran derrière une fenêtre native.
- Vérification navigateur locale sur téléphone, tablette et ordinateur : comparaison de la matière et des dimensions avec Recherche, ouverture des commandes et retour, fermeture et focus, recherche dans une longue liste, couleurs du climat.

## 0.29.0 — Les scènes se créent et se modifient entièrement dans MP Nexus

- **Gestionnaire intégré** depuis l’accueil (« Gérer les scènes ») et Plus → Scènes. Le lien vers l’éditeur Home Assistant est remplacé par un parcours tactile en trois étapes : nom et icône, choix des appareils, réglages. Galerie de 25 icônes avec aperçu du bouton ; recherche des scènes et des équipements, filtre par pièce, sélection groupée, duplication et suppression confirmée.
- **Réglages adaptés aux capacités des appareils** : marche/arrêt, luminosité et curseur, choix explicite du blanc ou de la couleur, effets lumineux, position et inclinaison des volets, mode et consigne du thermostat, préréglages et ventilation, état/source/volume du lecteur, ventilateurs, humidificateurs et sélecteurs/réglages numériques. Les valeurs non modifiées restent intactes et les capteurs ne sont pas proposés comme commandes.
- **Brouillon sans action implicite** : choisir et modifier ne commande rien. « Reprendre les états actuels » capture les réglages. « Essayer » demande une confirmation puis commande réellement les appareils ; un bouton permet de rétablir les réglages d’avant. Abandonner un brouillon essayé rétablit ces réglages. Une erreur de connexion ou un conflit entre deux écrans garde le brouillon ; une copie permet de conserver ses changements.
- **Scènes existantes** : leur fonctionnement d’origine est conservé. MP Nexus peut créer un bouton personnalisé lié à la scène, avec un autre nom et une autre icône, ou une ambiance indépendante dont l’utilisateur choisit les appareils et les réglages. La personnalisation masque le bouton d’origine uniquement dans MP Nexus ; sa suppression le fait réapparaître.
- **Sauvegarde durable sur l’installation**, partagée par les écrans, avec révisions et écritures sérialisées. Les scènes créées sont de vraies entités `scene` de l’intégration : elles se lancent aussi depuis les routines et les autres commandes de la maison. Une scène jamais lancée est immédiatement proposée, sans être confondue avec un équipement indisponible.
- **Comptes de la maison** : un membre autorisé à commander les appareils peut créer et modifier les scènes sans être administrateur. Les droits sont vérifiés côté serveur pour chaque appareil avant toute action ; un compte en lecture seule n’obtient aucune commande d’édition. Le stockage conserve uniquement les états et attributs utiles, jamais une liste arbitraire de services ou des attributs privés.
- Vérification locale : tests du contrat et des véritables corps des handlers Python isolés, validations TypeScript et traductions, parcours Playwright sur téléphone et ordinateur (création, persistance, modification, suppression, essai/restauration, scènes existantes, droits, conflits, couleurs et commandes multi-appareils). Les contrôles navigateur utilisent la simulation locale ; une installation Home Assistant réelle n’a pas été redémarrée pour ce travail.

## 0.28.1 — Apparence cohérente sur les pages et les commandes

- Centralisation des couleurs et de la matière pour MP Nexus v2, le dashboard classique, Nexus Studio et les cartes autonomes. L'accent, la teinte, l'opacité, le flou, les bordures et les arrondis sont transmis aux commandes et aux fenêtres de détail.
- La force des bordures configurée dans Studio s'applique aussi à v2. Les fonds des commandes, les panneaux de dialogue et les contrôles du plan suivent la teinte choisie ; les coins des boutons et des cartes suivent les arrondis en gardant leurs proportions et les éléments circulaires.
- Les boutons principaux, les commandes vocales, les contours du focus clavier et les sélections du Studio utilisent la couleur d'accentuation choisie. Les libellés des boutons principaux passent au texte clair ou sombre selon la luminosité de l'accent.
- Le réglage « Effets animés » désactive également les animations CSS de v2 et des cartes classiques. Les couleurs métier (lumière allumée, chauffage, froid, alertes, marques musicales) restent reconnaissables.
- Vérifications : contraste des accents clairs et sombres et cohérence des variables (Vitest) ; navigation entre les six pages v2 sur téléphone et ordinateur, modification puis conservation de l'accent après rechargement, transmission du verre et des bordures à la fenêtre d'une carte autonome (Playwright).
- Limite de validation : neuf scénarios historiques Playwright du plan restent en échec (sélection dans la liste, anciens contrôles Gemini et anciennes lectures sur les marqueurs). Ces mêmes échecs sont reproduits sur la version 0.28.0 sans les modifications d'apparence.

## 0.28.0 — Écran de veille animé : diaporama et plan qui tourne

- **Diaporama photo** (Plus → Écran de veille → Photos) : les photos défilent l'une après l'autre au lieu d'une seule image fixe. On choisit lesquelles (« Toutes les photos », « Mes photos » importées dans Apparence, ou « La bibliothèque » des 13 fonds MP Nexus) et le rythme (8 s, 15 s, 30 s, 1 min ou 5 min). Sans photo importée, « Mes photos » montre la bibliothèque.
- **Effets de transition** : fondu, glissement, zoom, flou, balayage, cercle, ou « Au hasard » qui en tire un nouveau à chaque photo, jamais deux fois le même de suite. Chaque photo garde aussi sa lente dérive (Ken Burns), dans un sens puis dans l'autre. Avec « Effets animés » coupé dans Apparence, ou si l'appareil demande moins d'animations, les photos passent en simple fondu.
- **Plan 3D qui tourne** : la maison tourne lentement sur elle-même pendant la veille. Vitesse lente (un tour en 2 min), normale (1 min), rapide (30 s), ou arrêtée.
- **Calques à tour de rôle** : le plan passe d'un calque à l'autre (lumières, climat, ouvrants, médias, buanderie, selon ce que la maison propose), toutes les 10 s, 20 s, 30 s ou 1 min. Le nom du calque s'affiche sous le plan. Le calque choisi sur les pages n'est pas modifié.
- Réglages enregistrés pour cet écran, comme le reste de l'écran de veille. Les réglages déjà enregistrés sont conservés.
- Tests : réglages lus et corrigés, transitions tirées sans répétition, cadence (Vitest). Diaporama qui change de photo avec la transition choisie, plan qui tourne et change de calque (Playwright).

## 0.27.2 — Écran de veille « Plan 3D » sur tous les écrans

- Veille « Plan 3D » : l'horloge et les widgets ne chevauchent plus le plan sur une tablette en paysage. Sur un téléphone ou une tablette en portrait, les widgets passent sur deux colonnes en haut, et le plan se place en dessous au lieu d'être coincé derrière eux.
- L'icône météo suit le temps (pluie, neige, nuit claire, vent) sur l'accueil, dans « Extérieur » et sur l'écran de veille, au lieu d'un soleil fixe.
- Le manifeste déclare `hassio` dans `after_dependencies`. Il est utilisé par l'activation de Music Assistant depuis la 0.26.0, et le contrôle hassfest l'exige. Rien ne change sur une installation sans Superviseur.
- Tests : l'écran de veille avec ses cinq widgets est vérifié sur ordinateur, tablette (paysage et portrait) et téléphone : taille des widgets, et plan à côté ou en dessous (Playwright).

## 0.27.1 — Écran de veille réparé

- Les vignettes de l'écran de veille (météo, minuteur, musique, alertes, qui est là) s'affichent de nouveau en entier. Depuis 0.27.0, les pastilles de couleur d'accentuation du panneau Apparence utilisaient le même nom de style et les réduisaient à de petits ronds de 34 px, où le texte se chevauchait. Les pastilles ont maintenant leur propre style (`swatch`).
- Mode Horloge : les vignettes ont toutes la même largeur et sont centrées sous l'heure, au lieu de largeurs inégales qui coupaient « À la maison » sur deux lignes.
- Test : une même classe ne peut plus être définie deux fois avec des propriétés qui se contredisent dans les styles de MP Nexus v2 (Vitest).

## 0.27.0 — Personnaliser l'apparence : fonds d'écran, couleur d'accent et ambiances

- Nouveau panneau **Plus → Apparence** dans MP Nexus v2, avec un aperçu en direct sur tout l'écran.
- **Ambiances** : neuf looks complets en une touche (Nuit bleue, Aurore, Coucher de soleil, Forêt, Désert, Minuit, Lagon, Loft, OLED). Chacun règle ensemble le fond, l'accent, la teinte et l'opacité du verre, l'assombrissement et la typographie.
- **Bibliothèque de fonds d'écran** : treize images livrées avec MP Nexus. Il y a la villa d'origine, le loft, le yacht et dix fonds créés pour MP Nexus : aurore boréale, crépuscule, océan, forêt, dunes, nuit étoilée, brume, lagon, graphite, ambre. Elles sont servies par le bundle de l'intégration, sans fichier à copier dans `/local`.
- **Importer une photo** (administrateurs) depuis le téléphone, la tablette ou l'ordinateur. Le navigateur la réduit à 2560 px en WebP (ou JPEG sur Safari) avant l'envoi. Home Assistant la garde dans son stockage privé (`.storage/mp_glass_wallpapers`, inclus dans ses sauvegardes) et ne la sert qu'aux utilisateurs connectés. On peut garder 24 photos au plus, et les supprimer depuis la galerie.
- **Fond de nuit** : un second fond peut remplacer celui du jour du coucher au lever du soleil (`sun.sun`, ou de 21 h à 7 h sans lui).
- **Couleur d'accentuation** : dix teintes prêtes, un sélecteur libre, et « Assortir au fond ». Pour un fond de la bibliothèque, ce bouton reprend l'accent prévu pour lui. Pour une photo, il prend la couleur vive la plus présente dans l'image.
- **Verre et texte** : opacité, flou, arrondis, teinte du verre, typographie (élégante, moderne, douce) et effets animés. Pour le fond : cadrage, assombrissement et flou.
- **Cet écran ou toute la maison** : chaque écran peut garder son propre look (enregistré dans le navigateur). Par exemple, la tablette de la cuisine peut avoir un autre fond que le salon. Un administrateur peut aussi enregistrer le look pour toute la maison. « Reprendre le style de la maison » efface les réglages propres à un écran.
- Studio → Arrière-plan : même galerie et même import. Un chemin `/local/…` reste possible.
- Le modèle partagé (Plus → Sauvegarde & partage) garde un fond de la bibliothèque, mais jamais une photo importée.
- MP Nexus v1 affiche aussi le fond choisi.
- Projet : nouveaux champs `appearance.wallpaper` et `appearance.nightWallpaper` (nom d'un fond de la bibliothèque, ou identifiant d'une photo importée). Nouvelles routes authentifiées `/api/mp_glass/wallpaper` et commandes `mp_glass/wallpaper/list|delete`.
- Tests : stockage, liste et suppression des photos, contrat du projet (Python), choix du fond jour et nuit, réglages d'écran, couleur tirée d'une image et modèle sans photo privée (Vitest).

## 0.26.2 — Pochettes de la bibliothèque musicale

- Les pochettes de « Ma bibliothèque », de la recherche et de la file s'affichent. Elles sont servies par la route authentifiée MP Nexus `/api/mp_glass/music/artwork/…`, qu'une balise image ne peut pas appeler seule : MP Nexus les charge maintenant avec la session Home Assistant, comme les pochettes du proxy des lecteurs.
- Le cache des pochettes chargées ainsi passe de 48 à 240 images, pour qu'une bibliothèque entière reste affichée sans se vider en défilant.

## 0.26.1 — Bibliothèque et services Music Assistant fiables

- La bibliothèque et la recherche passent maintenant l'identifiant de l'entrée Music Assistant chargée, exigé par les actions officielles `get_library` et `search`. Sans lui, « Ma bibliothèque » restait vide et la recherche échouait (« Music Assistant is unavailable »), en particulier quand une ancienne entrée non chargée subsiste.
- « Mes services » réessaie automatiquement la connexion au moteur (jusqu'à trois fois, sur une nouvelle connexion) au lieu d'afficher « Les services de musique ne répondent pas » au premier aléa d'ouverture de la session.
- Les sources ajoutées d'office par Music Assistant (Ambient Sounds) n'apparaissent plus comme un service connecté.

## 0.26.0 — Connecter son service musical en quelques touches

- Multimédia → Pour vous propose désormais un bouton « Activer la musique » aux administrateurs. MP Nexus installe l'application Music Assistant par le Superviseur (en ajoutant son dépôt si besoin), la démarre, puis confirme lui-même la découverte de l'intégration Home Assistant. L'écran suit chaque étape et peut être quitté ; les enceintes Sonos, Google Cast, AirPlay et DLNA sont trouvées par le moteur lui-même.
- Une grille de services (Spotify, Deezer, Apple Music, Tidal, YouTube Music, Qobuz, SoundCloud, Plex, Radios) indique la façon réelle de se connecter : « 1 touche » pour une page de connexion officielle, « e-mail », « guidé » pour une clé à coller, « inclus » pour les radios.
- La connexion pilote les assistants de configuration de Music Assistant 2.10 et suivants depuis l'interface MP Nexus : page officielle du service ouverte par un bouton (aucun mot de passe ne transite par MP Nexus), formulaires rendus dans le style MP Nexus et dans la langue de l'utilisateur, attente et confirmation « Spotify est connecté ». Deezer affiche un guide en trois étapes pour sa clé ARL.
- Le moteur est joint comme le panneau officiel de Music Assistant, par une session d'ingress Home Assistant de l'administrateur : ni adresse, ni port, ni jeton à saisir ou à stocker. Les commandes d'installation sont réservées aux administrateurs côté serveur.
- « Mes services » liste les comptes connectés, signale une reconnexion nécessaire et la relance en une touche. « Ajouter » rouvre la grille.
- La recherche et la bibliothèque (« Ma bibliothèque ») sont proposées dès que la musique est prête, même depuis une enceinte vue par une autre intégration : MP Nexus joue alors sur l'enceinte Music Assistant du même nom et l'indique.
- Une installation sans Superviseur (Docker, Core) affiche un guide d'installation de Music Assistant ; MP Nexus reprend ensuite l'intégration automatiquement.
- Tests : états du moteur (Python), formulaires et services connectés (Vitest), parcours complet activation → Spotify → Deezer dans la démo (Playwright, `?v2&music`).

## 0.25.0 — Music Assistant zéro configuration

- MP Nexus utilise maintenant directement l'intégration Music Assistant officielle déjà configurée dans Home Assistant. L'adresse du serveur, le port 8095, le jeton longue durée et le second moteur à activer disparaissent entièrement du parcours.
- L'intégration actuelle `music_assistant` et l'ancien domaine `mass` sont détectés automatiquement. Bibliothèque, recherche, file et lancement des médias passent par les actions Home Assistant officielles avec la session et les droits de l'utilisateur.
- L'écran « Pour vous » confirme la liaison par un indicateur compact « Connecté automatiquement » et le nombre de lecteurs. Si l'intégration manque, un seul bouton conduit à son ajout dans Home Assistant.
- Les lecteurs Music Assistant de l'installation réelle, y compris les entités renommées, sont détectés par leur plateforme ou leurs attributs officiels. L'appel de file utilise le domaine réel de l'intégration au lieu de l'ancien domaine codé en dur.
- Les commandes Lecture, Lire ensuite, Ajouter et Vider ciblent directement l'entité choisie. Les anciens secrets Music Assistant éventuellement enregistrés dans les options MP Nexus sont supprimés automatiquement au chargement.
- Le proxy authentifié continue de servir les vraies pochettes renvoyées par Music Assistant, y compris celles issues des actions officielles Home Assistant, sans conserver de secret supplémentaire.

## 0.24.1 — Configuration Music Assistant toujours visible

- Le bloc « Moteur Music Assistant MP Nexus » apparaît maintenant dans Multimédia → Pour vous même lorsqu'aucune entité Music Assistant n'est encore installée dans Home Assistant. Il conduit directement aux options MP Nexus : les nouveautés de la 0.24 ne sont plus cachées derrière un lecteur déjà configuré.
- MP Nexus distingue explicitement l'add-on Music Assistant visible dans la barre latérale, l'intégration Home Assistant qui fournit les lecteurs, et son pont API qui fournit la bibliothèque, la file et les pochettes.
- La détection des lecteurs accepte aussi les attributs officiels `mass_player_type` et `active_queue`. Elle reste fiable lorsque le registre d'entités n'est pas encore disponible dans le navigateur ou lorsqu'une entité a été renommée.

## 0.24.0 — Music Assistant devient une application intégrée

- MP Nexus dispose désormais de son propre pont Music Assistant dans Home Assistant, inspiré du fonctionnement de Homeii Flow sans en reprendre le graphisme. La configuration accepte l'adresse directe du serveur et un jeton longue durée ; le jeton reste exclusivement côté Home Assistant et n'est jamais transmis au navigateur.
- « Pour vous » charge directement les albums, artistes, morceaux, playlists, radios et podcasts de Music Assistant. La recherche interroge aussi les fournisseurs connectés, avec repli sur l'action officielle Home Assistant lorsque le pont n'est pas configuré.
- Les vraies pochettes Music Assistant sont résolues depuis leurs métadonnées et servies par un proxy MP Nexus authentifié. Les URL et jetons du serveur restent invisibles dans le navigateur et dans les favoris locaux.
- Chaque contenu peut être lu immédiatement, placé ensuite ou ajouté en fin de file. L'onglet Lecture montre la file complète et permet de choisir un titre, le retirer ou vider la file ; le volume, la lecture et le multiroom continuent d'utiliser les entités officielles Music Assistant de Home Assistant.
- Les commandes du pont sont validées côté serveur et refusées aux invités MP Nexus en lecture seule. Les diagnostics n'exposent que l'état de configuration et la dernière classe d'erreur, jamais l'adresse ni le secret.
- Un guide `docs/MUSIC_ASSISTANT.md` explique l'activation. Les tests couvrent la normalisation des pochettes, le filtrage des URL, l'absence de secret dans les messages navigateur et les parcours multimédias tactiles existants.

## 0.23.2 — Music Assistant détecté et fond iPhone étendu

- L’intégration Music Assistant est maintenant reconnue sous son véritable domaine Home Assistant `mass` (avec compatibilité pour l’ancien alias). Ses lecteurs sont accessibles même s’ils ne figurent pas parmi les équipements visibles du dashboard. La recherche, le bouton Favoris, la file « À suivre » et le lien de configuration utilisent le bon domaine.
- « Pour vous » permet de choisir directement le lecteur musical. La pochette du titre en lecture y apparaît lorsqu’elle est fournie. Quand un dossier ne fournit aucune miniature, l’écran l’indique et invite à ouvrir un album ou à choisir Music Assistant ; les pochettes des éléments parcourus restent celles fournies par l’intégration.
- Sur iPhone, MP Nexus ne conserve plus le padding haut de la vue Home Assistant en mode kiosque et utilise la hauteur complète du WebView lorsque `visualViewport` retire seulement la zone de l’indicateur d’accueil. Les commandes conservent l’espace nécessaire autour des zones de sécurité ; une ouverture du clavier garde la hauteur visible.

## 0.23.1 — Vraies pochettes et logos, gestes isolés, affichage iPhone

- Les sources reconnues affichent désormais treize véritables logos SVG fournis avec MP Nexus (Spotify, Radio France, YouTube, YouTube Music, Netflix, Plex, Apple Music, Apple TV, Tidal, Deezer, Sonos, SoundCloud et AirPlay). La provenance et les conditions de distribution sont indiquées dans `docs/media-assets.md`; les sources inconnues gardent un repli lisible.
- Les pochettes réelles renvoyées par Home Assistant ou Music Assistant s’affichent en images dans Lecture, bibliothèque, recherche, favoris et À suivre, avec repli si une image manque ou échoue. Le logo du service reste distinct de la pochette. Pour les favoris provenant du proxy Home Assistant, le jeton est retiré avant stockage, puis l’image est chargée à la demande avec la session authentifiée.
- Le Trackpad arrête les événements tactiles, pointeur, clic et clavier dans sa surface pour empêcher qu’un geste soit interprété comme une navigation du tableau de bord. Un glissement envoie toujours une seule touche; le toucher court reste OK.
- La vue iPhone suit la hauteur réellement visible de l’application Home Assistant et ses rotations, sans imposer une hauteur minimale qui dépassait en paysage. Les marges respectent l’encoche. `docs/ios-fullscreen.md` explique le réglage kiosque natif nécessaire pour masquer aussi la barre d’état iOS.

## 0.23.0 — Multimédia enrichi et Trackpad

- MP Nexus v2 présente des repères visuels pour les sources audio/vidéo, les favoris locaux par utilisateur et écran, et les morceaux à suivre. Les raccourcis locaux gardent l’identifiant et le type Home Assistant nécessaires à la lecture, sans inclure les images ou identifiants URL qui contiennent des paramètres d’authentification.
- Music Assistant utilise l’intégration Home Assistant déjà configurée : recherche officielle dans le lecteur choisi, navigation de sa bibliothèque et bouton HA lié au lecteur pour ajouter le titre courant aux favoris. La file « À suivre » reste limitée au prochain titre, capacité fournie par `get_queue`; aucune réorganisation de file ni suppression de favoris MA n’est annoncée.
- Un switch « Trackpad » dans Télécommande échange le pavé directionnel avec une surface gestuelle; toucher court = OK, glissement = une direction. Le choix est mémorisé par utilisateur, écran et lecteur, et l’option est inactive si les routes de touches nécessaires ne sont pas exposées.
- Les commandes multimédias et gestes affichent les erreurs Home Assistant; les commandes sont bloquées pour un invité en lecture seule. Les réponses de recherche/bibliothèque/file devenues obsolètes sont ignorées.
- Les nouvelles chaînes sont traduites en anglais, russe, allemand et italien. La v1 et les configurations de projet existantes ne changent pas.

## 0.22.1 — Bande noire avec kiosk-mode

- La bande noire en haut en mode kiosque disparaît aussi quand la carte kiosk-mode (ou un module du même genre) est installée : sa règle gardait la place de la barre de Home Assistant au-dessus de la vue et l’emportait sur celle de MP Nexus.

## 0.22.0 — Plan 3D : pincer partout, Orbite et Main

- Le zoom en pinçant fonctionne n’importe où dans la fenêtre du plan 3D, même à côté de la maison. Sur ordinateur, le pincement du pavé tactile zoome lui aussi partout dans la fenêtre. Tourner ou déplacer la maison demande toujours de la toucher.
- Bande noire en haut en mode kiosque : corrigée aussi quand une ancienne copie de MP Glass est encore chargée comme ressource Lovelace (par exemple `mp-glass-r14.js` ou `mp-glass-bootstrap-r4.js`). Ces anciennes ressources ne servent plus : supprimez-les dans Paramètres → Tableaux de bord → ⋮ → Ressources.
- Deux nouveaux boutons dans la barre du plan : « Orbite » (par défaut, comme avant : un doigt tourne la maison, deux doigts la déplacent) et « Main » (un doigt ou le clic gauche déplace la maison, deux doigts ou le clic droit la tournent). Le choix est retenu sur chaque écran.

## 0.21.1 — Mode kiosque sans bande noire

- La bande noire en haut du tableau de bord disparaît : en mode kiosque, la place que Home Assistant gardait pour sa barre (cachée) est rendue à MP Nexus, qui remplit maintenant tout l’écran.

## 0.21.0 — Mode kiosque

- MP Nexus s’affiche toujours en plein écran, v1 comme v2 : plus de barre ni de menu latéral de Home Assistant sur le tableau de bord, y compris ses boutons (recherche, Assist, modifier). Le mode kiosque de Home Assistant est utilisé, avec un repli pour les versions qui ne le connaissent pas.
- Sur une tablette ou un téléphone, le navigateur passe en plein écran au premier toucher, et y revient après chaque sortie. Les navigateurs ne le permettent qu’après un toucher ; dans l’application Home Assistant ou une page ajoutée à l’écran d’accueil, c’est déjà plein écran.
- Les utilisateurs non administrateurs, invités compris, restent sur MP Nexus : toute autre page de Home Assistant (paramètres, historique, autre tableau de bord, adresse tapée à la main) les y ramène.
- Les administrateurs ne sont jamais bloqués : Plus → « Interface Home Assistant » (v2) ou Info (v1) rend la barre et le menu sur cet onglet, et « Revenir au mode kiosque » les retire.
- C’est une règle d’interface, pas une permission : ce qu’un utilisateur peut faire reste ce que Home Assistant lui permet (voir docs/SECURITY.md). Redémarrez Home Assistant après la mise à jour.

## 0.20.0 — MP Nexus v2 (aperçu), étape 5 : invités par lien et QR code

- Plus → Utilisateurs (administrateurs) : inviter une personne de façon permanente ou jusqu’à une date. Elle scanne le QR code ou ouvre le lien et arrive sur MP Nexus, connectée, sans mot de passe.
- Chaque invité est un vrai utilisateur Home Assistant, jamais administrateur. Il est en « Lecture seule » (il voit la maison et ne commande rien) ou « Peut commander », avec un avertissement : Home Assistant n’a pas de droits par appareil, donc un invité qui commande peut aussi ouvrir la serrure ou couper l’alarme. Les invités temporaires sont en lecture seule et limités au Wi-Fi de la maison par défaut.
- L’invitation ne sert qu’une fois et expire vite : 15 minutes pour un QR code, 24 heures pour un lien, jamais après la fin de l’accès. Seule son empreinte est enregistrée. Elle voyage après le « # » de l’adresse, que les navigateurs n’envoient jamais au serveur ni aux proxys.
- La liste montre où en est chaque invité : invitation en attente, connecté sur combien d’appareils, accès terminé. « Arrêter l’accès » le déconnecte partout ; un accès temporaire s’arrête seul à sa date, même après un redémarrage. Une notification Home Assistant signale chaque connexion par invitation.
- Repli : « Mot de passe » donne un nom d’utilisateur et un mot de passe générés, affichés une seule fois, pour la page de connexion habituelle de Home Assistant.
- L’écran prévient si un proxy ou un tunnel fait passer toutes les connexions pour locales : « Wi-Fi de la maison seulement » ne protège alors pas.
- Un invité voit son accès dans Plus (lecture seule, jusqu’à quand). Le tableau de bord MP Nexus doit être visible des utilisateurs non administrateurs dans Home Assistant.
- Détails de sécurité : docs/SECURITY.md.

## 0.19.0 — MP Nexus v2 (aperçu), étape 4 : Plus

- Plus est réorganisé en groupes : la maison (routines, énergie, extérieur, accès, historique), le confort (climat, ouvrants), les alertes et la recherche, puis ce qui est propre à cet écran.
- Routines « Si… alors… » : la liste des automatisations de Home Assistant avec leur interrupteur, et « Nouvelle » pour en créer une en trois choix. Quand (une porte ou fenêtre s’ouvre, le coucher du soleil, quelqu’un arrive, une heure), alors (couper le chauffage, allumer des lumières, fermer les volets, envoyer une notification, lancer une scène), dans quelles pièces. La phrase résume la routine avant de l’enregistrer. Elle devient une automatisation ordinaire de Home Assistant, modifiable ensuite dans Home Assistant (réservé aux administrateurs).
- Énergie : la puissance consommée en ce moment et l’énergie comptée, par capteur, avec un lien vers le tableau Énergie de Home Assistant.
- Extérieur & arrosage : la météo (traduite), le lever et le coucher du soleil, les vannes et zones d’arrosage avec leur interrupteur.
- Accès & caméras : les caméras, les serrures (Verrouiller, Déverrouiller), les portes de garage et portails (Ouvrir, Fermer) et l’alarme.
- Historique : ce qui s’est passé ces dernières 24 heures sur les appareils du tableau de bord et du plan.
- Sauvegarde & partage : exporter la configuration MP Nexus dans un fichier, la restaurer, ou la partager comme modèle sans données privées (ni appareils, ni zones, ni photos, ni nom de la maison).
- Écran de veille : photos, plan 3D ou horloge, avec l’heure, la météo, un minuteur, la musique, les alertes et qui est là. Il démarre après 1 à 30 minutes sans toucher l’écran, s’assombrit la nuit, et peut se réveiller à l’approche avec un capteur de présence. « Aperçu » le montre tout de suite. Réglé pour chaque écran.
- La météo est traduite partout (Ensoleillé, Nuageux, Pluie…), et l’état des vannes aussi.

## 0.18.0 — MP Nexus v2 (aperçu), étape 3 : qui est là, recherche, alertes, confort

- Qui est à la maison : les visages des personnes présentes dans l’en-tête de l’accueil, et sur grand écran « À la maison » avec chacun (présent ou absent) dans « En ce moment ». Se désactive dans Plus → Sur cet écran.
- Recherche : une loupe dans l’en-tête trouve les pièces, les appareils (avec leur interrupteur) et propose « Éteindre : pièce ». Sans accents ni majuscules nécessaires.
- Voix et Assist : le micro dicte la demande (dans les navigateurs qui le permettent) et l’envoie à Assist de Home Assistant ; une question tapée part avec Entrée. La réponse d’Assist s’affiche.
- Centre d’alertes : une cloche avec le nombre d’alertes à voir, regroupées en Alarmes (fumée, gaz, fuite…), Sécurité (portes et fenêtres ouvertes, serrures ouvertes), Maison (batteries faibles, chauffage ou clim en marche avec une fenêtre ouverte dans la pièce, avec « Couper ») et Infos (mises à jour). « Tout marquer comme lu » ; une alerte revient si l’événement se reproduit.
- Nuit silencieuse : de 23:00 à 7:00, seules les alarmes comptent ; un badge le rappelle sur l’accueil.
- Mode confort : texte plus grand et contraste renforcé.
- Ces choix sont propres à chaque écran : une tablette murale et un téléphone peuvent choisir différemment.

## 0.17.0 — MP Nexus v2 (aperçu), étape 2 : multimédia, climat et volets

- Multimédia en quatre onglets : Lecture, Pour vous, Pièces et Télécommande.
- Lecture : grande pochette, titre et artiste, progression avec les durées (toucher la barre pour avancer quand le lecteur le permet), aléatoire, répétition, volume avec coupure du son et mode sonore. « À suivre » s’affiche avec Music Assistant.
- Pour vous : les sources du lecteur (applis et entrées pour un téléviseur) et sa bibliothèque Home Assistant à parcourir (favoris, radios, listes de lecture), lancée d’un toucher.
- Pièces : tous les lecteurs avec leur volume ; « Jouer ensemble » regroupe les enceintes qui le permettent (Sonos, Music Assistant…) ; « Tout mettre en pause ». Le titre de la page indique les pièces qui jouent ensemble, par exemple « Salon + Cuisine ».
- Télécommande du téléviseur : pavé directionnel et OK, Retour, Accueil, Menu, volume, chaînes, lecture et marche/arrêt. Les touches fléchées passent par Apple TV, Android TV, Roku, Samsung, LG webOS, Philips et Sony.
- Climat : toucher un thermostat ouvre son panneau avec le cadran de consigne, les boutons − et +, la mesure de la pièce, les modes, la ventilation et les préréglages traduits. Sur iPhone, le plan zoome sur la pièce avec le calque Climat. Les thermostats à plage (minimum et maximum) sont pris en charge.
- Ouvrants : un panneau avec chaque volet, store et rideau pièce par pièce, une barre pour le régler, Ouvrir, Stop et Fermer, plus « Tout ouvrir », « Mi-ombre » et « Tout fermer ». Il s’ouvre depuis « Voir tout » sur une pièce, ou depuis Plus pour toute la maison.
- Sur tablette et ordinateur, le climat et les ouvrants s’ouvrent dans le panneau de droite à la place du plan, et la touche Échap les referme.

## 0.16.0 — MP Nexus v2 (aperçu), étape 1

- Nouvelle interface MP Nexus v2, à activer dans le Studio (Interface → v2, ou le sélecteur v1/v2 en haut du Studio). La v1 reste l’interface par défaut et on peut y revenir à tout moment ; réglages, plan et équipements sont communs aux deux versions.
- Une seule application sur tous les écrans : iPhone avec barre d’onglets en bas, tablette en portrait (page en haut, carte en dessous), tablette en paysage (rail à gauche, page et panneau côte à côte), ordinateur (onglets dans l’en-tête).
- Cinq onglets : Accueil, Lumières, Pièces, Multimédia et Plus.
- Le plan 3D au centre et sans fond laiteux : la maison flotte sur la photo, avec ses calques Lumières, Climat, Ouvrants et Médias. Sur tablette et ordinateur, le plan reste visible dans un panneau à droite de chaque page.
- Toucher une pièce du plan zoome dessus et ouvre sa carte (feuille en bas sur iPhone) avec ses équipements, « Tout éteindre » et « Ouvrir la pièce ».
- Plan 3D en plein écran, avec niveaux, zoom sur la pièce et carte flottante.
- Accueil : résumé (lumières allumées, température, ouvrants, lecture en cours), scènes Home Assistant, et sur grand écran « En ce moment » (lecture, chauffage ou climatisation en marche, ouvertures, météo).
- Lumières regroupées par pièce avec interrupteur de pièce et « Tout éteindre » ; Pièces avec badges d’état et filtre par niveau ; page de pièce avec zoom du plan, ouvrants (Ouvrir, Mi-ombre, Fermer) et « Quitter la pièce » ; Multimédia avec lecteur, volume, source et liste des lecteurs ; Plus avec langue, Studio, informations et autres équipements.
- Un toucher allume, éteint, ouvre ou lance ; un appui long ou le bouton « … » ouvre la fenêtre de détails MP Nexus.
- Traductions anglais, russe, allemand et italien.

## 0.15.22 — Drapeaux de langue sur le portail de démonstration

- Remplace le menu déroulant textuel des pages de connexion et de sélection par le sélecteur compact à drapeau déjà utilisé dans l’interface MP Nexus.
- Affiche les drapeaux français, britannique, allemand, italien et russe dans un menu accessible avec le nom natif de chaque langue.
- Conserve le choix de langue, avec fermeture du menu au clic extérieur et à la touche Échap.
- Vérifie les drapeaux et le changement de langue sur la connexion et la sélection des démos.

## 0.15.21 — Allemand, italien et langues du portail

- Ajoute un sélecteur de langue sur la connexion et le choix de démonstration : français, anglais, allemand, italien et russe.
- Suit la langue du navigateur au premier passage, conserve ensuite le choix localement, et traduit les messages d’identifiants incorrects.
- Traduit le tableau de bord, les fenêtres de détails d’équipement et les commandes courantes du plan 3D en allemand et en italien ; Home Assistant reconnaît ces langues et les affiche dans son menu.
- Les modules Studio et éditeur dont les textes ne disposent pas encore d’une traduction allemande ou italienne utilisent l’anglais.
- Vérifie les catalogues, les variantes singulier/pluriel, le portail et le menu de langue dans le navigateur.

## 0.15.20 — Mise en valeur d’ICM

- Renforce la présence d’ICM sur la page de connexion avec un logo agrandi, le nom complet « Integrated Components for Media » et une mention dédiée à l’intégration et au déploiement.
- Retire de cette page la mention de MP Programming, sans modifier l’identité MP Nexus ni le parcours de connexion.
- Vérifie le nouveau message, le formulaire et le chargement du logo dans le navigateur.

## 0.15.19 — Identité ICM sur la page de connexion

- Présente le logo ICM et précise que l’entreprise déploie l’interface de démonstration.
- Affiche explicitement que MP Nexus reste la propriété de MP Programming, sans déplacer la marque MP Nexus ni modifier le parcours de connexion.
- Sert le logo depuis les ressources publiques de la page d’accès afin qu’il soit visible avant l’authentification.
- Vérifie le rendu de la page d’accès, les deux identités de marque et le chargement du logo.

## 0.15.18 — Démonstration de bureaux enrichie

- Agrandit nettement l’étage de bureaux et le structure en onze espaces : direction, salles de réunion et de formation, open space, bureaux spécialisés, détente, archives et informatique.
- Étoffe le rez-de-chaussée avec l’accueil, une boutique, la réserve, un espace de pause, des sanitaires, un local de service et un quai de livraison.
- Ajoute 28 stores, volets roulants et un rideau métallique, répartis sur des ouvertures du plan avec des positions et inclinaisons de démonstration variées.
- Complète les pièces avec leurs éclairages, thermostats, capteurs et écrans de démonstration ; conserve le fond professionnel déjà créé.
- Vérifie les deux niveaux, la taille du plan, les ouvertures et le parcours bureau dans le navigateur.

## 0.15.17 — Fonds adaptés aux démos professionnelles et yacht

- Ajoute un fond photographique dédié au scénario Bureau & magasin, avec un intérieur professionnel contemporain.
- Ajoute un fond dédié au scénario Yacht, avec un salon nautique ouvert sur la mer.
- Limite ces fonds aux scénarios correspondants et conserve le fond habituel de la démo résidentielle.
- Vérifie dans le navigateur que chaque scénario charge son image et que les ressources sont disponibles.

## 0.15.16 — Équipements placés contre les cloisons

- Place le lave-linge et le sèche-linge superposé le long d’une cloison de la buanderie du yacht, avec leur façade tournée vers l’intérieur.
- Replace les téléviseurs des salons principal et panoramique près de leur cloison, au lieu du centre des pièces.
- Vérifie que machines et téléviseurs restent dans leur pièce et au contact visuel d’un mur dans le plan 3D.

## 0.15.15 — Rétablissement de l’interface originale de la démo

- Rétablit la démo yacht dans l’interface MP Nexus existante, avec sa navigation Accueil, Lumières, Pièces et Info, son fond, son plan 3D et ses panneaux d’équipements.
- Supprime la page Explorer 37 et son interface de plan aménagé, introduites en 0.15.14 ; le scénario ne remplace plus la vue commune par une page dédiée.
- Conserve uniquement les améliorations du plan : coque affinée, quatre ponts, coursive longitudinale, placement corrigé des hublots et noms nautiques anglais des pièces, niveaux et équipements.
- Rétablit la langue habituelle de l’interface et la présentation originale de la fiche yacht du portail, avec l’indication correcte des quatre ponts.
- Vérifie le retour de la navigation et du plan d’origine sur ordinateur et téléphone, ainsi que l’accès aux informations des pièces.

## 0.15.14 — Démonstration yacht Explorer 37

- Ajoute une présentation dédiée au yacht dans la démo : silhouette de profil, finitions marine et laiton, choix des quatre ponts et vue de plan aménagé affichée à l’ouverture.
- Dessine un aménagement original avec mobilier, lits, cuisine, tables et fauteuils, jacuzzi, moteurs et annexe ; les équipements et le mobilier restent contenus dans leur pièce et la coque.
- Affine les proportions à 37,5 × 8,1 m, organise une coursive longitudinale au pont inférieur et replace les hublots et l’accès arrière sur les parois correspondantes.
- Utilise les noms nautiques anglais pour les quatre ponts, les pièces et les équipements : Lower Deck, Main Deck, Upper Deck, Sun Deck, Bridge, Skylounge, Owner’s Suite, Tender Garage et Engine Room.
- Rend les pièces du dessin et de la liste sélectionnables pour consulter les états et commander éclairage, température, stores et multimédia ; garde l’accès au rendu 3D et à ses équipements interactifs.
- Adapte les plans et commandes aux téléphones et tablettes, avec défilement du dessin sans débordement de la page ; met à jour la fiche yacht du portail pour annoncer quatre ponts.
- Vérifie les commandes sur ordinateur, le parcours mobile, les quatre ponts, la géométrie et le scénario bureau ; reconstruit la démo Docker et les bundles HACS.

## 0.15.13 — Aménagement yacht sur quatre ponts

- Redessine le scénario yacht de la démo comme un plan d’ensemble nautique : coque longue à proue effilée, plateforme arrière et quatre ponts distincts.
- Aménage les ponts avec des espaces cohérents : garage à annexe, salle des machines, buanderie, cabines bâbord et tribord, carré, timonerie, terrasse et pont soleil avec jacuzzi.
- Ajoute des états interactifs de démonstration pour le bimini, le jacuzzi, le garage et la salle des machines ; conserve les commandes et équipements propres à chaque pièce.
- Étend les tests du plan et du navigateur aux quatre ponts et à leurs espaces.
- Le dessin reste un plan schématique original inspiré de la présentation générale fournie, pas une reproduction du plan constructeur.

## 0.15.12 — Plans de démonstration professionnels

- Donne au yacht une silhouette de coque reconnaissable sur le pont principal et le pont inférieur, avec une étrave resserrée et des formes de poupe arrondies.
- Organise le yacht en espaces nautiques : timonerie, office, carré, cockpit, cabines bâbord et tribord, coursive, salle d’eau, compartiment moteur et lingerie technique.
- Replace le lave-linge et le sèche-linge superposé dans le local technique du pont inférieur ; chaque cabine dispose de ses propres équipements de démonstration.
- Harmonise les noms des pièces et équipements nautiques et ajoute un test navigateur du parcours sur les deux ponts ainsi que des tests de géométrie du plan.
- Vérifications : tests TypeScript et navigateur des plans, construction du bundle de démo et construction HACS.

## 0.15.11 — Connexion au portail de démonstration réparée

- Corrige le retour silencieux au formulaire après une connexion réussie : le bouton de déconnexion était recherché dans le contenu principal alors qu’il se trouve dans l’en-tête. L’erreur JavaScript empêchait l’affichage des trois univers et de l’administration.
- Seule une session absente ou expirée réaffiche désormais la connexion. Les autres erreurs de chargement affichent un message et un bouton Réessayer, au lieu de masquer la panne.
- Ajoute trois tests navigateur couvrant connexion et choix des univers puis déconnexion, accès administrateur à la gestion des utilisateurs, et erreur du serveur. Ces trois tests reproduisent les échecs avant correction et passent après correction.

## 0.15.10 — Mise à jour Synology fiable et diagnostic du service

- Fixe explicitement le nom du projet Compose `mp-nexus-demo` et laisse Compose générer le nom du conteneur, afin que Container Manager suive un conteneur stable au lieu d’une ancienne référence incohérente.
- Ajoute un contrôle de santé HTTP visible dans Container Manager et un script `deploy/synology/update.sh` qui valide Compose, télécharge l’image, recrée le conteneur, supprime les orphelins de ce projet et affiche son état.
- Le volume persistant porte désormais le nom fixe `mp-nexus-demo-data`, indépendamment du nom de dossier choisi dans DSM.
- Remplace dans l’administration la procédure ambiguë « télécharger puis recréer » par le script de mise à jour ; documente l’installation et la planification quotidienne sur Synology.
- Vérifications : `npm run check`, `npm run build:demo` et validation Compose réussis. Compilation .NET indisponible sur le poste, qui ne dispose que du SDK 9 alors que le lanceur cible .NET 10.

## 0.15.9 — Afficher le choix des démos après connexion

- Une ouverture directe de l’adresse du plan redirige désormais vers le portail après connexion, afin que l’utilisateur choisisse d’abord Résidentiel, Bureau / magasin ou Yacht.
- Les liens directs vers les pages d’administration restent préservés pour les administrateurs.
- Vérifications : build HACS, build démo, vérification TypeScript, compilation .NET et configuration Compose.

## 0.15.8 — Trois univers pour la démo Synology

- Après connexion, chaque utilisateur choisit une démo **Résidentiel**, **Bureau / magasin** ou **Yacht**. Chaque choix ouvre un plan 3D adapté, avec des états fictifs interactifs.
- Les trois scénarios montrent toutes les catégories : éclairages, ouvrants et stores, chauffage/climatisation, température et humidité, médias, capteurs de présence et buanderie avec lave-linge et sèche-linge. Le yacht présente deux ponts et des machines superposées ; le scénario professionnel sépare boutique, accueil, lingerie et bureaux.
- Le menu administrateur mène directement à **Utilisateurs**. Cette page explique la création d’un compte individuel, le rôle, le mot de passe provisoire et le changement obligatoire à la première connexion. Le guide Synology reprend les étapes.
- Vérifications : build démo, vérification TypeScript, build HACS, compilation .NET et configuration Compose.

## 0.15.7 — Comptes utilisateurs et espace administrateur Synology

- Ajoute un portail de connexion pour la démo Synology avec rôles administrateur/utilisateur, comptes individuels, mots de passe temporaires à renouveler, révocation des sessions et gestion des comptes depuis l’administration.
- Ajoute des statistiques par compte : connexions, ouvertures du plan, activité sur 14 jours et durée approximative sur 30 jours. Les statistiques expirent après 180 jours ; aucune IP ou localisation n’est enregistrée.
- Protège les pages et fichiers de la démo par authentification, ajoute une barre discrète de session dans le plan et fournit un QR code utilisable sur téléphone et tablette.
- Persiste les comptes et les clés de session dans un volume Compose. L’admin affiche la version installée et les étapes de mise à jour dans Synology Container Manager, sans accès Docker depuis l’application.
- Publie la version dans l’image GHCR via un argument de build et documente la création du premier admin et les comptes utilisateurs.
- Vérifications : `npm run build`, `npm run build:demo`, compilation .NET et validation Compose à consigner après exécution.

## 0.15.6 — Publication multi-architecture simplifiée

- Construit le frontend et le serveur .NET sur l’architecture native du runner, puis assemble des images Synology `linux/amd64` et `linux/arm64` à partir des runtimes correspondants. Cela évite d’émuler Node et .NET pour ARM.
- Publie l’image `latest`, la version de `package.json` et le SHA depuis le seul événement de mise à jour de `main`, évitant un second build lors de la création de la release.
- Vérifications : à compléter après publication.

## 0.15.5 — Correctif de construction Docker Synology

- Désactive explicitement la publication en fichier unique pour le conteneur Linux, qui utilise le runtime .NET partagé, tout en conservant les applications desktop autonomes.
- Utilise la propriété .NET 10 actuelle pour configurer les proxies transférés et supprime l’avertissement de compilation.
- Vérifications : à compléter après reconstruction et publication.

## 0.15.4 — Démo Synology avec Docker

- Ajoute une image Docker multi-architecture (`linux/amd64` et `linux/arm64`) pour exécuter le plan 3D de démonstration sur Synology Container Manager, sans Home Assistant ni installation de Node.js sur le NAS.
- Publie l’image privée `ghcr.io/micpi/mp-glass-demo:latest` à chaque mise à jour de `main`, et une image étiquetée à chaque release.
- Ajoute des fichiers Compose Synology et Cloudflare Tunnel, plus un guide d’installation et d’accès distant. Le tunnel permet d’utiliser un nom de domaine sans redirection de port entrante ; une politique Cloudflare Access peut demander une connexion.
- Le QR code reprend l’hôte et le protocole d’origine transmis par un proxy. La page serveur indique l’adresse utilisée et ne propose pas l’arrêt du conteneur.
- Passe le lanceur de .NET 8 à .NET 10 LTS pour s’aligner sur la version prise en charge jusqu’en novembre 2028.
- Vérifications : `npm run build`, `npm run build:demo`, publication locale du serveur .NET 8 avant le passage ciblé à .NET 10, validation des deux fichiers Compose et `git diff --check`. La compilation locale .NET 10 et la construction Docker restent à confirmer : le SDK .NET 10 n’est pas installé et le moteur Docker Desktop n’était pas démarré. Les workflows GitHub construiront les applications et les images après publication.

## 0.15.3 — Application portable et accès mobile par QR code

- Remplace le lanceur Windows dépendant du dossier source et de Node.js par une application autonome qui intègre le serveur .NET, la fixture de démonstration et toutes ses dépendances. Le téléchargement tient dans un seul `.exe` ; aucun compte Home Assistant n’est nécessaire pour voir le plan de démonstration.
- Ajoute une application `.app` empaquetée pour Mac Apple Silicon et Mac Intel. Les binaires Windows et Mac sont construits automatiquement et joints à chaque nouvelle release.
- Au lancement, ouvre une page claire avec le plan 3D et un QR code généré localement. Un téléphone ou une tablette sur le même Wi-Fi ouvre directement `/?spatial&floors&laundry`. La page permet aussi d’arrêter le serveur.
- Le serveur choisit un port libre et n’écoute que sur l’ordinateur et son adresse IPv4 privée ; il ne contacte aucun service externe pour créer le QR.
- Précise dans les guides d’installation que le dépôt est privé, que HACS ne peut temporairement plus le mettre à jour et comment installer depuis l’archive d’une release.
- Vérifications : compilation de la fixture, contrôle TypeScript, publication autonome Windows, vérification HTTP de la page d’accueil, des assets, du plan et du QR, contrôle visuel du QR carré, et arrêt authentifié du serveur ; reconstruction du bundle HACS. Les binaires macOS sont empaquetés par le workflow GitHub sur les runners Apple Silicon et Intel ; ils ne sont pas signés/notariés faute de secrets Apple Developer.

## 0.15.2 — Lanceur Windows du plan 3D local

- Ajoute `Lancer MP Nexus.exe` à la racine du projet : un double-clic démarre la fixture Vite sur le port 5173 et ouvre directement `http://localhost:5173/?spatial&floors&laundry` dans le navigateur par défaut.
- Le lanceur vérifie la présence de Node.js, installe les dépendances avec `npm ci` si nécessaire, attend que MP Nexus réponde, puis affiche les commandes « Ouvrir le plan » et « Arrêter ». La fermeture du lanceur arrête le serveur qu’il a démarré. Si un serveur MP Nexus répond déjà sur ce port, il ouvre simplement le plan.
- Ajoute le code source C# et un script PowerShell pour reconstruire l’exécutable sous Windows avec le compilateur .NET Framework fourni par le système.
- Vérifications : compilation de l’exécutable, ouverture du serveur depuis le lanceur Windows, réponse HTTP du port 5173, fermeture du lanceur et arrêt du serveur, reconstruction du bundle HACS.

## 0.15.1 — Infobulles du plan plus directes

- Dans une infobulle du plan 3D (Climat, Lumières, Ouvrants, Audio-vidéo), toucher un équipement de la liste ouvre directement sa fenêtre de détail, sans passer par un résumé intermédiaire et son bouton « Détails ». La liste reste ouverte derrière la fenêtre, pour passer d’un équipement à l’autre.
- Même chose pour un équipement touché directement sur le plan 3D (lampe, porte, fenêtre, téléviseur, enceinte) : sa fenêtre de détail s’ouvre aussitôt. Les lave-linge et sèche-linge gardent leur infobulle, qui suit le cycle en cours.
- La croix de fermeture des infobulles est redessinée : une icône fine dans un bouton rond et discret, éclairé au survol et au focus clavier.
- Vérifications : lint, TypeScript, suite frontend, tests navigateur du plan (aucun nouvel échec ; les 9 échecs connus du plan et les 6 captures de la carte lumière échouaient déjà avant ce changement), contrôle dans le navigateur de l’ouverture directe depuis l’infobulle Climat.

## 0.15.0 — Plan de masse du domaine importé d’un DXF

- Studio → Plan 3D : nouveau bloc « Plan de masse du domaine » pour importer un fichier DXF (AutoCAD, BricsCAD…). Le fichier est lu dans le navigateur, sans service externe : calques, lignes, polylignes avec arcs, cercles, splines, hachures et textes de l’espace objet.
- Une fenêtre liste les calques du dessin avec leur nombre d’éléments et propose d’office ceux qui décrivent le site : limites et clôtures, allées et voiries, bâtiments, piscines, terrains de sport, ruisseaux, pelouses, murs. La végétation, les cotes, les points topographiques et les équipements (éclairage, audio, caméras, arrosage, réseaux) restent décochés, pour un import ultérieur. Chaque calque peut être coché ou décoché et son type changé, avec un aperçu immédiat.
- L’unité du dessin est vérifiée (un DXF déclaré en millimètres mais dessiné en mètres est reconnu) et peut être corrigée. Les éléments perdus loin du domaine sont ignorés, et le plan est simplifié pour rester léger (40 000 points au plus ; environ 12 500 points et 144 Ko pour le domaine de Saint-Jaume).
- Chaque maison se place sur le plan de masse d’un simple toucher. Si un contour de bâtiment entoure ce point, il est repris et mis en surbrillance.
- Accueil : un onglet « Domaine » montre le plan de masse, nord en haut, avec un repère par maison et ses lumières allumées ; toucher un repère ouvre le plan 3D de la maison. Le plan se déplace au doigt ou à la souris, et se zoome au pincement, avec Ctrl + molette ou avec les boutons.
- Le plan de masse et l’emplacement des maisons sont validés par le navigateur et par Home Assistant avant enregistrement ; les plans sans plan de masse ne changent pas.
- Vérifications : tests du lecteur DXF (arcs de polylignes, hachures, splines, textes, encodages, DXF binaire refusé), de la construction du plan de masse (unité, éléments éloignés, simplification, contour des bâtiments) et de sa validation côté navigateur et côté Home Assistant ; lint, TypeScript, suites frontend et Python, reconstruction du bundle HACS ; import du DXF réel du domaine dans le Studio, placement de deux maisons et affichage de l’onglet Domaine sur ordinateur et sur mobile.

## 0.14.0 — Plusieurs maisons sur un même domaine

- Le plan 3D gère désormais un domaine de plusieurs maisons (maison principale, maison d’amis, pool house…). Chaque maison a ses propres niveaux et pièces ; une seule instance Home Assistant pilote l’ensemble.
- Accueil : quand le plan compte au moins deux maisons, des onglets au-dessus du plan permettent de passer de l’une à l’autre, avec le nombre de lumières allumées dans chaque maison. Le plan, sa vue d’ensemble et la section des équipements en dessous ne montrent que la maison choisie ; le choix est retenu dans le navigateur, et chaque maison garde sa propre vue enregistrée.
- Studio → Plan 3D : nouveau bloc « Maisons du domaine » pour ajouter une maison (créée avec un premier niveau à dessiner ou à importer), la renommer, changer son ordre ou la supprimer après confirmation. Chaque niveau est rattaché à la main à sa maison avec « Maison du niveau » ; la liste des niveaux et l’aperçu 3D suivent la maison modifiée. Un plan importé par Gemini garde la maison du niveau qu’il remplace.
- Les plans existants ne changent pas : sans maison déclarée, le plan reste une maison unique et l’interface est identique. La première maison ajoutée transforme le plan en domaine, ses niveaux devenant la « Maison principale ».
- Limites : 12 maisons, 8 niveaux par maison et 32 niveaux en tout, vérifiés dans le navigateur et par Home Assistant avant enregistrement.
- Vérifications : tests des maisons (répartition des niveaux, maison inconnue ou dupliquée, limites) côté navigateur et côté Home Assistant, lint, TypeScript, suites frontend et Python, reconstruction du bundle HACS, et contrôle dans le navigateur de l’accueil (bureau et mobile) et du Studio.

## 0.13.17 — Logo de l’intégration dans HACS et Home Assistant

- Ajoute le logo MP Nexus dans `custom_components/mp_glass/brand/` : HACS le détecte comme icône de l’intégration, et Home Assistant l’affiche dans ses écrans d’intégration.
- Vérifications : cohérence des versions, TypeScript et reconstruction du bundle HACS.

## 0.13.16 — Icônes des pièces mieux centrées

- Centre les icônes d’équipement dans leur bouton circulaire du plan, avec un alignement indépendant des styles génériques de boutons et de ligne de Home Assistant.
- Vérifications : lint, TypeScript, suite frontend et reconstruction du bundle HACS.

## 0.13.15 — Monogramme de site personnalisable

- Le logo du dashboard reprend automatiquement les initiales du nom de la maison ; « Saint Jaume II » affiche « SJ ».
- Le champ « Monogramme du logo » dans MP Nexus Studio → Identité permet de choisir jusqu’à quatre caractères. Le nouvel emblème à empattements, couleur accent, apparaît aussi dans l’aperçu en direct.
- Le réglage est enregistré avec chaque projet et conservé lors des modifications et des détections d’équipements.
- Vérifications : contrat du schéma, initiales de Saint Jaume, lint, TypeScript, suite frontend et reconstruction du bundle HACS.

## 0.13.14 — Studio du plan 3D plus lisible

- Le bloc « Générer depuis un plan · Gemini » est replié dès qu’un plan existe, pour ne plus occuper le haut de la page ; il reste ouvert tant qu’il n’y a pas de plan ou qu’un fichier est choisi.
- Sur grand écran, le plan 3D reste visible à gauche pendant que l’édition de la pièce (nom, liaison Home Assistant, équipements, ouvertures) s’affiche à droite : plus besoin de faire défiler la page pour voir l’effet d’un réglage.
- L’échelle du niveau, réglage rarement utile, est rangée dans une section « Changer l’échelle du niveau ».
- Vérifications : lint, TypeScript, suite frontend et reconstruction du bundle.

## 0.13.13 — Couleurs des icônes selon le mode Climat actif

- La petite icône Climat de chaque pièce indique le mode en fonctionnement : flamme orange pour le chauffage, flocon cyan pour le refroidissement, ventilateur vert pour la ventilation, goutte violette pour la déshumidification et thermomètre ambre pour l’automatique.
- La couleur et le symbole sont repris dans la liste de la pièce et dans le résumé individuel, avec une mise à jour en direct. La couleur reste visible au survol et au focus clavier.
- L’action réelle rapportée par Home Assistant est prioritaire : un thermostat automatique qui chauffe devient orange, et devient cyan lorsqu’il refroidit. Les équipements arrêtés, indisponibles, en attente ou dont l’action est inconnue restent neutres. Sans information d’action, le mode activé fourni par l’intégration sert de référence.
- Une pièce conserve une icône active même si son premier thermostat est au repos. Plusieurs modes différents actifs simultanément sont représentés par un thermomètre rose et un libellé explicite ; chaque appareil garde sa couleur dans la liste.
- Vérifications visuelles du chauffage et de la climatisation, tests des modes actifs, états neutres et pièces avec plusieurs thermostats, lint, TypeScript, suite frontend et reconstruction du bundle HACS.

## 0.13.12 — Icônes discrètes pour toutes les catégories du plan

- Les catégories Ouvrants, Audio-vidéo et Buanderie adoptent la même petite icône intégrée à l’étiquette de la pièce que les lumières et le climat. Une seule icône suffit, quel que soit le nombre d’équipements.
- Un clic ouvre la collection de la pièce : portes et fenêtres avec leurs capteurs et protections, téléviseurs et enceintes, lave-linge et sèche-linge. Chaque ligne présente les états utiles et ouvre le résumé individuel, avec retour à la catégorie et accès à la fiche détaillée.
- Les capteurs d’un même équipement placé sont regroupés : une fenêtre avec ses volets ne produit pas de lignes en double, et chaque machine reste une seule entrée même lorsqu’elle dispose de plusieurs capteurs. Les machines superposées gardent des entrées distinctes.
- Les ouvrants et appareils audio-vidéo placés sans entité liée restent accessibles ; leurs catégories sont proposées dès qu’un modèle est présent. Les équipements Home Assistant sans modèle placé sont également inclus dans la liste de leur catégorie.
- Toutes les listes partagent la recherche à partir de sept équipements, le défilement limité et le retour avec conservation de la recherche. Les noms de pièces restent compacts, avec la température visible dans l’ambiance Climat ; les autres valeurs sont consultables dans les infobulles.
- Le clic direct sur les modèles 3D reste disponible. Vérifications visuelles des trois catégories, tests de regroupement et de déduplication, lint, TypeScript, suite frontend et reconstruction du bundle HACS.

## 0.13.11 — Repères discrets des lumières et du climat

- Les étiquettes des pièces intègrent une seule petite icône pour l’ambiance Lumières ou Climat, quelle que soit la quantité d’équipements. Les boutons individuels et leurs noms ne sont plus disposés sur le plan.
- Un clic sur l’icône ouvre une liste compacte des équipements de la pièce, avec leurs valeurs utiles en direct. L’éclairage présente aussi le nombre de lumières allumées ; une teinte chaude du repère indique qu’au moins une lumière est active.
- Les listes défilent dans une hauteur limitée. À partir de sept équipements, une recherche par nom, insensible à la casse et aux accents, permet de trouver rapidement un appareil. La hauteur de la liste reste stable pendant la recherche.
- Un équipement de la liste ouvre son résumé individuel. Un bouton de retour permet de retrouver la collection de la pièce en conservant la recherche, et la fiche complète reste accessible avec Détails.
- Dans l’ambiance Climat, les températures restent visibles sur les pièces tandis que les badges détaillés du mode et de la consigne sont remplacés par le repère discret. Les infobulles continuent de suivre la pièce pendant les mouvements de caméra.
- Vérifications : navigation visuelle lumière/climat, tests de collections nombreuses (30 lumières), recherche et déduplication, suite frontend, lint, TypeScript et reconstruction du bundle HACS.

## 0.13.10 — Infobulles utiles, lumières et climat

- Les infobulles du plan 3D présentent un résumé adapté à l’équipement : état et luminosité d’une lumière allumée, mode du thermostat, température mesurée et consigne active, état des ouvrants, contenu en lecture et volume.
- Les machines regroupent leurs capteurs en un résumé du cycle : phase lisible, programme, durée restante et progression pendant le fonctionnement. Une porte ouverte est signalée ; les valeurs de cycle périmées sont masquées après la fin.
- Les dimensions, attributs techniques, consommation instantanée, versions et capteurs sans intérêt pour ce résumé ne sont plus affichés. Un bouton Détails ouvre la fiche complète séparément.
- Dans les ambiances Lumières et Climat, chaque équipement lié à une pièce dispose d’un bouton avec nom et icône sur le plan. Les températures et humidités sont également consultables. Ces repères suivent la pièce pendant les déplacements de caméra sans inventer une position physique non configurée.
- Les états indisponibles restent explicites et les résumés sont actualisés en direct. Les repères restent accessibles au clavier et respectent le placement du Studio et la gestion des collisions des étiquettes.
- Vérifications : tests dédiés aux résumés, lint, TypeScript, suite frontend et reconstruction du bundle HACS.

## 0.13.9 — Infobulles des équipements sur le plan 3D

### Ajouté

- **Clic direct sur les modèles 3D** : portes, fenêtres, portes-fenêtres, volets, stores, rideaux, téléviseurs, enceintes, lave-linge et sèche-linge ouvrent une infobulle avec leur nom, leur pièce, leurs dimensions disponibles et les états des entités Home Assistant associées. Chaque appareil superposé se sélectionne séparément.
- **Informations en direct** : l’infobulle se met à jour avec les états Home Assistant. Les appareils de buanderie regroupent leurs capteurs de cycle, temps restant, programme, progression, puissance, énergie et hublot. Les lecteurs et ouvrants présentent leurs attributs utiles lorsqu’ils sont disponibles.
- **Détails et navigation** : cliquer sur une ligne de l’infobulle ouvre la fiche de l’entité. La bulle suit le point cliqué pendant les mouvements de caméra, reste dans le cadre du plan et se ferme avec sa croix, Échap, un clic sur le sol ou un changement de niveau, d’ambiance ou de plan. Les équipements sans entité liée indiquent cette absence.
- **Clic et gestes** : pointeur dédié au survol, sélection tactile facilitée des équipements, respect du glisser pour tourner la maison et du mode de placement dans le Studio. Les équipements invisibles et les anciens panneaux remplacés lors des mises à jour d’un volet ne restent pas cliquables.

## 0.13.8 — Proportions cohérentes de tous les équipements du plan 3D

### Corrigé

- **Portes, fenêtres et portes-fenêtres** : suppression de la compression verticale héritée du groupe des équipements. Les ouvrants respectent désormais leur largeur, hauteur et allège configurées, à la même échelle en mètres que les murs et les machines de buanderie, dans les limites de leur mur.
- **Volets, stores et rideaux** : leurs panneaux, lames et déplacements suivent les dimensions de leur ouverture sans aplatissement supplémentaire.
- **Téléviseurs et enceintes** : les écrans retrouvent leurs proportions, les pieds et enceintes leur hauteur, avec une position correcte sur le sol de chaque étage, y compris au sous-sol. La hauteur des murs n’affecte plus celle des équipements.
- **Affichage des niveaux** : les ouvrants, appareils audio et vidéo et appareils de buanderie sont tous attachés directement au niveau, sans transformation verticale intermédiaire. La vue avec les murs abaissés conserve les repères des ouvrants sur le sol.

## 0.13.7 — Placement et superposition des appareils de buanderie

### Ajouté

- **Studio, section Buanderie de chaque pièce** : ajouter un lave-linge ou un sèche-linge, le relier à son appareil Home Assistant, le placer en touchant le sol du plan ou en saisissant ses coordonnées, puis régler son orientation, sa hauteur au-dessus du sol et ses dimensions. Les dimensions par défaut sont 60 × 85 × 65 cm.
- **Superposition** : choisir « Superposer sur » pour installer un appareil au-dessus d’un autre de la même pièce. Il suit automatiquement la position et l’orientation du support, et sa hauteur se recalcule lorsque les dimensions du support changent. Les associations circulaires ou inexistantes sont rejetées côté navigateur et Home Assistant.
- **Sèche-linge sur le plan 3D** : détection des noms français et internationaux, couleur distincte, tambour animé pendant un cycle et témoin lumineux d’activité. Les appareils placés explicitement remplacent leur représentation automatique.
- **Conservation du placement** : positions reprises lors des déplacements et redimensionnements des pièces, des imports et du recalage des niveaux. Démo `/?spatial&floors&laundry` avec un sèche-linge superposé au lave-linge du sous-sol ; ajouter `&studio` pour essayer les réglages dans le Studio de démonstration (changements conservés dans la session uniquement).

### Corrigé

- **Proportions et lisibilité** : les appareils conservent leur hauteur réelle au lieu de subir la compression verticale des murs dans la vue 3D. Largeur, hauteur et profondeur sont réglables individuellement.
- **Regroupement sans registre Home Assistant** : les capteurs de cycle et de temps restant sont rattachés au même appareil ; les suffixes ne tronquent plus le mot « washing ».

## 0.13.6 — Buanderie intégrée au plan 3D

### Ajouté

- **Ambiance Buanderie** : le sélecteur du plan 3D propose les lave-linge détectés dans Home Assistant. Chaque machine apparaît dans sa pièce au niveau choisi ; son tambour tourne pendant un cycle. Les pièces et niveaux indiquent les cycles en cours, et l’étiquette de la pièce donne le temps restant et le programme lorsqu’ils sont disponibles.
- **Démo du plan** : `npm run dev`, puis ouvrir `/?spatial&floors&laundry`, choisir « Sous-sol », puis l’ambiance « Buanderie ». L’aperçu autonome de la carte reste disponible sur `/?laundry`.

## 0.13.5 — Buanderie et lave-linge animés

### Ajouté

- **Carte MP Nexus Lave-linge** : nouvelle carte disponible dans le sélecteur de cartes Home Assistant. Elle regroupe automatiquement les machines et capteurs associés à partir des registres d’appareils et d’entités, sans identifiants ni nombre de machines prédéfinis. Le lave-linge apparaît dans une buanderie illustrée ; le tambour tourne pendant le cycle, et l’affichage présente le temps restant, le programme, la progression, la puissance, l’énergie et l’état du hublot lorsque Home Assistant fournit ces informations.
- **Aperçu de la buanderie** : `npm run dev`, puis ouvrir `/?laundry` pour voir deux machines fictives, dont une en cycle. L’aperçu reste disponible sans connexion Home Assistant ; les machines réelles sont détectées sur le dashboard installé.

## 0.13.4 — Badge climat sous la température

### Modifié

- **Étiquette des pièces dans le plan, ambiance Climat** : la température mesurée s’affiche désormais immédiatement sous le nom de la pièce, suivie du badge de chauffage ou de climatisation et de sa consigne. L’ordre est conservé sur ordinateur et sur téléphone.

## 0.13.3 — Des fenêtres d’équipement plus harmonieuses

### Modifié

- **Présentation commune** : typographie sans empattement, titres et valeurs mieux hiérarchisés, marges régulières, bordures plus fines et couleurs plus sobres dans les fenêtres des lumières, thermostats, volets, lecteurs, capteurs et interrupteurs.
- **Commandes regroupées** : luminosité horizontale plus compacte avec le bouton d’allumage à côté de son libellé ; température de couleur, palette et inclinaison des lames explicitement nommées. Le cadran, les boutons et les sélecteurs partagent les mêmes proportions et la même typographie.
- **Couleurs par équipement** : l’icône et l’indicateur d’état suivent l’activité de l’appareil ; les commandes du volet et du lecteur reprennent leur accent, et le thermostat utilise la couleur de son mode. Un lecteur sans pochette affiche une icône d’équipement.
- **Historique** : périodes présentées dans un sélecteur discret, bande d’états affinée et courbes sans halo. Les détails techniques disposent d’un chevron qui indique leur ouverture ; l’accès aux réglages Home Assistant devient un pied de fenêtre plus discret.
- **Petits écrans** : seul le contenu central défile, avec le titre, la fermeture et l’accès aux réglages toujours visibles. Les noms et attributs longs passent à la ligne et les modes du thermostat restent accessibles par défilement horizontal.

### Corrigé

- **Luminosité sur mobile** : une règle des barres verticales rétablissait deux colonnes sous 430 px. Le contrôle des lumières utilise désormais sa propre disposition, toujours horizontale et sur toute la largeur disponible.

### Vérifié

- **Navigateur** : commandes des appareils, historique, réglage horizontal sur téléphone et maintien des actions accessibles sur un écran de 320 × 640 px, pour six familles d’équipements avec un nom long et les détails ouverts.

## 0.13.2 — Luminosité horizontale dans la fenêtre des lumières

### Modifié

- **Luminosité** : la barre du popup lumière occupe désormais toute la largeur, se remplit de gauche à droite et se règle par glissement horizontal. L’icône et le pourcentage restent lisibles sur la partie éclairée.
- **Disposition des commandes** : le bouton d’allumage et les réglages de couleur se placent sous la barre, ce qui supprime l’espace vide à côté du bouton lorsque la lumière est éteinte.
- **Accessibilité** : le curseur annonce son orientation horizontale ; les flèches du clavier et l’extinction à 0 % continuent de fonctionner. Les barres des volets et ventilateurs restent verticales.

## 0.13.1 — Modes du climat, ventilation et programme

### Modifié

- **Modes du thermostat sur une seule ligne** : les cinq modes tiennent dans la largeur normale du panneau. Sur petit écran, la rangée défile horizontalement pour garder chaque commande accessible.

### Ajouté

- **Vitesse de ventilation** : un sélecteur affiche les vitesses déclarées par le thermostat dans `fan_modes` et appelle `climate.set_fan_mode` sur l’équipement affiché.
- **Programme** : un bouton active le préréglage `schedule`, `program` ou `programme` lorsqu’il est proposé par le thermostat. Il reflète le préréglage actif et utilise `climate.set_preset_mode` ; les autres préréglages restent accessibles. Ce bouton active le programme existant et ne crée pas de planning horaire.
- **Vérifications navigateur** : alignement des modes sur ordinateur et mobile, absence des commandes non prises en charge et vérification des services de ventilation et de programmation.
- **Règle de livraison du projet** : toute modification doit se terminer par une release GitHub/HACS publiée et vérifiée, sauf demande explicite de travailler uniquement en local.

## 0.13.0 — L’historique, et des commandes qui se touchent

### Ajouté

- **Historique dans la fenêtre** : chaque équipement montre ce que Home Assistant a gardé de lui. Une **courbe** pour ce qui se mesure — un capteur, la température d’une pièce, avec la consigne du thermostat en pointillés — et une **bande d’états** colorée pour le reste, avec la durée de chaque état (allumée 11 h 20, éteinte 12 h 40). Trois périodes : 12 h, 24 h, 7 jours. Le survol lit la valeur du moment pointé. L’historique de Home Assistant n’est plus nécessaire pour savoir ce qui s’est passé.
- **Barre tactile** : la luminosité d’une lumière, l’ouverture d’un volet et la vitesse d’un ventilateur se règlent sur une grande barre verticale que l’on glisse du doigt. Elle suit le doigt sans rien envoyer, commande au relâcher, et garde la valeur affichée jusqu’à la réponse de Home Assistant — plus de retour en arrière visuel entre les deux.
- **Cadran du thermostat** : la consigne se tourne sur un cadran qui prend la couleur du mode en cours (orange en chauffage, cyan en climatisation), avec la température mesurée en son centre et les boutons − et + de part et d’autre.
- **Pochette du lecteur** : un téléviseur ou une enceinte affiche ce qu’il joue, avec son image quand il en donne une.

### Modifié

- **Fenêtre plus large** : 600 px, des sections mieux séparées et une ouverture animée ; le clavier commande la barre comme le cadran (flèches, Page, Origine et Fin).
- **Pied de fenêtre** : « Historique et réglages Home Assistant » devient « Réglages Home Assistant », l’historique étant désormais dans la fenêtre.

### Corrigé

- **Dessins invisibles** : les fragments SVG écrits dans un gabarit `html` de Lit n’étaient pas créés dans l’espace de noms SVG et ne s’affichaient jamais. La courbe, son ombre et l’arc du cadran sont maintenant écrits avec le gabarit `svg`.

## 0.12.0 — Les fenêtres de MP Nexus

### Ajouté

- **Fenêtre d'équipement** : toucher « Détails », une tuile du dashboard ou une ligne d'une pièce du plan ouvre désormais une fenêtre MP Nexus — même verre, même accent, même langue que le dashboard — à la place du dialogue *more-info* de Home Assistant, dont la typographie et les couleurs juraient avec l'interface.
- **Commandes réellement offertes** : la fenêtre n'affiche que ce que l'équipement déclare. Une lumière : allumage, luminosité, température de couleur et couleur (sept teintes et un sélecteur libre). Un volet : ouvrir, arrêter, fermer, position et inclinaison des lames. Un thermostat : consigne au demi-degré, modes et préréglages. Un lecteur : lecture, pistes, volume, sourdine et source. Également serrures, interrupteurs, ventilateurs, humidificateurs, scènes et scripts. Un capteur se lit, sans commande inventée.
- **Détails techniques** : chaque fenêtre liste l'`entity_id` et les attributs restants de l'entité, repliés par défaut.
- **Retour à Home Assistant** : « Historique et réglages Home Assistant », en pied de fenêtre, ouvre le dialogue natif — seul porteur de l'historique, du logbook et des réglages d'entité.

### Modifié

- **Cartes d'autres auteurs** : les badges et cartes Home Assistant posés dans une vue MP Nexus ouvrent eux aussi la fenêtre MP Nexus. Leur demande de dialogue est interceptée par la vue ; celle émise par la fenêtre elle-même passe.
- **Carte Light hors dashboard** : utilisée dans un dashboard Home Assistant ordinaire, elle porte sa propre fenêtre, dans le thème réglé sur la carte.
- **Vocabulaire commun** : `frontend/entities.ts` rassemble ce que MP Nexus lit dans une entité (nature, icône, état, attributs) ; le plan 3D, les tuiles et la fenêtre parlent la même langue à partir du même code.

## 0.11.11 — Un flocon pour la climatisation

### Modifié

- **Badge climat** : chaque mode porte enfin son icône. Un flocon pour la **climatisation**, la flamme pour le **chauffage**, un ventilateur pour la **ventilation**, une goutte pour la **déshumidification**, un thermomètre en mode automatique. La flamme s’affichait jusqu’ici quel que soit le mode, sur le plan comme dans la fiche de la pièce et sur les tuiles du dashboard.
- **Couleur de la climatisation** : le badge et la fiche passent d’un bleu proche de celui du plan à un cyan glacé plus soutenu, aussi lisible sur le plan que l’orange du chauffage.

## 0.11.10 — Badge climat réservé à l’ambiance Climat

### Modifié

- **Label de pièce** : le badge du mode HVAC et de sa consigne n’apparaît plus que dans l’ambiance **Climat**. Lumières, Ouvrants et Audio-vidéo retrouvent un plan sans indication de chauffage ou de climatisation.

### Ajouté

- **Publication verrouillée** : `npm run release` devient la seule façon supportée de publier. Le script pousse `main`, relit la tête distante, étiquette ce SHA exact puis vérifie le code réellement servi par le tag ; il refuse de publier si les versions divergent, si `www/` n’a pas été reconstruit ou si le CHANGELOG n’a pas sa section.
- **Garde-fou CI** : le workflow `release-guard.yml` échoue si un tag publié ne déclare pas sa propre version ou n’est pas sur `main` — exactement le défaut qui avait livré le code de la 0.11.1 sous les numéros 0.11.2 à 0.11.8.

### Corrigé

- **Suite navigateur** : les 84 tests repassent au vert. Les six images de référence de l’accueil dataient d’avant la 0.11.2 et son résumé supprimé ; l’intervalle de température du rez-de-chaussée ignorait le thermostat de la cuisine ajouté en 0.11.5 ; le tracé d’une pièce en bas du plan échouait depuis que la fenêtre du Studio dépasse la hauteur de l’écran de test. Le CI était rouge à chaque release depuis la 0.11.1.

## 0.11.9 — Publication réparée

### Corrigé

- **Livraison HACS** : les versions 0.11.2 à 0.11.8 étaient publiées sur GitHub avec le code de la 0.11.1, la branche `main` n’ayant jamais été poussée avant la création des étiquettes. Les installations HACS recevaient donc l’ancienne interface malgré le numéro de version affiché.
- **Label de pièce** : le mode HVAC actif et sa consigne (par exemple **Climatisation · 24 °**) sont enfin réellement livrés, avec toutes les corrections climat de la 0.11.2 à la 0.11.8.

## 0.11.8 — Mode et consigne dans les pièces

### Modifié

- **Label de pièce** : le mode HVAC actif affiche désormais aussi la consigne lorsqu’elle est disponible, par exemple **Climatisation · 24 °**.
- **Accessibilité** : le titre du badge précise le mode et la consigne, sans modifier la couleur thermique du halo.

## 0.11.7 — Température et mode séparés

### Corrigé

- **Halo de pièce** : la couleur du halo redevient exclusivement celle de la température mesurée ; l’action HVAC ne la remplace plus.
- **Mode HVAC** : la pièce conserve uniquement un badge discret indiquant le chauffage, la climatisation, la ventilation ou la déshumidification en cours.
- **Carte Climat** : la ligne du thermostat garde son style selon l’action réelle sans modifier la légende thermique du plan.

## 0.11.6 — Climat immédiatement lisible

### Corrigé

- **Carte Climat** : la ligne du thermostat utilise maintenant l’action réelle (`heating`, `cooling`, `fan` ou `drying`) pour choisir son apparence, au lieu du seul mode sélectionné.
- **Légende du plan** : le mode Climat indique explicitement les couleurs de chauffage, climatisation, ventilation et déshumidification en cours.
- **Pièce sur le plan** : le badge de la Cuisine de démonstration conserve la température tout en signalant la climatisation active.

## 0.11.5 — Halo HVAC dans la pièce

### Corrigé

- **Plan 3D** : le halo de chaque pièce reflète maintenant l’action HVAC réellement en cours : chauffage orange, climatisation bleue, ventilation turquoise ou déshumidification violette.
- **Cuisine de démonstration** : la fixture contient désormais une climatisation active afin de rendre le comportement visible immédiatement.

## 0.11.4 — Action HVAC réelle

### Corrigé

- **État du climat dans les pièces** : le plan utilise désormais l’action réelle de Home Assistant (`heating`, `cooling`, `fan` ou `drying`) au lieu de confondre le mode sélectionné avec un équipement effectivement en fonctionnement.
- **Fixture et validation** : le chauffage de démonstration expose son action réelle afin de vérifier le badge visible sur le plan.

## 0.11.3 — Climat visible d’un coup d’œil

### Ajouté

- **État HVAC sur le plan** : chaque pièce indique désormais directement si son chauffage, sa climatisation ou sa ventilation est active, sans ouvrir la carte de détail.
- **Styles des modes climatiques** : les équipements de la section **Climat** adoptent une apparence distincte selon le mode chauffage, climatisation, ventilation, déshumidification ou automatique.

## 0.11.2 — Accueil allégé

### Modifié

- **Accueil** : suppression du résumé redondant de la maison, afin de laisser davantage de place aux équipements et aux actions utiles.

## 0.11.1 — Studio responsive et aligné

### Corrigé

- **Fond du Studio** : le fond couvre désormais toute la hauteur réelle du contenu, y compris lorsque les sections expert dépassent la hauteur du viewport.
- **Barre d’actions** : les actions du Studio restent regroupées et alignées aux largeurs intermédiaires, et le bouton **Importer** ne subit plus la marge des champs de formulaire.

## 0.11.0 — audit UX : rien ne se perd, tout s’explique

### Ajouté

- **Protection des modifications non enregistrées** : quitter ou recharger la page du Studio avec des réglages en cours demande désormais confirmation, et un badge **Modifications non enregistrées** reste visible dans la barre supérieure tant que tout n’est pas enregistré. Le travail en cours ne peut plus être perdu en silence.
- **Bannière de bienvenue** : à la première ouverture, le mode essentiel explique le parcours en une phrase — analyser, ranger, choisir un style — avant de laisser la main. Le message est mémorisé par utilisateur et ne réapparaît pas.
- **États vides guidés** : les pages Accueil, Lumières et Pièces sans équipement, ainsi qu’une pièce vide, expliquent la situation et proposent d’**ouvrir le Studio** (administrateurs) au lieu d’afficher une grille muette.
- **Indicateur de connexion réel** : le point de l’horloge et le statut **Synchronisé avec Home Assistant** suivent les événements de connexion (prête, reconnectée, interrompue) et passent à **Connexion interrompue, reconnexion…** en orange, au lieu d’afficher un état toujours vert.
- **Confirmation après conflit** : **Reprendre la version enregistrée** et **Conserver mes modifications** affichent désormais un message explicite du résultat, au lieu de refermer l’avertissement sans retour.

### Modifié

- **Échec d’action éphémère** : le message **Action impossible. Vérifiez la connexion et vos droits.** d’une carte lumière s’efface automatiquement après six secondes au lieu de rester affiché indéfiniment.
- **Accessibilité des tuiles** : chaque tuile de la section ambiance porte un libellé explicite (**Détails de {nom}**) pour les lecteurs d’écran.
- **Traductions** : quatorze nouveaux messages de l’interface sont disponibles en français, anglais et russe.

## 0.10.0 — Studio guidé : un seul chemin, deux profondeurs

### Ajouté

- **Mode essentiel** : le Studio s’ouvre désormais en trois étapes — **Analyser**, **Pièces**, **Style** — avec une progression visible et le bouton **Voir le dashboard** à chaque étape. Un néophyte obtient un dashboard fonctionnel sans connaître Home Assistant ni lire de documentation ; le plan 3D est présenté comme une option, jamais comme une étape obligatoire.
- **Mode expert** : un bouton de la barre supérieure révèle les huit sections complètes (identité, style, arrière-plan, disposition, contenu, navigation, équipements, plan 3D). Le choix est mémorisé par utilisateur et par navigateur : le professionnel retrouve son Studio complet, le particulier son parcours simple.
- **Sélection multiple des équipements** : « Tout sélectionner », cases par équipement, **Pièce pour la sélection** et **Masquer la sélection** ; au-delà de trois équipements, recherche et filtre par type. Cinquante équipements se rangent en quelques clics au lieu d’une liste déroulante par ligne.
- **Annuler** (↶) : chaque modification non enregistrée peut être reprise, y compris une affectation en masse ; les curseurs regroupent leurs valeurs successives pour ne pas remplir l’historique.
- **Importer un projet** (mode expert) : un fichier exporté remplace la configuration courante après validation du schéma (un projet de schéma 1 est migré) et un résumé lisible indique ce qui change — nom, réglages d’apparence, navigation, équipements, plan 3D, rôles — avant d’enregistrer. Un intégrateur reproduit une configuration d’une instance à l’autre.
- **Conflit de sauvegarde sans perte** : si le projet a été modifié ailleurs depuis l’ouverture de la page, le Studio dit ce qui diffère et propose **Reprendre la version enregistrée** ou **Conserver mes modifications**, au lieu d’exiger un rechargement qui perdait le travail en cours.
- **Indicateur d’analyse** : « Analyse en cours… » s’affiche pendant la lecture des registres.

### Modifié

- **Libellés humains** : « À vérifier » devient **Sans pièce** ; **Pourquoi cette carte ?** explique chaque décision en une phrase (« Home Assistant le déclare comme lumière », « Luminosité · Home Assistant annonce une luminosité réglable »…) ; les codes bruts restent disponibles sous **Données techniques**. Un équipement sans pièce n’est plus présenté comme une erreur.
- **Doctrine produit** : l’[ADR 0006](docs/adr/0006-one-path-two-depths.md) fixe le principe « un seul chemin, deux profondeurs » et deux tests d’acceptation par incrément (néophyte en moins de cinq minutes, professionnel : cinquante équipements en moins de trois minutes, export/import identique). La roadmap insère l’incrément 1.5 correspondant avant l’extension du catalogue.

## 0.9.15 — fond de plan conservé et Studio plein écran

- **Fond de plan** : l’application d’un plan déclenche maintenant automatiquement la sauvegarde du projet, afin que le fond reste présent après rechargement ou réouverture du Studio.
- **Studio** : l’interface utilise la hauteur réelle du viewport, même lorsque Home Assistant fournit un conteneur de hauteur limitée.

## 0.9.14 — fond de plan sauvegardé plus clairement

- **Plan 3D** : les actions d’application du fond de plan restent visibles pendant le défilement, afin de ne pas manquer l’étape **Appliquer au niveau** avant l’enregistrement du projet.

## 0.9.13 — catégories visibles

- **Fiches des pièces** : les titres « Lumières », « Climat » et « Audio-vidéo » disposent maintenant d’une séparation et d’un contraste renforcés pour distinguer immédiatement les groupes d’équipements.

## 0.9.12 — équipements rangés par catégorie

- **Fiches des pièces** : les équipements sont maintenant regroupés dans les catégories « Lumières », « Climat » et « Audio-vidéo », tandis que les appareils non classés restent visibles dans « Équipements ».

## 0.9.11 — informations simplifiées

- **Plan 3D** : la fiche d’une pièce sélectionnée n’affiche plus sa surface ni ses dimensions en m².
- **Page Info** : les libellés distinguent clairement la version de l’intégration Home Assistant et la version du bundle d’interface chargé dans le navigateur.

## 0.9.10 — accueil allégé

- **Accueil** : les surfaces en m² ne sont plus affichées dans les résumés du plan 3D ; les informations de surface restent disponibles dans les outils de conception du plan.

## 0.9.9 — bundle compilé avec le rendu restauré

- Le bundle frontend livré avec l’intégration est maintenant recompilé avec le rendu de plan restauré, afin que la mise à jour HACS affiche réellement les surfaces translucides et les contours précédents.

## 0.9.8 — retour au rendu de plan

- Retour au rendu de plan 3D précédent : surfaces translucides, murs filaires complets et contours lisibles, au lieu de la maquette opaque introduite en 0.9.7.
- Conservation de la vue multi-étages, de la sélection des pièces et des commandes d’équipements validées en 0.9.7.

## 0.9.7 — un plan 3D plus lisible

- Le rendu fil de fer laisse place à une maquette bleu ardoise : sols et murs opaques, éclairage doux et contours supérieurs discrets. Les lignes cachées derrière les surfaces ne traversent plus les pièces.
- La vue « Tous » simplifie les étages en plateaux avec des séparations basses ; les équipements et les cloisons détaillées réapparaissent en ouvrant un étage.
- Les murs sont représentés en coupe à 90 cm maximum sur un étage, avec les équipements adaptés à cette hauteur d’affichage. Les dimensions et les formes enregistrées restent inchangées.
- Le fond sous le plan est assombri et la sélection met en évidence la pièce sans rendre les autres murs transparents.

## 0.9.6 — Info et MP Nexus

- Le bouton « Info » remplace « Personnaliser » dans la navigation. La nouvelle page présente les versions, le résumé de l’installation et des conseils d’utilisation pour tous ; les administrateurs y retrouvent « Personnaliser » vers le Studio.
- Remplacement de la marque visible MP Glass par MP Nexus dans l'interface, la documentation, les traductions, les métadonnées, les messages utilisateur et les artefacts concernés.
- Conservation des identifiants techniques (mp_glass, custom:mp-glass) et des noms liés au style Glass afin de préserver la compatibilité Home Assistant.
- Versions du frontend et de l’intégration alignées sur 0.9.6 ; artefacts compilés inclus dans le commit de la release.
- Vérifications : lint, typecheck, 88 tests unitaires frontend, 83 tests navigateur et 55 tests Python.

## 0.9.5 — publication sans le code prévu

Le tag GitHub v0.9.5 pointait encore sur le commit 0.9.4. Le renommage MP Nexus et les versions correspondantes étaient restés locaux ; la release 0.9.6 les publie avec la page Info.

## 0.9.4 — groupes de pièces repliables

- **Pièces repliables** : chaque groupe d’équipements sous le plan peut être réduit ou rouvert en un clic, au clavier ou sur écran tactile. L’état de chaque pièce est indépendant et son contenu reste accessible avec un contrôle correctement annoncé aux technologies d’assistance.

## 0.9.3 — la section sous le plan suit l’ambiance, pièce par pièce

Demande utilisateur : « comme je suis en Audio-vidéo sur le plan, je devrais avoir tout l’audio-vidéo de l’étage rangé par pièce ; en Climat pareil, et en Lumières aussi : ça doit être rangé par pièce pour une lecture plus simple ».

- **La section suit le plan** : choisir **Lumières**, **Climat**, **Ouvrants** ou **Audio-vidéo** sur le plan 3D change la section en dessous — son titre, son icône et son contenu. Changer de niveau aussi : la section ne montre que le niveau affiché ; sur la vue empilée, toute la maison.
- **Rangé pièce par pièce** : les équipements sont regroupés sous le nom de leur pièce, avec son icône, dans l’ordre des pièces du plan. Quand plusieurs niveaux sont affichés, chaque pièce dit son niveau. En Lumières, les lampes hors du plan restent visibles dans un groupe **Hors du plan**.
- **Climat, Ouvrants et Audio-vidéo en un coup d’œil** : chaque appareil a sa tuile — le thermostat dit son mode et sa consigne à côté de la température mesurée, les sondes leur mesure, une porte **Ouverte** ou **Fermée**, un volet son pourcentage d’ouverture, un téléviseur ou une enceinte ce qui est lu. Un appui ouvre la fenêtre de détails de Home Assistant.
- Si aucune pièce du niveau n’a d’équipement de l’ambiance choisie, la section le dit simplement au lieu de rester vide.

## 0.9.2 — affichage corrigé sur iPhone

Retour utilisateur, captures d’un iPhone à l’appui : « l’affichage n’est pas correct sur certaines parties ».

- **En-tête** : la navigation débordait de sa carte et coupait le drapeau (les libellés « Accueil », « Lumières », « Pièces » sont plus larges avec les polices de l’iPhone). Sur téléphone, le drapeau passe sur la ligne du nom de la maison, où il y a de la place. Si les libellés ne tiennent toujours pas (petit écran, langue aux mots longs), seule la page affichée garde le sien, les autres gardent leur icône : c’est mesuré, pas fixé à une largeur.
- **Toute la maison** : les lignes des niveaux dépassaient à droite de la carte dès qu’un nom ou une température était long. Elles restent dans la carte ; le détail (« 14 pièces · lumières éteintes ») passe à la ligne au lieu d’être coupé.
- **Plan à plusieurs niveaux sur téléphone** : avec cinq niveaux, l’étiquette du niveau du haut disparaissait, cachée sous les onglets des niveaux. Le plan grandit avec le nombre de niveaux, la maison se place entre les onglets en haut et les ambiances en bas, et les étiquettes se rangent l’une sous l’autre dans l’ordre des niveaux, sans se chevaucher : toutes restent visibles.
- Nouveau test navigateur reproduisant la maison des captures (iPhone, cinq niveaux aux noms longs) ; captures de référence téléphone et tablette en portrait mises à jour.

## 0.9.1 — la langue se choisit sur le dashboard

Retour utilisateur sur 0.9.0 : « le choix de la langue doit être sur le dashboard, pas dans le Studio, pour que chaque utilisateur puisse choisir sa langue, et ça ne doit pas être un gros bouton, un bouton avec le drapeau de la langue suffira ».

- **Un petit drapeau** dans l’en-tête du dashboard montre la langue de l’interface : à côté de l’horloge sur grand écran, au bout de la navigation sur tablette et téléphone. Un clic ouvre les trois drapeaux, **Français**, **English**, **Русский** ; Échap ou un clic ailleurs le referme.
- **Chaque utilisateur choisit la sienne**, administrateur ou non : Home Assistant la garde pour lui, sur tous ses appareils. Tant qu’il n’a rien choisi, MP Nexus suit la langue de son profil Home Assistant. Le Studio, réservé aux administrateurs, n’a plus de menu de langue : il parle celle choisie sur le dashboard.
- Les drapeaux sont dessinés par MP Nexus : Windows affiche des lettres à la place des emoji de drapeau.
- Captures de référence de l’accueil mises à jour avec le drapeau.

## 0.9.0 — français, anglais et russe

Demande utilisateur : « est-ce qu’on peut ajouter un sélecteur de langue à cette interface, j’aimerais pouvoir choisir entre français, anglais et russe ».

- **Menu de langue** en haut du Studio, à côté de **Voir le dashboard** : **Automatique**, **Français**, **English**, **Русский**. Le changement est immédiat, sans recharger la page, et vaut pour tout MP Nexus : Studio, dashboard, cartes lumière, plan 3D, import Gemini et édition des niveaux.
- **Pour l’utilisateur, sur tous ses appareils** : Home Assistant garde le choix dans les données de l’utilisateur ; le navigateur en garde une copie pour s’ouvrir directement dans la bonne langue. **Automatique** (par défaut) suit la langue du profil Home Assistant : français et russe tels quels, anglais pour toute autre langue. Jusqu’ici, un profil en anglais voyait le plan 3D et le Studio en français.
- **Les noms restent les vôtres** : nom de la maison, pièces, niveaux et équipements ne sont jamais traduits. Les textes par défaut de l’accueil (accroche, sous-titre, citation, titre de section) suivent la langue tant qu’ils n’ont pas été modifiés ; le plan d’exemple et le « Niveau principal » du plan déduit des pièces aussi.
- **Nombres et dates** au format de la langue : horloge, surfaces (m² / м²), pourcentages. Les pluriels sont justes dans chaque langue, russe compris (1 комната, 3 комнаты, 5 комнат) ; « 1 pièces » devient « 1 pièce ».
- La fenêtre de configuration de l’intégration dans Home Assistant existe aussi en russe. Les noms de pièces proposés par Gemini restent en français, comme les remarques qu’il rédige lui-même ; celles de MP Nexus sont traduites.
- Les six captures de référence de l’accueil sont mises à jour (horloge au format français, « 1 pièce »).

## 0.8.4 — ambiances Ouvrants et Audio-vidéo sur le plan

Demande utilisateur : « en plus de Lumières et Climat il faudrait des boutons pour ouvrants et audio vidéo ».

- **Ouvrants** : une pièce dont une porte ou une fenêtre est ouverte (capteur d’ouverture, porte de garage, portail) passe au vert ; sinon, son halo bleu ciel est d’autant plus vif que ses volets, stores et rideaux laissent entrer le jour. Son étiquette dit **Ouverte** et la position de chaque volet. Sur toute la maison, chaque niveau dit ses ouvertures et ses volets ouverts (« 3 / 4 »), ou **Tout est fermé**.
- **Audio-vidéo** : une pièce dont le téléviseur ou l’enceinte joue a un halo violet, plus discret s’il est seulement allumé ou en pause. Son étiquette dit ce qui est lu, sinon **En pause** ou **Allumé** ; chaque niveau dit combien de lecteurs sont en lecture.
- **Une ambiance à la fois** : chaque étiquette ne lit plus que l’ambiance choisie. La position des volets et ce qui est lu, jusque-là toujours affichés, passent dans Ouvrants et Audio-vidéo ; Lumières ne garde que le point doré et Climat que la température. Une légende explique les couleurs de chaque ambiance.
- Chaque ambiance n’apparaît que si une pièce des niveaux affichés a de quoi la montrer ; Lumières reste toujours proposée. Sur téléphone, seule l’ambiance affichée garde son nom, les autres leur icône, pour que les quatre boutons tiennent sur le plan.

## 0.8.3 — le plan d’architecte reste sous le niveau

Retour utilisateur sur 0.8.2 : « je perds mon fond de plan ! ». **Modifier le plan** montrait les pièces sur une simple grille : l’image analysée par Gemini n’était gardée nulle part une fois le brouillon utilisé.

- **Gardé à l’import** : **Utiliser pour ce niveau** envoie l’image analysée à Home Assistant, avec sa place exacte sous les pièces. **Modifier le plan** l’affiche sous le niveau, comme dans le brouillon, et ses murs attirent les côtés des pièces.
- **Retrouvé pour un niveau déjà importé** : rangée **Fond de plan**, **Choisir le plan (PDF ou image)**. MP Nexus repère les murs dessinés et cale l’image seul, en cherchant l’échelle et la place qui posent le plus de côtés des pièces sur ces murs ; le message dit la part retrouvée.
- **Caler le fond** à la main si besoin : glisser le plan, **−5 %** à **+5 %** pour sa taille, Échap pour finir ; **Recaler automatiquement**, **Changer de plan**, **Afficher** et **Retirer le fond** complètent la rangée. **Appliquer au niveau** garde le fond avec les pièces, puis **Enregistrer**.
- **Confidentialité** : l’image est rangée dans `.storage/mp_glass_backdrops/` de Home Assistant, jamais sous `www`, rendue aux seuls administrateurs, et supprimée une fois qu’aucun niveau enregistré ne la montre plus. Le plan ne garde qu’un identifiant et la place de l’image (`backdrop`, champ facultatif du contrat).

## 0.8.2 — modifier le plan d’un niveau enregistré

Retour utilisateur : « je ne trouve pas de bouton modifier sur cette page pour modifier mon plan d’étage ». L’éditeur sur plan (déplacer, redimensionner, tracer, courber…) n’existait que dans la fenêtre du brouillon Gemini ; un plan enregistré, ou le plan par défaut, ne se corrigeait qu’en saisissant les sommets en mètres, repliés au bas de la pièce.

- **Modifier le plan** : à côté de **Niveau à modifier**, le bouton ouvre le niveau dans le même éditeur que le brouillon, en grand, sur une grille d’un mètre (trait plus marqué tous les 5 m) avec de la place autour de la maison pour dessiner. Tous les outils y sont : déplacer et redimensionner, **Forme libre**, déplacer un côté parallèlement, tourner, **Courber le côté**, **Arrondir l’angle**, **Ajouter une pièce**, **Tracer un contour**, supprimer, renommer, **Annuler**, zoom et **Aimantation**. Les côtés s’aimantent aux murs des autres pièces : une chambre élargie vient se coller exactement contre le mur de sa voisine. Un onglet **En 3D** montre le niveau tel qu’il sera.
- **Rien ne se perd** : chaque pièce garde son identifiant, sa pièce Home Assistant et ses équipements ; une pièce laissée telle quelle garde exactement sa forme. Portes et fenêtres restent sur leurs murs quand la pièce bouge ou change de taille, téléviseurs et enceintes suivent leur pièce. Ils apparaissent comme des marques : les glisser les déplace sans perdre leur nom, leur taille ni leurs volets, capteurs ou lecteur ; **Placer** en ajoute.
- **Appliquer au niveau** remplace les pièces du niveau, puis **Enregistrer** dans le Studio. Fermée avant, la fenêtre garde les modifications dans une carte (**Reprendre**, **Appliquer au niveau**, **Abandonner**).
- **Modifier sa forme sur le plan**, dans la pièce à modifier sous le plan 3D, ouvre l’éditeur sur cette pièce, déjà sélectionnée.

## 0.8.1 — portes, fenêtres et appareils placés sur le brouillon

Retour utilisateur sur 0.8.0 : « il est plus facile pour moi de placer les fenêtres, portes, etc. depuis le brouillon avec le plan visible ». Jusqu’ici, ils ne se plaçaient qu’après **Utiliser pour ce niveau**, pièce par pièce sous le plan 3D, loin du plan d’architecte qui les montre.

- **Placer** : dans la fenêtre du brouillon, onglet **Sur le plan d’origine**, une nouvelle rangée propose **Porte**, **Fenêtre**, **Porte-fenêtre**, **Téléviseur** et **Enceinte**. Une porte ou une fenêtre se trace le long d’un mur, d’un bord à l’autre de l’ouverture dessinée : elle se pose sur le côté de la pièce le plus proche, à la largeur tracée. Touché sans glisser, le mur la reçoit à sa largeur usuelle. Un téléviseur ou une enceinte se pose d’un toucher dans sa pièce. Le mode reste actif pour la suivante ; Échap le termine sans fermer la fenêtre.
- **Corriger** : chaque élément garde une marque de sa couleur, à glisser pour le déplacer (une ouverture se recale sur le mur le plus proche). Suppr ou **Retirer** l’enlève, **Annuler** revient sur les placements comme sur les pièces. La liste sous le plan donne la pièce de chacun et la largeur des ouvertures ; un élément hors des pièces est signalé **à replacer**. L’onglet **En 3D** les montre déjà.
- **Utiliser pour ce niveau** les reprend dans leurs pièces et relie d’office ce qui est sans ambiguïté : la seule fenêtre d’une pièce à son seul volet et à son seul capteur de fenêtre, sa seule porte à son seul capteur de porte, son seul téléviseur et sa seule enceinte à leur lecteur. Le message dit combien ont été repris et reliés ; les autres se relient toujours dans la pièce, sous le plan 3D.
- Placer depuis la pièce, sous le plan 3D du Studio, reste possible pour un plan déjà enregistré.

## 0.8.0 — portes, fenêtres, volets et audio-vidéo sur le plan

Demande utilisateur : pouvoir ajouter les ouvrants (portes, fenêtres, portes-fenêtres) pour gérer volets roulants, stores et rideaux, ainsi que les téléviseurs et haut-parleurs pour l’audio-vidéo, le tout harmonisé avec le reste de MP Nexus.

- **Portes, fenêtres, portes-fenêtres** : dans **Studio → Plan 3D**, chaque pièce reçoit ses ouvertures. **Porte**, **Fenêtre** ou **Porte-fenêtre** l’ajoute à sa taille usuelle, puis on touche sur le plan 3D le mur qui la reçoit. Mur, position le long du mur, largeur, hauteur et allège se règlent aussi dans la liste ; les murs y sont décrits par leur orientation sur le plan et leur longueur (« Mur 2 · à droite · 4 m »).
- **Volets roulants, stores, rideaux** : chaque ouverture se relie à ses volets, stores et rideaux et à ses capteurs d’ouverture. Sur le plan, la porte ou la fenêtre est dessinée dans son mur avec ses vantaux, qui pivotent vers la pièce quand le capteur la dit ouverte. Le volet roulant descend dehors avec ses lames, le store dedans, les rideaux se ferment des deux côtés, chacun à sa position réelle. Murs abaissés, les ouvertures deviennent des traits au sol, avec l’arc de chaque vantail de porte.
- **Fiche de la pièce** : une section **Portes et fenêtres** donne l’état de chacune (Ouverte, Fermée) et, en dessous, ouvrir, arrêter, fermer, la position et l’inclinaison des lames d’un store orientable. **Tout ouvrir / Tout fermer** commande en une fois les volets de la pièce, du niveau (Vue d’ensemble, avec le nombre de volets ouverts) ou de la maison. Portes de garage, portails, portes motorisées et clapets n’en font jamais partie : ils restent commandés un par un.
- **Téléviseurs et enceintes** : ils se placent dans la pièce d’un toucher sur le plan, reliés à leur lecteur Home Assistant (le premier de la pièce de même nature est proposé). Le plan dessine un écran sur pied ou une colonne d’enceinte, allumés ou en lecture ; ce qui est lu s’affiche sous le nom de la pièce. La fiche permet d’allumer et éteindre, lecture/pause, pistes précédente et suivante, volume, sourdine et source, chacune seulement si le lecteur la propose.
- **Pièces reliées** : les lecteurs multimédias d’une pièce Home Assistant s’affichent d’eux-mêmes dans sa pièce du plan, comme lumières et volets. Une fenêtre ouverte s’affiche sur l’étiquette de sa pièce.
- **Modifier une pièce** : ajouter ou retirer un sommet garde les ouvertures sur leurs murs ; une ouverture qui n’est plus près d’un mur est retirée, avec un message. Un niveau réimporté par Gemini reprend les ouvertures des pièces de même nom.
- Une modification du Studio qui ne change pas les contours (nom, association, ouverture placée) ne recadre plus la caméra du plan.
- **Contrat** : une pièce peut porter `openings` et `media`, vérifiés côté navigateur, intégration et worker. Les plans enregistrés avant cette version restent valides et inchangés. Gemini ne reconnaît pas encore les ouvertures sur un plan importé : elles se placent à la main.

## 0.7.21 — plan plus grand, pièces arrondies en deux gestes

Demande utilisateur : « je voudrais cette fenêtre plus grande pour avoir le plan en plus grand », et « le bouton [Courber le côté] est présent mais inactif ». Le bouton ne s’activait que sur une pièce déjà passée en **Forme libre** et dont on avait touché un côté. Or la plupart des pièces sont des rectangles : il restait donc grisé.

- **Fenêtre plus grande** : quand le brouillon se corrige sur son plan, la fenêtre de résultat prend toute la largeur de l’écran (1 800 px au plus) au lieu de 920 px. Le plan occupe presque toute la hauteur au lieu de la moitié. L’onglet **En 3D** profite de la même place. La fenêtre de progression et celle d’erreur ne changent pas.
- **Courber le côté** : actif dès qu’une pièce est sélectionnée, rectangle compris. Sans côté sélectionné, il attend le côté à courber : les côtés s’éclairent, et le côté touché se bombe vers l’extérieur en quart de cercle. Un rectangle reçoit d’abord son contour. Échap abandonne sans fermer la fenêtre. Un côté déjà sélectionné est courbé aussitôt, comme avant.
- **Arrondir l’angle** : nouveau bouton, sur le même principe. L’angle touché est remplacé par un arc tangent à ses deux murs, à partir d’un tiers du plus court des deux. Le rond au milieu de l’arc règle ensuite le rayon. La surface perd seulement le coin au-delà de l’arc.
- Les aides sous la barre d’outils indiquent ces deux boutons dès qu’une pièce est sélectionnée.

## 0.7.20 — en-tête lisible sur téléphone en paysage

Sur un écran d’environ 844 px de large (téléphone tenu en paysage), le nom de la maison passait sous les boutons de navigation : **Accueil** en cachait la fin. Le défaut existait déjà en 0.7.3.

- **Nom de la maison** : il ne déborde plus de sa place, à aucune largeur. S’il est trop long pour la ligne, il se termine par « … », comme la ligne « Home Assistant · MP Nexus » en dessous, au lieu de passer sous la navigation ou hors de l’en-tête.
- **Personnaliser** : jusqu’à 960 px de large, le bouton ne montre plus que son icône, comme il le faisait déjà jusqu’à 820 px. Sur téléphone en paysage, « Maison de démonstration » tient ainsi en entier à côté de la navigation, toujours sur une seule ligne. Le bouton garde son info-bulle « Personnaliser MP Nexus ».
- Téléphone en portrait, tablette, bureau et écran mural ne changent pas : leurs captures de référence restent identiques au pixel près. Seule celle du téléphone en paysage a été régénérée, et le test visuel vérifie maintenant aussi que le nom est entier et ne touche pas la navigation, aux six largeurs.

## 0.7.19 — captures de référence à jour

Maintenance : le dashboard ne change pas. Les six tests visuels de l’accueil (`tests/browser/light.spec.ts`) échouaient : leurs captures de référence dataient de 0.7.3.

- **Page plus haute de 56 px** sur téléphone (portrait et paysage) et tablette en portrait : c’est le bouton **Tout est éteint** ajouté en 0.7.13 à la fiche « Vue d’ensemble » (44 px de haut, 12 px de marge). Sur tablette en paysage, bureau et écran mural, la fiche est à côté du plan et s’allonge sans changer la hauteur de la page. La barre Home Assistant transparente (0.7.7) n’y est pour rien : la page de démonstration n’en a pas.
- **Plan** : les autres écarts viennent des murs en vitre (0.7.10) et des étiquettes sans point bleu, sans sélecteur Lumières / Climat quand aucune pièce ne mesure la température (0.7.9).
- Les captures ont été régénérées puis vérifiées une à une : le rendu est celui voulu par ces versions, et les tests passent de nouveau d’un lancement à l’autre.

## 0.7.18 — niveaux alignés sur leur centre

Demande utilisateur : « ce serait mieux d’aligner les plans par leur point central, l’affichage en cas de superficie différente aura un meilleur rendu ». Sur une maison dont les niveaux n’ont ni la même superficie ni la même origine, la pile partait en escalier : chaque niveau restait là où il avait été dessiné.

- **Tous les niveaux** : chaque niveau est maintenant amené sur le milieu de la maison avant d’être empilé. Un sous-sol plus petit que le rez-de-chaussée, ou un étage importé depuis son propre plan, se pose au centre de la pile au lieu de déborder d’un côté.
- Le milieu d’un niveau est celui de son emprise, murs courbes compris ; les pièces d’un même niveau gardent leurs positions les unes par rapport aux autres, et l’écart entre niveaux suit l’emprise ainsi recentrée.
- Seul l’affichage de **Tous** est concerné : le plan enregistré, les coordonnées des pièces et la vue d’un niveau seul ne changent pas.

## 0.7.17 — supprimer un plan, supprimer un niveau

Demande utilisateur : « une fois les plans enregistrés, je ne sais pas comment le modifier ou le supprimer ». Le Studio savait ajouter un niveau et supprimer une pièce, mais rien ne retirait un niveau ni le plan lui-même : décocher **Afficher le plan sur l’accueil** ne faisait que le masquer.

- **Supprimer le plan** : dans **Plan 3D**, à côté de **Repartir du plan par défaut**, un bouton retire le plan enregistré après confirmation. MP Nexus repart alors du plan déduit de vos pièces Home Assistant, celui qui s’affiche quand rien n’est enregistré.
- **Supprimer ce niveau** : à côté de **Ajouter un niveau**, retire le niveau affiché avec ses pièces, après confirmation. Le bouton reste grisé sur un plan d’un seul niveau : un plan garde toujours un niveau.
- Les deux suppressions passent par une fenêtre de confirmation qui dit ce qui est perdu, et rien n’est retiré tant que **Enregistrer** n’a pas été cliqué dans le Studio : quitter le Studio sans enregistrer laisse le plan intact.

## 0.7.16 — revenir sur un brouillon

Demande utilisateur : « je ne sais pas comment modifier le brouillon ». La fenêtre de résultat fermée par mégarde (touche Échap), le brouillon restait à l’écran mais plus rien ne permettait de le corriger.

- **Modifier le brouillon** : sur la carte « Brouillon IA · non enregistré », un bouton rouvre la fenêtre de résultat directement sur **Sur le plan d’origine**, là où les pièces se déplacent, se redimensionnent, se renomment, s’ajoutent et se suppriment. Aucune nouvelle analyse n’est lancée : ni quota Gemini consommé, ni plan renvoyé à Google, et les corrections déjà faites restent en place avec leur historique d’annulation.
- Quand l’image analysée n’est plus disponible, le bouton s’appelle **Revoir le brouillon** et rouvre l’aperçu 3D seul.
- **Ignorer**, depuis la carte, libère maintenant l’image analysée et affiche le même message que dans la fenêtre.

## 0.7.15 — murs courbes et pièces en biais

Demande utilisateur : sur un vrai plan, certaines pièces sont arrondies ou dessinées dans une autre orientation ; il faut pouvoir les reproduire pour que la 3D soit fidèle.

- **Murs courbes** : chaque côté d’une pièce peut être courbé, du mur légèrement bombé au demi-cercle. Dans la fenêtre de résultat, toucher un côté puis **Courber le côté** le bombe vers l’extérieur en quart de cercle ; le rond au milieu du côté règle ensuite la courbure au doigt, en s’aimantant sur le mur droit, le quart de cercle, le demi-cercle et les raccords tangents aux murs voisins (couloir aux bouts arrondis, angle arrondi). **Redresser le côté** revient au mur droit.
- **En 3D** : un mur courbe est une paroi d’un seul tenant qui suit sa courbe, sans facettes, ses lignes du haut et du pied comprises ; partagé par deux pièces, il n’est dessiné qu’une fois. Sols, halos, surfaces et cotes suivent la courbe exacte.
- **Pièces en biais** : la marque **⟳** à côté de la pièce sélectionnée la fait tourner autour de son milieu. L’angle s’affiche pendant le geste et s’aimante sur les axes de l’image comme sur **les directions des murs du plan** : un corps de bâtiment dessiné de travers se met exactement dans son axe. Une pièce au bord du plan rentre dedans en tournant.
- **Déplacer un côté** : glisser un côté du contour le déplace parallèlement à lui-même, ses angles suivant les murs voisins, qui gardent leur direction. Une pièce inclinée garde ses angles droits pendant qu’on ajuste sa largeur ou sa profondeur.
- **Aimantation en biais** : MP Nexus repère aussi les murs du plan qui ne suivent pas les bords de l’image, en tournant l’image dans les directions où ses traits sont les plus nombreux. Un point se pose sur le croisement des deux repères les plus proches — murs droits ou en biais, bords et angles des autres pièces, directions du plan — au lieu d’être rabattu sur les axes.
- **Analyse** : Gemini rend désormais un contour dès qu’une pièce n’est pas un rectangle droit (forme en L, pièce inclinée, mur courbe suivi point par point). Une suite de points qui tournent régulièrement le long d’un même cercle devient un arc ; les angles francs et les pans coupés d’un bow-window restent des angles. L’alignement automatique des murs ne rabat plus sur les axes un mur en biais ou une courbe.
- **Murs partagés en biais** : deux pièces séparées par l’épaisseur d’un mur partagent une seule cloison quelle que soit sa direction ; les angles suivent leurs deux murs et restent droits. Seul l’affichage change.
- **Studio** : sous **Corriger les sommets**, une colonne donne la courbure du côté qui part de chaque sommet (0 pour un mur droit, 1 pour un demi-cercle, négatif de l’autre côté).
- **Contrat** : une pièce peut porter `arcs`, une valeur par côté, bornée au demi-cercle et vérifiée côté navigateur, intégration et worker. Les plans enregistrés avant cette version restent valides et inchangés.

## 0.7.14 — tous les niveaux d’un coup d’œil

Demande utilisateur : voir les niveaux de la maison superposés dans la vue plan pour connaître d’un coup d’œil l’état de chacun, puis arriver sur la vue actuelle en choisissant un niveau.

- **Tous les niveaux** : une maison de plusieurs niveaux s’ouvre sur tous ses niveaux en 3D, superposés du plus bas au plus haut et assez écartés pour voir l’intérieur de chacun. Les halos restent visibles sur chaque niveau : lumières allumées, ou températures en mode Climat. Seul l’affichage les écarte ; les hauteurs du plan enregistré ne changent pas.
- **L’état de chaque niveau à côté de lui** : son nom, un point doré si une lumière y est allumée, le nombre de lumières allumées (« Tout est éteint » sinon) et, en mode Climat, la température de sa pièce la plus fraîche à sa plus chaude.
- **Choisir un niveau** : le toucher sur le plan, toucher son étiquette, son onglet ou sa ligne dans la fiche : la caméra plonge sur ce niveau et la vue habituelle du niveau prend le relais, avec ses pièces et leurs commandes. L’onglet **Tous**, en tête des niveaux, y ramène en reculant depuis le niveau quitté. Survoler un niveau l’éclaire et estompe les autres.
- **Fiche Toute la maison** : nombre de niveaux et de pièces, surface, lumières allumées, **Éteindre toute la maison** en une commande (lumières des pièces du plan uniquement), puis chaque niveau du plus haut au plus bas avec ses pièces, ses lumières et ses températures.
- La vue de tous les niveaux a sa propre vue enregistrée (appui long sur **Recentrer**), distincte de celle de chaque niveau. La vue de dessus n’y est pas proposée : les niveaux s’y cacheraient. Sur téléphone, la maison se décale pour laisser la place aux étiquettes.
- **Studio** : le niveau ouvert sur le plan devient le **Niveau à modifier**.
- Une maison d’un seul niveau et l’aperçu d’un import restent inchangés.

## 0.7.13 — éteindre tout un niveau

Demande utilisateur : un bouton dans la fiche « Vue d’ensemble » pour éteindre tout le niveau.

- **Éteindre tout le niveau** : sous le compteur de lumières, un bouton éteint d’un appui toutes les lumières allumées des pièces du niveau affiché, en une seule commande Home Assistant. Seules les lumières associées aux pièces du plan sont concernées ; volets, thermostats et autres équipements ne sont pas touchés.
- Quand plus rien n’est allumé, le bouton indique **Tout est éteint** et reste inactif. Il n’apparaît pas sur un niveau sans lumière.

## 0.7.12 — version de l’intégration alignée

Retour utilisateur après la mise à jour 0.7.11.

- **Cause** : 0.7.11 n’avait pas mis à jour la version dans `const.py`. Home Assistant continuait donc d’annoncer 0.7.10 et de servir le dashboard sous l’adresse de 0.7.10 : un navigateur pouvait garder l’ancien fichier en cache et chercher le module 3D de 0.7.10, supprimé par la mise à jour (plan 3D indisponible), et le Studio demandait sans fin de recharger la page.
- **Correction** : la même version, 0.7.12, dans le paquet, le manifeste et `const.py`. Un test vérifie désormais que ces versions et le dashboard compilé concordent avant chaque publication.
- Aucune autre modification : la vue enregistrée de 0.7.11 est inchangée.

## 0.7.11 — la vue du plan, enregistrée

Demande utilisateur : pouvoir enregistrer la position actuelle du plan en maintenant le bouton Recentrer appuyé, pour la rappeler ensuite d’un simple appui, avec une fenêtre de validation.

- **Appui long sur Recentrer** : garder le bouton appuyé une demi-seconde (ou faire un clic droit dessus) ouvre une fenêtre qui demande si la maison, telle qu’elle est cadrée à l’écran, doit devenir la vue du niveau. Rien n’est enregistré sans **Enregistrer**.
- **Un appui la rappelle** : une fois la vue enregistrée, le bouton y ramène — angle, zoom et position — au lieu du cadrage par défaut, et un point bleu le signale. Le niveau s’ouvre également sur cette vue.
- **La remplacer ou l’oublier** : un nouvel appui long propose d’enregistrer la vue courante à la place, ou d’**oublier la vue enregistrée** pour revenir au cadrage automatique.
- Chaque niveau garde sa propre vue ; **Vue de dessus** continue de donner le cadrage standard. Les vues sont gardées dans le navigateur, sans rien changer au plan enregistré ni aux autres appareils.

## 0.7.10 — des murs nets

Demande utilisateur : des murs moins brouillons sur le plan 3D.

- **Une cloison entre deux pièces, pas deux murs** : un plan lu sur un dessin garde l’épaisseur du mur entre deux pièces voisines. Chacune avait donc son propre mur, épais et lumineux comme un mur extérieur, d’où les doubles traits. Les côtés distants de moins de 30 cm sont désormais réunis au milieu de cette épaisseur : les voisines partagent une seule cloison, plus fine. Seul l’affichage change ; le plan enregistré, les surfaces et le Studio restent tels quels.
- **Plus de contours de boîtes** : chaque morceau de mur était une boîte dont les 12 arêtes étaient tracées, avec des traits parasites à chaque jonction et à chaque coupure d’un mur. Un mur est maintenant une paroi de verre soulignée en haut et au pied ; ses morceaux et les murs qui se rejoignent se raccordent sans couture. Un trait vertical marque seulement les angles de la maison.
- **Vue de dessus sans perspective** : vus d’au-dessus avec l’objectif du plan 3D, les murs penchaient vers l’extérieur, d’où le haut et le pied de chaque mur décalés et les diagonales aux angles. La vue de dessus utilise un objectif quasi sans perspective : elle se lit comme un plan. Zoom, rotation et recentrage fonctionnent comme avant ; quitter la vue de dessus rend la perspective.
- Un plan qui change pendant la vue de dessus y reste cadré au lieu de revenir à la vue 3D.

## 0.7.9 — étiquettes du plan plus lisibles

Demande utilisateur : améliorer l’affichage des noms de pièce sur le plan 3D et ne plus proposer de température vide quand aucune entité n’est liée.

- **Température seulement là où elle se mesure** : en mode Climat, une pièce sans capteur de température ni thermostat qui mesure la pièce n’affiche plus « 🌡 — », seulement son nom. « — » reste pour un capteur lié mais hors ligne, avec l’infobulle « Température indisponible ».
- **Pas de mode Climat vide** : si aucune pièce du niveau ne mesure sa température, les boutons Lumières / Climat et la légende ne sont plus affichés ; le plan montre les lumières.
- **Étiquettes plus nettes** : le nom tient sur une ligne dans une pastille de verre compacte, un peu plus grande et plus contrastée. Une deuxième ligne n’apparaît que s’il y a une valeur à lire (température, volets). Le point bleu présent sur chaque pièce disparaît : seul reste le point doré d’une lumière allumée, et seulement en mode Lumières, où il ne se confond plus avec la légende des températures. Un nom trop long se termine par « … », en entier au survol, et une étiquette près du bord du plan garde sa largeur.
- Sur l’étiquette de la pièce sélectionnée, la température garde un fond sombre : un bleu sous 18 °C reste lisible.

## 0.7.8 — bandeau noir, suite

Retour utilisateur : après 0.7.7, la flèche retour et le titre ont disparu mais le bandeau noir reste en haut des sous-vues.

- **Cause** : 0.7.7 rendait la barre de Home Assistant transparente. Sur l’installation réelle, une autre règle continue de la peindre (un thème ou un module peut le faire, y compris en `!important`, sur la barre ou sa toolbar), alors que Home Assistant seul la laisserait transparente.
- **Correction** : sur les vues MP Nexus, la barre est désormais masquée, pas seulement transparente. Seules ses actions (recherche, Assist, modification) et, sur téléphone, le bouton du menu latéral restent visibles. Ce qui la peindrait ne s’affiche plus, et les clics au-dessus du contenu défilé atteignent MP Nexus.
- Mode édition et autres dashboards : inchangés.

## 0.7.7 — plus de bandeau noir sur les sous-vues

Demande utilisateur : retirer le bandeau noir affiché en haut des pages Lumières, Pièces, des pièces et de l’Inventaire.

- Ce bandeau était la barre de Home Assistant, opaque sur une sous-vue avec sa flèche retour et le titre de la vue. Sur les vues MP Nexus, elle est désormais transparente comme sur l’accueil : le fond passe dessous et seules restent ses actions (recherche, Assist, modification). La flèche retour et le titre, redondants avec l’en-tête MP Nexus, ne sont plus affichés ; le retour du navigateur ramène toujours à la page précédente.
- En mode édition, la barre de Home Assistant reprend son aspect habituel. Les autres dashboards ne sont pas concernés.

## 0.7.6 — cause trouvée : le registre des éléments remplacé

Retour utilisateur : après 0.7.5, `Timeout waiting for strategy element ll-strategy-dashboard-mp-glass to be registered` aussi sur ordinateur.

- **Cause, observée sur l’installation réelle** : un module HACS charge le polyfill `scoped-custom-element-registry`, qui remplace le registre des éléments du navigateur (`window.customElements`) par un nouveau registre ignorant tout ce qui a été déclaré avant lui. MP Nexus, chargé très tôt, s’y trouvait donc absent, et Home Assistant l’y attendait en vain. L’erreur dépendait de l’ordre de chargement, d’où son côté aléatoire, surtout sur tablette et téléphone.
- **Correction** : MP Nexus déclare à nouveau sa stratégie, ses vues, ses cartes et son plan dans tout registre qui remplace le précédent. Même si c’est après les 5 s d’attente, le dashboard remplace l’erreur de lui-même. Aucune ressource ni réglage à ajouter.
- Téléchargement de l’interface : une nouvelle génération du dashboard sur la même page ne réessaie plus des adresses déjà en échec.
- Page de diagnostic : message explicite quand elle est ouverte comme fichier local plutôt que depuis Home Assistant.

## 0.7.5 — le dashboard se rattrape seul

Retour utilisateur : l’erreur `Timeout waiting for strategy element ll-strategy-dashboard-mp-glass to be registered` persiste après 0.7.4.

- **Rattrapage automatique** : si la stratégie est déclarée après l’abandon de Home Assistant (5 s), MP Nexus remplace l’erreur par le dashboard à la mise à jour d’état suivante, sans recharger la page. Home Assistant interroge pour cela la stratégie à chaque mise à jour.
- **Anciennes tablettes** : le bootstrap utilisait une syntaxe (`??=`) illisible par iOS 12 et 13 ou les vieilles WebView Android. La stratégie n’était alors jamais déclarée, d’où l’erreur de délai. Il est désormais compilé pour ES2017. Si l’interface elle-même ne peut pas s’exécuter (il faut au minimum Chrome 107, Safari 16 ou Firefox 104), le dashboard l’indique avec le nom du navigateur au lieu de l’erreur de délai.
- **Page de diagnostic** : `/mp_glass_static/diagnostic.html`, à ouvrir sur l’appareil concerné, affiche sans console le navigateur, le téléchargement et la déclaration de la stratégie, et le chargement de l’interface ([dépannage](docs/TROUBLESHOOTING.md)).

## 0.7.4 — chargement fiable sur tablette et téléphone

Retour utilisateur : `Timeout waiting for strategy element ll-strategy-dashboard-mp-glass to be registered`, par moments, sur tablette et téléphone.

La stratégie était déjà déclarée par un bootstrap sans import, avant le chargement du bundle principal. L’erreur venait du moment où ce bootstrap est ajouté aux pages, et de la reprise après un échec réseau :

- Home Assistant sert les pages avant d’avoir chargé les intégrations personnalisées et n’ajoute le bootstrap qu’aux pages servies ensuite. MP Nexus l’ajoutait à la fin de son démarrage, après la lecture de son schéma et de son projet : il l’ajoute désormais en tout premier, ce qui réduit fortement la période pendant laquelle une page ouverte au démarrage de Home Assistant n’a pas la stratégie.
- Changer les options de MP Nexus recharge l’intégration : le bootstrap était retiré puis remis, et une page ouverte entre-temps affichait l’erreur. Il reste désormais en place ; il n’est retiré qu’à la suppression de l’intégration.
- Un échec de téléchargement du bundle principal (réseau qui revient après la veille, connexion lente) laissait le dashboard en erreur jusqu’au rechargement de la page. MP Nexus réessaie seul, sous une nouvelle adresse, pendant une quinzaine de secondes.
- Pendant un démarrage ou un rechargement de l’intégration, le dashboard attend MP Nexus (jusqu’à 20 s) au lieu d’échouer. Home Assistant garde son écran de chargement pendant ce temps.
- Diagnostic dans la console JS : `[MP Nexus x.y.z] stratégie du dashboard enregistrée (… ms après l’ouverture de la page)`, puis `dashboard demandé par Home Assistant`. Leur absence sur un appareil indique que la page a été ouverte avant le chargement de MP Nexus ([dépannage](docs/TROUBLESHOOTING.md)).

## 0.7.3 — pièces sous le plan

Demande utilisateur : toujours afficher les pièces sous le plan, sur une seule ligne.

- Sur grand écran, la liste des pièces quitte la colonne de droite, où elle s’étalait sur plusieurs lignes au-dessus de la fiche. Elle se place sous le plan, à sa largeur, et la fiche de la pièce ou du niveau remonte en haut de la colonne de droite. Sur téléphone, l’ordre ne change pas : plan, pièces, fiche.
- La liste reste sur une seule ligne quel que soit l’écran. Un fondu signale de chaque côté les pièces cachées ; à la souris, des flèches font défiler la liste, au doigt on la fait glisser. Une pièce choisie sur le plan est ramenée dans la partie visible de la liste.

## 0.7.2 — sans barre d’onglets

Demande utilisateur : retirer la barre de navigation affichée en bas de l’écran.

- Cette barre était celle des onglets de vues de Home Assistant (Accueil, Lumières, Pièces, une par pièce, Inventaire). Hormis l’accueil, toutes les vues du dashboard sont désormais des sous-vues : Home Assistant ne dessine plus sa barre d’onglets. On navigue avec l’en-tête MP Nexus (Accueil, Lumières, Pièces). Sur une sous-vue, la flèche retour de Home Assistant ramène à la page précédente.
- L’Inventaire, qui n’était accessible que par cette barre, s’ouvre depuis une tuile à la fin de la page Pièces.

## 0.7.1 — halo plus doux

- Halo du plan 3D : diffusion plus douce, cœur légèrement éclairci et fondu progressif à proximité de chaque mur, y compris dans les pièces concaves. Le centre lumineux reste dans la pièce et la teinte uniforme du sol allumé est plus discrète.

## 0.7.0 — associations en un clic

Demande utilisateur : simplifier l’association des entités avec le dashboard et le plan. Une seule règle désormais : **chaque pièce du plan est reliée à une pièce Home Assistant, et ses équipements suivent**.

- **Équipements automatiques** : une pièce du plan reliée à une pièce Home Assistant affiche d’elle-même ses lumières, volets, thermostats, capteurs de température et d’humidité, ouvertures et présences (12 au maximum), recalculés à chaque ouverture du dashboard. Un équipement ajouté ensuite à la pièce Home Assistant apparaît sans passer par le Studio. Les entités de diagnostic et de réglage, l’énergie et les autres capteurs restent hors du plan.
- **Associer automatiquement** (Studio → Plan 3D → Pièces Home Assistant) : relie les pièces par leur nom, accents, abréviations des plans (SDB, CH., W.C., Dgt, Cuis., Séj.) et noms anglais compris, puis rapproche les pièces de même nature restées seules (« Séjour » et « Salon », « Entrée » et « Couloir »). Une pièce n’est reliée que si elle et la pièce Home Assistant sont chacune le seul choix de l’autre ; un niveau nommé comme un étage Home Assistant ne regarde que ses pièces. Les listes choisies à la main passent en automatique seulement si aucun équipement ne s’en retire. Chaque pièce non reliée propose aussi **Relier à « … »** d’un clic.
- **Import d’un niveau** : les pièces importées sont reliées de la même façon, après la reprise des pièces de même nom.
- **Un seul endroit pour les deux** : dans la fiche d’une pièce, chaque équipement peut être déplacé vers une autre pièce ou masqué, et **Ajouter un équipement** propose d’abord ceux qui n’ont pas de pièce. Ces choix sont ceux de la section Équipements : ils changent aussi les pages de pièce du dashboard, et s’affichent avant l’enregistrement.
- **Choisir à la main** fige la liste d’une pièce ; **Suivre la pièce Home Assistant** y revient. Les plans enregistrés gardent leurs listes, rien n’est retiré sans action.
- **Plan par défaut** : ses pièces suivent leur zone, capteurs compris ; aucune liste n’y est plus enregistrée.
- Toucher une pièce sur le plan 3D du Studio l’ouvre dans l’éditeur, placé désormais juste sous le plan.
- Studio → Équipements : la liste « À vérifier » inclut les volets, thermostats et capteurs du plan sans pièce, et une pièce choisie s’applique aussitôt.

## 0.6.1 — Studio utilisable en HTTP

Retour utilisateur : **Utiliser pour ce niveau** restait sans effet dans la fenêtre de résultat.

- Home Assistant ouvert en `http://` (adresse IP, `homeassistant.local`) n’est pas un contexte sécurisé : le navigateur n’y fournit pas `crypto.randomUUID`, utilisé pour identifier les pièces importées. Le clic échouait donc en silence. Les identifiants de pièces et de niveaux sont désormais tirés de `crypto.getRandomValues`, disponible partout.
- Même correction pour **Ajouter une pièce** et **Ajouter un niveau**, qui échouaient de la même façon en HTTP.

## 0.6.0 — précision du plan et ambiances interactives

- Zoom du plan d’origine de 100 à 800 % : boutons, molette centrée sous le pointeur, pincement, déplacement et retour à la vue entière. Les poignées restent à taille constante ; l’aimantation se désactive pour les corrections fines.
- Les corrections manuelles conservent leurs coordonnées et l’échelle de l’analyse. Le serveur n’aligne plus à nouveau les petits écarts après une retouche.
- Ajustement aux murs étendu aux contours concaves. Seuil de contraste adapté aux plans gris ; les fragments superposés d’un mur ne comptent plus plusieurs fois dans la détection. Consignes Gemini renforcées pour les décrochements, couloirs et limites ambiguës.
- Halos lumineux doux contenus dans les contours des pièces, intensité liée à la luminosité des éclairages associés.
- Mode Climat : températures sur le plan et halos selon une échelle commune. Capteur dédié prioritaire, thermostat en repli ; valeurs indisponibles exclues, conversion °F/°C pour les couleurs.
- Volets : symbole de tablier et pourcentage ouvert sur le plan, ouverture/arrêt/fermeture et réglage de position dans la fiche, selon les fonctions disponibles. Une position inconnue reste signalée comme inconnue.
- Associations par cases à cocher et recherche, 12 équipements maximum, capteur de température principal sélectionnable, associations indisponibles conservées. Volets inclus dans les plans par défaut.

## 0.5.0 — pièces en forme libre

Retour sur l’import réel : les zones rectangulaires ne suivent pas les pièces en L ni les découpes du plan.

- **Forme libre** : sur une pièce sélectionnée, un point à chaque angle du contour affiché. Glisser un point, ajouter un point avec le **+** au milieu d’un côté, retirer un point (double toucher, dépôt sur son voisin, **Supprimer le point** ou Suppr). **Rectangle** revient au rectangle.
- **Tracer un contour** : nouvelle pièce dessinée angle par angle ; fermer sur le premier point, par un double toucher ou **Terminer le contour** ; Retour arrière retire le dernier point.
- **Aimantation des points** : sur chaque axe, vers les murs du plan, les bords et angles des autres pièces et les points voisins, pour des côtés d’équerre sans précision au pixel.
- **Géométrie** : les contours aux côtés horizontaux et verticaux (L, T, U) partagent la grille de découpage des rectangles, sans chevauchement ; la boîte d’une pièce suit son contour.
- **Murs sur les petits plans** : l’image est agrandie jusqu’à 1 200 px avant la recherche des murs, pour trouver les murs de 2 px d’épaisseur (les traits fins restent ignorés).
- Barre d’outils de taille constante : le plan ne bouge plus sous le pointeur quand on change de mode ; noms placés dans la partie la plus large de chaque pièce.

## 0.4.2 — modèle choisi avant l’analyse

- Studio → Plan 3D : sélecteur **Modèle d’analyse** à côté du fichier et de la page, en mode direct : Gemini 3.8 Flash (le plus précis) ou Gemini 3.5 Flash-Lite (le plus rapide). Le réglage des options de l’intégration est présélectionné et signalé « réglage par défaut » ; le navigateur retient ensuite le dernier choix.
- **Réessayer avec** l’autre modèle, après une surcharge ou un quota, le laisse sélectionné pour les analyses suivantes.
- Un modèle personnalisé des options reste proposé en premier ; en mode add-on, le Studio indique que le modèle est celui de l’add-on.
- Option de l’intégration renommée « Modèle d’analyse des plans par défaut ».

## 0.4.1 — quota Gemini expliqué

Retour d’essai de la 0.4.0 : `HTTP 429 RESOURCE_EXHAUSTED You exceeded your current quota…`, détail coupé avant de dire quel quota était atteint.

- Le détail Google du quota est lu (quota par minute ou par jour, en requêtes ou en jetons, limite, modèle, délai conseillé) et affiché en une ligne courte au lieu du message tronqué.
- Quota du jour épuisé : la fenêtre d’échec donne l’heure locale de son renouvellement (minuit en Californie, par exemple « demain à 9 h ») et met en avant **Réessayer avec** l’autre modèle, qui a son propre quota. Toujours d’un clic, jamais automatiquement.
- Limite par minute : **Réessayer** décompte le délai conseillé par Google.
- Modèle sans quota gratuit dans le projet (limite 0) signalé comme tel.
- Lien **Voir vos quotas Gemini** vers la page de consommation de Google.

## 0.4.0 — pièces détectées modifiables

Retour sur l’import réel de la 0.3.1 (13 pièces, 136 m², 19 × 8,7 m) : bon résultat, mais des bords de pièces à côté des murs, sans moyen de les reprendre avant l’import.

- **Poignées** sur le plan d’origine, dans la fenêtre de résultat : déplacer une pièce, tirer ses bords ou ses coins ; les murs du plan attirent les bords.
- **Ajouter** une pièce en la traçant sur le plan, **supprimer** une pièce (bouton, touche Suppr ou liste), renommer, **Annuler** (30 étapes).
- **Détection affinée** : les murs dessinés (traits sombres, épais et longs, portes comprises) sont repérés dans le navigateur, et les bords des pièces proposés par Gemini sont posés sur leur axe dès la fin de l’analyse (réglage annulable).
- Chaque modification est recalculée par Home Assistant avec la géométrie de l’analyse, sans nouvel appel à Gemini ; l’échelle estimée est conservée pendant les retouches.
- Sur téléphone : poignées agrandies au doigt, un doigt sur une pièce la modifie, ailleurs la fenêtre défile.
- Mode add-on : pièces détectées transmises au Studio seulement si elles sont bien formées.

## 0.3.1 — Gemini surchargé

Premier essai de la 0.3.0 : `HTTP 503 UNAVAILABLE This model is currently experiencing high demand` (Gemini 3.8 Flash momentanément saturé).

- Surcharge ou panne de Google (HTTP 500, 503, 504 ; non facturée) : la même requête est renvoyée deux fois, après 4 puis 12 secondes. Le quota (429) n’est toujours jamais relancé.
- Si la surcharge persiste, la fenêtre d’échec nomme le modèle saturé et propose **Réessayer avec** l’autre modèle proposé (Gemini 3.5 Flash-Lite ou 3.8 Flash), pour cette analyse seulement ; le réglage des options ne change pas.
- La fenêtre d’analyse affiche le modèle utilisé.

## 0.3.0 — analyse du plan refondue

Les imports réels restaient approximatifs : Gemini devait écrire lui-même des coordonnées en mètres, ce que les modèles font mal.

- **Détection** : Gemini repère chaque pièce sur l’image avec une boîte normalisée 0–1000 (son format de détection d’objets), un contour pour les seules pièces non rectangulaires, le texte de la pièce et ses cotes écrites converties en mètres.
- **Géométrie calculée par MP Nexus** : proportions tirées de la taille réelle de l’image (lue dans son en-tête), murs alignés, découpage sans chevauchement sur une grille (un placard dans une chambre la découpe en L), échelle tirée des cotes écrites (ordre largeur × profondeur vérifié) ou, à défaut, de la surface habituelle des pièces.
- **Gemini 3.8 Flash par défaut**, nettement meilleur en lecture de plan ; Gemini 3.5 Flash-Lite reste disponible (option « Modèle d’analyse des plans »), les deux au palier gratuit.
- **PDF dessiné dans le navigateur** (PDF.js, chargé à la demande) : seule la page choisie est envoyée, en image, sans métadonnées ; PDF protégé ou page absente signalés avant l’envoi.
- **Fenêtre de résultat** : pièces détectées superposées en couleur au plan analysé, onglet 3D, pièces renommables ou à écarter avant de les utiliser.
- **3D** : chaque mur dessiné une seule fois, murs extérieurs plus épais et plus lumineux que les cloisons.

## 0.2.7 — schéma accepté par Gemini, interface à jour après mise à jour

Deuxième import réel : plan bien plus fidèle (13 pièces nommées en français, échelle calculée à partir de 7 cotes), mais obtenu par la requête de secours — Gemini refusait encore la requête structurée — et affiché par une interface restée à une version antérieure.

- Schéma de réponse sans limites de longueur de tableau (les limites imbriquées font refuser le schéma) ; nombres de pièces, de sommets et de coordonnées toujours contrôlés localement.
- Repli en deux temps après un refus invalide : sans schéma de réponse mais avec la réflexion `medium`, puis seulement en dernier recours sans schéma ni réflexion approfondie. Le brouillon indique la forme utilisée.
- Pièces rectangulaires qui se chevauchent signalées dans le brouillon.
- Studio : si l’intégration a été mise à jour pendant que la page était ouverte, un bandeau propose de recharger la page (l’ancienne interface reste sinon en mémoire). La version du frontend vient de `package.json`.

## 0.2.6 — plans importés plus fidèles

Retour d’un premier import réel : plan coté en pieds rendu à 31 m² au lieu d’environ 150 m², pièces qui se chevauchent, noms restés en anglais, placards comptés comme pièces.

- Prompt Gemini réécrit : murs extérieurs d’abord, lecture des cotes écrites (pieds, pouces et mètres convertis), pièces rectangulaires jointives sans chevauchement, origine au coin du bâtiment, placards de moins de 1,5 m² rattachés à la pièce voisine, noms traduits en français, filigranes et mobilier ignorés.
- Réflexion du modèle au niveau `medium` pour Gemini 3 (minimal par défaut sur Flash-Lite).
- Vérifications locales : échelle recalculée à partir des cotes écrites de deux pièces ou plus quand elles concordent avec le dessin, murs distants de moins de 15 cm alignés, surface moyenne invraisemblable signalée dans le brouillon.

## 0.2.5 — import de plan fiabilisé, fenêtre d’analyse

- Import Gemini refusé avec `HTTP 400 INVALID_ARGUMENT` : la requête structurée revient à 32 768 jetons de sortie, et si Google la refuse comme invalide (refus ni traité ni facturé), elle est renvoyée une fois au même modèle, sans schéma de réponse imposé ; le résultat reste validé localement et le brouillon le signale. Un double refus pointe vers le document (PDF protégé, corrompu ou atypique) et conseille une image PNG ou JPEG.
- Détail technique enrichi des champs refusés quand Google les précise.
- Fenêtre d’analyse : étapes (préparation, envoi, analyse avec chronomètre), annulation réelle de l’analyse côté Home Assistant, puis fenêtre de résultat avec aperçu 3D du brouillon (pièces, surface, dimensions, avertissements, Utiliser / Ignorer) ou de l’échec (cause, détail, Réessayer). Quitter le Studio arrête l’analyse en cours au lieu de bloquer la suivante.

## 0.2.4 — dashboard créé à l’installation

- Le dashboard n’était pas créé après une installation par HACS : seul le Studio apparaissait. Le Studio ajoute désormais le dashboard **MP Nexus** dans la barre latérale dès sa première ouverture (commandes WebSocket publiques de Home Assistant, administrateurs uniquement). Un dashboard MP Nexus existant est réutilisé, quelle que soit son adresse ; en cas d’échec, le Studio indique la marche manuelle.
- Le bouton **Voir le dashboard** du Studio pointe vers le dashboard réel au lieu d’une adresse fixe.
- Le Studio s’appelle **MP Nexus Studio** dans la barre latérale, pour ne plus se confondre avec le dashboard.

## 0.2.3 — plan 3D pensé pour le téléphone, Gemini 3.5 et mises à jour HACS

- Installation et mises à jour depuis HACS (dépôt personnalisé `Micpi/mp-glass`, catégorie Intégration) : chaque release GitHub apparaît comme mise à jour dans Home Assistant.
- Le plan ne capte un geste (doigt, souris, molette) que s’il commence sur la maison ; à côté, la page défile normalement. Fini le plan qui bloque le défilement sur téléphone.
- Commandes du plan réduites à une barre d’icônes flottante (zoom masqué sur écran tactile), niveaux en onglets, étiquettes de pièces compactes, indication d’usage discrète qui disparaît au premier geste.
- Fiche de pièce enrichie : caméra centrée sur la pièce, surface et dimensions, lumières allumées, température, humidité, Tout allumer / Tout éteindre, interrupteurs et variateurs, capteurs, thermostats, ouvertures et présence, accès à la fiche HA et à la page de la pièce.
- Liste des pièces toujours visible et vue d’ensemble du niveau ; pièces éclairées signalées dans la liste et dans la 3D. Fiche à droite du plan sur grand écran.
- Import Gemini : modèle par défaut `gemini-3.5-flash-lite`, `gemini-2.5-flash-lite` étant refusé aux nouveaux projets Google (HTTP 404). Température par défaut conservée pour Gemini 3 (Google déconseille de la baisser), budget de sortie porté à 65 536 jetons pour la réflexion du modèle, message d’erreur « modèle refusé » plus explicite.

## 0.2.2 — plan par défaut et import Gemini fiabilisé

- Plan par défaut : tant qu’aucun plan n’est enregistré, l’accueil affiche un plan 3D schématique généré depuis les pièces Home Assistant (un étage par niveau HA, une pièce par zone, lumières associées). Plan d’exemple si aucune pièce n’existe. Le Studio part de ce plan et propose d’y revenir.
- Schéma envoyé à Gemini limité aux mots-clés JSON Schema documentés (suppression de `minLength`/`maxLength`), sortie jusqu’à 32 768 jetons.
- Géométrie réparée au lieu d’un rejet global : sommets répétés, alignés ou de fermeture supprimés, contours croisés remplacés par leur enveloppe, contours inexploitables ignorés avec avertissement, coordonnées en pixels ou centimètres converties avec échelle à calibrer.
- Erreurs Google classées (clé refusée, région/facturation, surcharge, blocage, réponse tronquée, aucune pièce, Google injoignable) avec le détail technique de Google affiché dans le Studio et journalisé dans HA, sans document ni clé.
- Clé API nettoyée des espaces ; images réduites dans le navigateur (3 072 px) et formats décodables convertis avant envoi ; service d’import absent signalé comme mise à jour à terminer.

## 0.2.1 — installation Gemini simplifiée

- Mode Gemini direct par défaut : une clé API dans les options MP Nexus, sans add-on, adresse serveur ni clé de liaison à configurer.
- Liens Configurer Gemini / Obtenir une clé API dans le Studio. Information explicite sur l’envoi du fichier complet.
- PDF et images envoyés directement au fournisseur, avec limites de taille et validation du résultat ; aucun décodeur ajouté à HA Core.
- Mode add-on conservé en configuration avancée, sélection existante préservée. Contrat Gemini partagé et testé entre les deux modes.

## 0.2.0 — développement local, 14 septembre 2026

- MP Spatial : plan 3D Three.js chargé à la demande, murs transparents, rotation, zoom, déplacement, vue de dessus et niveaux.
- Studio Plan 3D : import PDF/image, brouillon IA distinct du projet, calibration, édition des sommets, pièces, niveaux et associations Home Assistant.
- Add-on optionnel Gemini Flash-Lite : conversion isolée, API avec clé de liaison, limites de taille/temps, validation de géométrie et erreurs de quota sans relance.
- Import et sauvegarde réservés aux administrateurs. Aucun secret ni fichier source dans le projet ou les assets publics.
- États et commandes des lumières avec la session Home Assistant courante.
- Tests locaux du moteur, PDF/image, worker et navigateur. Installation Supervisor et appel Gemini réel restant à valider.

## 0.1.0 — unreleased

- Architecture, modèle de graphe, capabilities, schéma projet et ADR initiaux.
- Premier parcours lumière : registres HA → graph → résolution → strategy → carte → service natif.
- Backend Config Flow/Options Flow, projet validé, contrôle de concurrence, diagnostic minimal.
- Carte lumière POWER/DIM, fallback, editor graphique, panneau intégrateur et six presets.
- Navigation fonctionnelle Accueil, Lumières, Pièces et pages de pièce générées automatiquement.
- MP Nexus Studio avec personnalisation de l'identité, du verre, du fond, de la disposition, du contenu, de la navigation et des équipements, plus aperçu direct.
- Migration explicite du schéma projet v1 vers v2 et conservation des overrides.
- Compatibilité du custom panel Home Assistant renforcée contre le conflit de propriété `panel`.
- Tests du core, fixture navigateur, screenshots multi-format et procédure HA isolée.

Cette version de développement n'est pas une release HACS validée. Porte réelle HA et validation distante de publication consignées dans `docs/VALIDATION.md`.
