import type { Commande } from "../utils/commande"
import type { CommandeNonValidée } from "./commande"

// Commande
type PasserUneCommande = Commande<CommandeNonValidée>

export type CommandeDePriseDeCommande = PasserUneCommande
