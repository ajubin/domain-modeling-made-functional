import type { Branded } from "../../utils/brand"
import type { Option } from "../../utils/option";
import type { Result } from "../../utils/result";

type Nom = Branded<string, 'Nom'>;


export type EmailInfoContact = {}
type AdresseInfoContact = {}

export type AdresseNonValidée = {}
export type ErreurDeValidationDAdresse = string;
export type AdresseValidée = Branded<{}, 'AdresseValidée'> // privé, doit passer par le service
export type ServiceValidationAdresse = (input: AdresseNonValidée) => Promise<Result<AdresseValidée, ErreurDeValidationDAdresse>>

type PlusieursInfoContact = {
	email: EmailInfoContact,
	adresse: AdresseInfoContact
}
type InfoContact = EmailInfoContact | AdresseInfoContact | PlusieursInfoContact

export type ContactNonValidé = {}
export type ContactValidé = Branded<{ nom: Nom, info: InfoContact }, 'ContactValidé'> // privé, doit passer par le service

export type ServiceValidationContact = (input: ContactNonValidé) => Option<ContactValidé>
