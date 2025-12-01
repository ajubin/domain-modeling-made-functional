import type { CommandeChiffrée, CommandeValidée, IdCommande } from "./commande";
import type { AdresseValidée, EmailInfoContact } from "./contact";
import type { MontantAFacturer } from "./prix";

export type CommandePassée = CommandeChiffrée

export type CommandeFacturablePassée = {
	idCommande: IdCommande,
	adresseDeFacturation: AdresseValidée,
	montantAFacturer: MontantAFacturer
}

export type ConfirmationDeCommandeEnvoyée = {
	idCommande: IdCommande,
	mail: EmailInfoContact
}

// Note: surement faire une enum avec type:
export type RésultatCommandePassée = CommandePassée | CommandeFacturablePassée | ConfirmationDeCommandeEnvoyée
