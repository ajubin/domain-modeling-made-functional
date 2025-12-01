# Domain modeling made functional

Ce repo me sert de notes de lectures et d'exercices sur le livre "Domain Modeling Made Functional". Les exercices seront faient en typescript avec le moins de librarie possibles.

Mon objectif en lisant ce livre, c'est d'apprendre plus en profondeur les concepts de modélisation.

Le code sera en anglais, mais ce docment en français.

__source__
- https://github.com/kawasima/dmmf-ts (trouvé ensuite, pratique pour inspi)

## Partie I: Comprendre le domaine

### 1. Introduction au DDD

C'est important que celui qui implémente ai bien compris ce qu'il devait faire. C'est lui le bottleneck.
Si on fait du téléphone arabe de specs, on est foutu. Car le téléphone arabe perd de l'information (cf Fouloscopie et les rumeurs).
Donc il faut éviter les intermédiaires au max et favoriser la collaboration.

Avoir un modèle partagé avec tout le monde:
- meilleur delivery (cf talk "Accelerating Agile", les devs sont formés avec les traders)
- meilleur qualité
- moins de gaspillage
- meilleur maintenace et évolutivité

Les points essentielles du DDD:
- + de Business event et workflows que des data-strctures
- Séparer le pb en sous-domaines plus petits
- Un modèle pour chaque sous-domaine
- Développer un Langage commun (ubiquitous)

Un __Domain event__ écrit au passé, trouvable pendant un event storming (cf le chapitre pour plus de détail)

Différence entre workflow, scenario, use-case, business process:
- Scenario: l'objectif d'un point de vue d'un utilisateur
- Use case: Un scenario mais plus détailé
- Business process: comme un scenario, mais du point de vue de l'entrprise
- Workflow: équivalent d'un use case mais pour l'enreprise. Comme il y'a souvent plusieurs équipes, on le limite a une seule équipe, et un process business est constitué de plusieurs wrkflows

Les __Commands__
- peuvent réussir ou louper
- Un event peut déclencher une commande, qui démarre un workflow. Ce workflow peut déclencher d'autres events, et ça peut continuer comme ça.


Les __bounded context__ :
- suivre la loi de conway
- penser en terme d'autonomie d'équipe

La __Context map__:
- Montre les relations entre contexte à haut niveau
- différetns types de "contracts" existent entre ces contextes.

Le __Ubiquitous Language__:
- Dépend des contextes, une commande n'est pas la même partout 


**Exemple tout au long du livre: système de prise de commande**


__Ressources__ 
- Fouloscopie et le téléphone arabe
- Talk "Accelerating Agile"
- book DDD
- blog/vidép architecture weekly - Event Modeling anti patterns (DDDEU)

### 2. Comprendre le domaine

On va prendre un exemple concret d'un workflow et le comprendre: "Workflow de prise de commande"
- comment il est déclecnhé ?
- Quelle donnée est nécessaire (input/output)
- Avec quels autres contextes il collabore
- On peut faire un workflow à la fois.
- Qui est le client, ses besoins pour passser la commande, la recevoir ? Comment il fait actuellemnt, à quelle échelle ?


__Exemple d'une première modélisation__ 
Input: 
- Formulaire de commande
- catalogue

Workflow:
- Passer une commande

Output:
- CommandePassée

Side Effects:
- Informer le client que sa commande est passée

**Warning**
- ne pas faire du Database-Driven Design, il faut ignorer la couche de persistence.
- ne pas faire du Class-Driven Design


Comment documenter le domaine ?
On verra plus tard comment faire, mais pour le moment on peut suivre cette structure pour la modélisation (pas effrayant)

```
Bounded context: Prise de commande

Workflow: "Passer une commande"
	triggered by: 
		"Formulaire de Commande Reçu" event
	primary input:
		un formulaire de commande
	other input:
		Le catalogue de produit
	output events:
		"Commande Passée" event
	Side-effects:
		Le client reçoit une confirmation avec la commande

data Commande =
	InfoClient
	AdresseDeLivraison
	AdresseDeFacturation
	liste de LignesDeCommande
	MontantàFacturer

data LignesDeCommande =
	Produit
	Quantité
	Prix

data InfoClient

data AdresseDeLivraison
```


__Plus de détails dans la modélisation__ 

```
Bounded context: Prise de commande

data CodeDeWidget = strings startin with "W" avec 4 chiffres
data CodeDeGizmo = strings startin with "G" avec 3 chiffres
data CodeProduit = CodeDeWidget or CodeDeGizmo

data Quantité= QuantitéUnitaire or QuantitéKilo
data QuantitéUnitaire = int between  1 et 1000
data QuantitéKilo = decimal between 0.05kg and 100kg

data CommandeNonValidée =
	InfoClientNonValidée
	AdresseDeLivraisonNonValidée
	AdresseDeFacturationNonValidée
	liste de LignesDeCommandeNonValidée

data LignesDeCommandeNonValidée =
	ProduitNonValidée
	QuantitéNonValidée

data CommandeValidée =
	InfoClientValidée
	AdresseDeLivraisonValidée
	AdresseDeFacturationValidée
	liste de LignesDeCommandeValidée

data LignesDeCommandeValidée =
	ProduitValidée
	QuantitéValidée

data CommandeChiffrée =
	InfoClientValidée
	AdresseDeLivraisonValidée
	AdresseDeFacturationValidée
	liste de LignesDeCommandeChiffrée
	MontantàFacturer

data LignesDeCommandeChiffrée =
	LignesDeCommandeValidée
	PrixDeLaLigne

data ConfirmationDeCommandePlacée =
		CommandeChiffrée
		AND LettreDeConfirmation

Workflow: "Passer une commande"
	input: FormulaireDeCommande
	output events: "CommandePassée" ou "CommandeInvalide"
	steps: 
		"ValiderLaCommande" si invalide, ajouter "CommandeInvalide" à la pile
		"ChiffrerLaCommande"
		"EnvoyerConfimationDeCommandAuClient"
		return "CommandePassée"
	
	substep "ValiderLaCommande" =
		input: CommandeNonValidée
		output: CommandeValidée ou ErreurDeValidation
		dependencies: VérifierQueLeCodeProduitExiste, VérifierQuelAdresseExiste
	
	substep "ChiffrerLaCommande" =
		input: CommandeValidée
		output: CommandeChiffrée
		dependencies: RécupérerPrixDuProduit

	substep "EnvoyerConfimationDeCommandAuClient" =
		input: CommandeChiffrée
		output: None
```


__Notes__
- Pour bien comprendre ce qui doit être modélisé, il faut lire en détail le chapitre
- Le domaine est en anglais ici, je vais essayer de faire le domain en français (premiere fois que je fais ça). Je risque de me retrouver avec du frenglish, mais j'ai envie de voir ce que ça donnerait. 
  * L'ordre de formation d'une phrase en anglais (Validated order vs Commande validée)
	* Mot de liasons (de), Accent (à) (ex: PrixDeLaLigne => LinePrice)
  * Pour les events, en agnlais toujours en "-ED", 
	* OrderTakingCommand => CommandDePriseDeCommande , order vs command




### 3. Une architecture fonctionelle

Le Ubiquitous Langague de l'architecture logicielle. On utilise les termes suivants (C4)
- system context
- containers, plusieurs au sein du contexte, des unités déployables (site, server, database)
- components, des briques de chaque container
- classes/modules, dans chaque composants


Communiquer entre les Bounded Contexts: 
- Queue si MS
- Routes API
- DTO (ressemble aux modèles du domaine, mais conçu pour la sérialization, moins de logique)
- Toujours valider à l'entrée du domaine

Les couches (onion, hexa)
- API / Interface
- Services
- Domain
- Database

__Ressources__ 
- C4 - Simon Brown's
- Hexagonal architecture

## Partie II: Modéliser le domaine

### 4. Comprendre les types

Valuers, compoistion, fonctions, Types, Unions, DiscriminatedUnion

Option: Some | None
Result: Success | Failure

__Ressources__ 
- blog série: F# for fun and profit, 
- railway oriented programming

### 5. Modéliser le domaine avec les types

Value Object vs Entity

Aggregates:
- Une commande est une entité
- une ligne de commande un value object
- si je change, une ligne de commande sur une commande, je dois faire le changement au niveau de la commande => c'est l'aggrégat
- Il est en charge de la consistence et de respecter les invariants
- Unité de persistence



### 6. Intégrité et Consistance dans le domaine

branded types, options, results, private avec validation

### 7. Modéliser les "Workflows comme des pipelines"

state machine, dependency injection, tagged union ?.

Modéliser une commande et les sous commandes, avec `fn substep: deps => input => output`

est-ce qu'on veut afficher les deps dans les signuatres de la fonction ?
- Les API "publiques", on cache (par exemple le workflow principale)
- Les fonctions internes, on est explciite

__Note__
- on est allé dans l'extreme de l'overkill en créant pleins de types, on peut être plus light, tout dépend du besoin de clarté et de doc
- j'ai pas compris à quoi servait Command dans leur exemple
- j'ai pas fait la découpe suggéré,
## Partie III: Implémenter le domaine

### 8. Comprendre les fonctions
### 9. Implémentation: composer une "pipeline"
### 10. Implémentation: travailler avec les erreurs
### 11. Sérialisation
### 12. Persistence
### 13. Faire évoluer un design et le garder propre
