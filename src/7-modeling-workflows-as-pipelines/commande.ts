
import type { NonEmpty } from "../utils/list";
import type { Result } from "../utils/result";
import type { IdClient } from "./client";
import type { AdresseNonValidée, AdresseValidée, ContactNonValidé } from "./contact";
import type { CodeProduit } from "./produit";
import type { Quantité } from "./quantité";


type IdCommande = undefined
type IdLigneDeCommande = undefined


type Prix = undefined
type MontantAFacturer = undefined

type LignesDeCommandeValidée = {
	id: IdLigneDeCommande,
	idCommande: IdCommande,
	codeProduit: CodeProduit,
	quantité: Quantité,
}

type LignesDeCommandeChiffrée = {
	id: IdLigneDeCommande,
	idCommande: IdCommande,
	codeProduit: CodeProduit,
	quantité: Quantité,
	prix: Prix
}





export type CommandeNonValidée = {
	idCommande: string,
	infoClient: ContactNonValidé,
	adresseDeLivraison: AdresseNonValidée,
	adresseDeFacturation: AdresseNonValidée,
}


export type CommandeValidée = {
	id: IdCommande,
	idClient: IdClient,
	adresseDeLivraison: AdresseValidée,
	adresseDeFacturation: AdresseValidée,
	lignesDeCommande: NonEmpty<LignesDeCommandeValidée[]>,

}

export type CommandeChiffrée = {
	id: IdCommande,
	idClient: IdClient,
	adresseDeLivraison: AdresseValidée,
	adresseDeFacturation: AdresseValidée,
	lignesDeCommande: NonEmpty<LignesDeCommandeChiffrée[]>,
	montantAFacturer: MontantAFacturer
}

// Probablement une union discrimante
export type Commande = CommandeNonValidée | CommandeValidée | CommandeChiffrée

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
