# Direction artistique

Une seule DA, deux thèmes : **clair** (base « Pousse », avec la chaleur de « Braise » en accents) et **sombre** (« Nocturne »). L'utilisateur choisit un **compagnon** parmi quatre, qui l'accompagne partout dans l'app et dans les rappels.

Maquettes de référence : https://claude.ai/artifact/VUBaoTVjaKVPLfqsrxaj5N (page « Écrans V1 » pour les 16 écrans).

Ces valeurs sont les variables CSS du thème Ionic (`apps/mobile/src/theme/variables.scss`, préfixe `--telos-`). Aucun composant ne doit utiliser de couleur en dur.

## Couleurs

| Rôle                              | Clair     | Sombre    | Contraste vérifié                    |
| --------------------------------- | --------- | --------- | ------------------------------------ |
| Fond                              | `#F4F1E8` | `#14122B` |                                      |
| Surface (cartes, barre d'onglets) | `#FFFFFF` | `#221F45` |                                      |
| Texte                             | `#1F2A22` | `#F3F0FF` | 13,2:1 / 16,3:1 sur le fond          |
| Texte secondaire                  | `#56625A` | `#B4AED6` | 6,4:1 sur blanc / 7,4:1 sur surface  |
| Primaire (boutons, coches)        | `#2F6B4F` | `#9D8CFF` | texte blanc 6,3:1 / texte nuit 6,6:1 |
| Texte sur primaire                | `#FFFFFF` | `#14122B` |                                      |
| Bordures                          | `#DDD6C4` | `#34305E` |                                      |
| Piste des barres / cases vides    | `#E7E1D2` | `#2A2650` |                                      |
| Fond doux (pastilles, sélection)  | `#E9F1EA` | `#2C2858` |                                      |
| Danger (suppression du compte)    | `#A3341A` | `#FF8A70` | 6,1:1 / 7,9:1 sur le fond            |

## Humeurs

Les cinq couleurs diffèrent aussi en clarté, et ne sont jamais seules : chaque humeur est montrée avec l'état du compagnon et son libellé. Le texte posé sur une couleur d'humeur utilise `--telos-on-mood-N` (blanc ou encre, contraste ≥ 4,5:1) ; le vert « Super » clair a été foncé à `#367F56` pour porter du texte blanc.

| Humeur | Libellé  | Clair     | Sombre    |
| ------ | -------- | --------- | --------- |
| 1      | Très dur | `#6B5B4E` | `#5468C9` |
| 2      | Bof      | `#A8957F` | `#8FA4EE` |
| 3      | Neutre   | `#D8BF86` | `#A9A3BF` |
| 4      | Bien     | `#9CCB8A` | `#F6D58A` |
| 5      | Super    | `#367F56` | `#F59A62` |

## Typographie

- **Titres, chiffres, nom du compagnon** : Bricolage Grotesque, 600 à 700.
- **Texte, listes, boutons** : Inter, 400 à 700.
- Tailles de référence : titre d'écran 28 px, titre de carte 15 px gras, texte 14 à 16 px, légendes 11 à 13 px.

## Formes et espacements

- Rayons : cartes 16 px, boutons et champs 12 à 14 px, bottom sheets 24 px en haut.
- Marges d'écran 20 px, espacement entre blocs 16 px.
- Cibles tactiles d'au moins 44 px.

## Compagnons

Même style pour tous : corps rond, même visage, mêmes joues. Chacun a un accent de couleur et un ton de rappel.

| Id      | Nom   | Nature            | Personnalité           | Accent    | Exemple de rappel                                               |
| ------- | ----- | ----------------- | ---------------------- | --------- | --------------------------------------------------------------- |
| `grain` | Grain | une graine        | patient, jardinier     | `#2F6B4F` | « Un objectif coché, une feuille de plus. »                     |
| `tico`  | Tico  | une petite flamme | énergique, coach       | `#B03E14` | « Plus qu'un objectif et la journée est pliée. On y va ? »      |
| `nuee`  | Nuée  | un petit nuage    | rêveuse, introspective | `#3F5BB5` | « La journée se termine. Comment tu te sens ce soir ? »         |
| `lumi`  | Lumi  | une luciole       | curieuse, joueuse      | `#835A0E` | « Je brille plus fort quand tu me racontes ta journée. 30 s ? » |

### États selon l'humeur

La silhouette change, pas seulement le visage :

| Humeur       | Corps                          | Yeux / bouche                    | Détail     |
| ------------ | ------------------------------ | -------------------------------- | ---------- |
| 1 · Très dur | tassé (≈ 112 % × 80 %)         | yeux mi-clos, bouche vers le bas | une larme  |
| 2 · Bof      | légèrement tassé, penché       | yeux fatigués, petite moue       |            |
| 3 · Neutre   | normal                         | yeux ouverts, bouche droite      |            |
| 4 · Bien     | légèrement étiré               | sourire                          |            |
| 5 · Super    | étiré (≈ 93 % × 110 %), penché | grand sourire                    | étincelles |

Chaque compagnon a en plus son propre dessin pour chaque humeur (`BODIES` dans `companion-art.ts`) :

| Compagnon | Très dur → Super                                                                 |
| --------- | -------------------------------------------------------------------------------- |
| Grain     | feuilles fanées et tombantes → petites pousses → grandes feuilles et une fleur   |
| Tico      | braise qui fume → petite flamme → grand feu avec des flammèches                  |
| Nuée      | nuage gris qui pleut → nuage clair → gros nuage blanc avec un soleil             |
| Lumi      | ailes repliées, antennes basses, lumière éteinte → ailes levées et halo lumineux |

Le soir, le compagnon réagit à l'humeur choisie (`moodReplies` dans `companions/texts/<id>.ts`).

Animations en CSS dans `<telos-companion>` (`apps/mobile/src/app/companions/`) : respiration au repos (plus lente les jours durs), clignement des yeux, lueur de Tico et Lumi, larme qui coule, étincelles, et sautillement via `cheer()` quand on coche. Toutes s'arrêtent si le téléphone demande de réduire les animations. Rive est envisageable en V2.

Les répliques de chaque compagnon sont dans `companions/texts/<id>.ts` (onboarding, Aujourd'hui, soirée, notifications).
