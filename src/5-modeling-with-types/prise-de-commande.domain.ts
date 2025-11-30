import type { Branded } from "../utils/brand";
import type { Result } from "../utils/result";

/** starts with "W" + 4 digits */
type CodeDeWidget = Branded<string, "CodeDeWidget">
/** starts with "G" + 3 digits */
type CodeDeGizmo = Branded<string, "CodeDeGizmo">
type CodeProduit = CodeDeGizmo | CodeDeWidget


/** Entre 1 et 1000 */
type QuantitéUnitaire = Branded<number, 'QuantitéUnitaire'>
/** Entre 0,05 et 100 kg */
type QuantitéKilo = Branded<number, 'QuantitéKilo'>
type Quantité = QuantitéUnitaire | QuantitéKilo

type IdCommande = undefined
type IdLigneDeCommande = undefined
type IdClient = undefined

type InfoClient = undefined
type AdresseDeLivraison = undefined
type AdresseDeFacturation = undefined
type Prix = undefined
type MontantAFacturer = undefined

type LigneDeCommande = {
	id: IdLigneDeCommande,
	idCommande: IdCommande,
	codeProduit: CodeProduit,
	quantité: Quantité,
	prix: Prix
}

type Client = {
	id: IdClient,
	infoClient: InfoClient
}

type Commande = {
	id: IdCommande,
	idClient: IdClient,
	adresseDeLivraison: AdresseDeLivraison,
	adresseDeFacturation: AdresseDeFacturation,
	lignesDeCommande: LigneDeCommande[],
	montantAFacturer: MontantAFacturer
}

type CommandeNonValidée = {
	idCommande: string,
	infoClient: '',
	adresseDeLivraison: '',
}

type ErreurDeValidation = {
	champ: string;
	description: string
}

type ErreurPasserUneCommande = ErreurDeValidation[]

type EvenementsPasserUneCommande = {
	CommandePassée: undefined,
	ConfirmationDeCommandeEnvoyée: undefined
}

export type PasserUneCommande = (input: CommandeNonValidée) => Result<EvenementsPasserUneCommande, ErreurPasserUneCommande>
