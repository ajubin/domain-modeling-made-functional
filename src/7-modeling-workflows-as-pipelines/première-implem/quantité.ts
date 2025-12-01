import type { Branded } from "../utils/brand";
import { err, ok, type Result } from "../utils/result";



/** Entre 1 et 1000 */
type QuantitéUnitaire = Branded<number, 'QuantitéUnitaire'>
/** Entre 0,05 et 100 kg */
type QuantitéKilo = Branded<number, 'QuantitéKilo'>

export type Quantité = QuantitéUnitaire | QuantitéKilo


export const créerQuantitéUnitaire = (input: number): Result<QuantitéUnitaire, string> => {
	if (input < 1) {
		return err('Doit être positif')
	}
	if (input > 1000) {

		return err('Doit être moins que 1000')
	}
	return ok(input as QuantitéUnitaire)
}

export const créerQuantitKilo = (input: number): Result<QuantitéKilo, string> => {
	if (input < 0.05) {
		return err('Doit être supérieur à 0.05')
	}
	if (input > 100) {

		return err('Doit être moins que 100')
	}
	return ok(input as QuantitéKilo)
}
