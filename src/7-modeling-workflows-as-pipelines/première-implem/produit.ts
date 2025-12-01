import type { Branded } from "../utils/brand"
import type { Prix } from "./prix"

/** starts with "W" + 4 digits */
type CodeDeWidget = Branded<string, "CodeDeWidget">
/** starts with "G" + 3 digits */
type CodeDeGizmo = Branded<string, "CodeDeGizmo">

export type CodeProduit = CodeDeGizmo | CodeDeWidget

// pour les créers, faire comme dans quantité
export type ServiceVérificationCodeProduit = (input: CodeProduit) => boolean

export type ServiceRécupérationCodeProduit = (input: CodeProduit) => Prix
