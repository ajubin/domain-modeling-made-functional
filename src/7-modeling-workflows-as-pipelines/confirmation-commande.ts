import type { CommandeChiffrée, IdCommande } from "./commande"
import type { EmailInfoContact } from "./contact"

export type HtmlString = string

export type ConfirmationDeCommande = {
	mail: EmailInfoContact,
	contenu: HtmlString
}
export type RésultatDEnvoi = "Envoyé" | "PasEnvoyé"



export type CréerConfirmationDeCommande = (input: CommandeChiffrée) => HtmlString
export type EnvoyerConfirmationDeCommande = (input: CommandeChiffrée) => Promise<RésultatDEnvoi>

