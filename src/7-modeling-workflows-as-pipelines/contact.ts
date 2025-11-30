import type { Branded } from "../utils/brand"
import type { Option } from "../utils/option";

type Nom = Branded<string, 'Nom'>;


type EmailInfoContact = {}
type AdresseInfoContact = {}

export type AdresseNonValidée = {}
export type AdresseValidée = Branded<{}, 'AdresseValidée'> // privé, doit passer par le service
export type ServiceValidationAdresse = (input: AdresseNonValidée) => Option<AdresseValidée>

type PlusieursInfoContact = {
	email: EmailInfoContact,
	adresse: AdresseInfoContact
}
type InfoContact = EmailInfoContact | AdresseInfoContact | PlusieursInfoContact

export type ContactNonValidé = {}
export type ContactValidé = Branded<{ nom: Nom, info: InfoContact }, 'ContactValidé'> // privé, doit passer par le service
export type ServiceValidationContact = (input: ContactNonValidé) => Option<ContactValidé>
