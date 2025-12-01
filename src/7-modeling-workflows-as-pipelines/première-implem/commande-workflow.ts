import type { Commande } from "../../utils/commande"
import type { Option } from "../../utils/option"
import type { Result } from "../../utils/result"
import type { CommandeChiffrée, CommandeNonValidée, CommandeValidée, ErreurDeChiffrage, ErreurDeValidation } from "./commande"
import type { CréerConfirmationDeCommande, EnvoyerConfirmationDeCommande } from "./confirmation-commande"
import type { ServiceValidationAdresse } from "./contact"
import type { ConfirmationDeCommandeEnvoyée, RésultatCommandePassée } from "./evenements"
import type { ServiceRécupérationCodeProduit, ServiceVérificationCodeProduit } from "./produit"


// Commande
type ErreurDePassageDeCommande = string;// note, l'ensemble des erreurs dans les steps en dessous
export type WorflowPasserUneCommande = (input: CommandeNonValidée) => Promise<Result<RésultatCommandePassée[], ErreurDePassageDeCommande>>

// Sous commandes
export type ValiderLaCommande = (deps: { vérifierAdresseExiste: ServiceValidationAdresse, verifierCodeProduitExiste: ServiceVérificationCodeProduit }) => (input: CommandeNonValidée) => Promise<Result<CommandeValidée, ErreurDeValidation>>
export type ChiffrerLaCommande = (deps: { récupérerCodeProduit: ServiceRécupérationCodeProduit }) => (input: CommandeValidée) => Result<CommandeChiffrée, ErreurDeChiffrage>
export type EnvoyerConfimationDeCommandAuClient = (deps: { créerConfirmationDeCommande: CréerConfirmationDeCommande, envoyerConfirmationDeCommande: EnvoyerConfirmationDeCommande }) => (input: CommandeChiffrée) => Promise<Option<ConfirmationDeCommandeEnvoyée>>
export type EvenementsDeCréation = (input: CommandeChiffrée) => RésultatCommandePassée[]
