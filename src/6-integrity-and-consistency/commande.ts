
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

type LigneDeCommande = {
	id: IdLigneDeCommande,
	idCommande: IdCommande,
	codeProduit: CodeProduit,
	quantité: Quantité,
	prix: Prix
}


export type Commande = {
	id: IdCommande,
	idClient: IdClient,
	adresseDeLivraison: AdresseValidée,
	adresseDeFacturation: AdresseValidée,
	lignesDeCommande: NonEmpty<LigneDeCommande[]>,
	montantAFacturer: MontantAFacturer
}

type CommandeNonValidée = {
	idCommande: string,
	infoClient: ContactNonValidé,
	adresseDeLivraison: AdresseNonValidée,
	adresseDeFacturation: AdresseNonValidée,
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
