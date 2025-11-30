import * as z from "zod";
import { match } from "ts-pattern";
import { type Result, ok, err } from "../../utils/result";

// Schémas Zod avec branded types
const MoneySchema = z.number().positive().finite().brand<"Money">();
const ProductIdSchema = z.string().min(1).max(50).transform(s => s.trim()).brand<"ProductId">();
const QuantitySchema = z.number().int().positive().max(1000).brand<"Quantity">();

// Types inférés de Zod
type Money = z.infer<typeof MoneySchema>;
type ProductId = z.infer<typeof ProductIdSchema>;
type Quantity = z.infer<typeof QuantitySchema>;

// Smart constructors sous forme d'objets
const Money = {
  schema: MoneySchema,
  create: (value: number): Result<Money, string> => {
    const validation = MoneySchema.safeParse(value);
    if (!validation.success) {
      const issue = validation.error.issues[0];
      if (issue.code === 'too_small') return err("Amount must be positive - we don't handle debts!");
      if (issue.code === 'invalid_type') return err("Invalid amount - please provide a valid number");
      return err("Invalid money amount");
    }
    return ok(validation.data);
  }
};

const ProductId = {
  schema: ProductIdSchema,
  create: (value: string): Result<ProductId, string> => {
    const validation = ProductIdSchema.safeParse(value);
    if (!validation.success) {
      const issue = validation.error.issues[0];
      if (issue.code === 'too_small') return err("Product ID is required - every product needs an identifier");
      if (issue.code === 'too_big') return err("Product ID too long - keep it under 50 characters for readability");
      return err("Invalid product identifier");
    }
    return ok(validation.data);
  }
};

const Quantity = {
  schema: QuantitySchema,
  create: (value: number): Result<Quantity, string> => {
    const validation = QuantitySchema.safeParse(value);
    if (!validation.success) {
      const issue = validation.error.issues[0];
      if (issue.code === 'too_small') return err("Quantity must be at least 1 - you can't buy zero items!");
      if (issue.code === 'too_big') return err("Quantity too large - maximum 1000 items per order");
      if (issue.code === 'invalid_type') return err("Quantity must be a whole number");
      return err("Invalid quantity");
    }
    return ok(validation.data);
  }
};

// Schéma Zod pour l'entité Item
const ItemSchema = z.object({
  productId: ProductIdSchema,
  quantity: QuantitySchema,
  unitPrice: MoneySchema
});

// Type inféré de Zod
type Item = z.infer<typeof ItemSchema>;

// Smart constructor sous forme d'objet
const Item = {
  schema: ItemSchema,

  // Smart constructor qui crée ET valide
  create: (productId: ProductId, quantity: Quantity, unitPrice: Money): Result<Item, string> => {
    // Validation supplémentaire métier si nécessaire
    if (unitPrice > 100000) {
      return err("Item price too high - please verify this isn't a mistake");
    }

    return ok({
      productId,
      quantity,
      unitPrice
    });
  },

  // Alternative: créer directement depuis des valeurs brutes
  createFromRaw: (productId: string, quantity: number, unitPrice: number): Result<Item, string> => {
    const validation = ItemSchema.safeParse({ productId, quantity, unitPrice });
    if (!validation.success) {
      const issue = validation.error.issues[0];
      return err(`Invalid item: ${issue.message}`);
    }

    const data = validation.data;
    return Item.create(data.productId, data.quantity, data.unitPrice);
  },

  totalPrice: (item: Item): Money => {
    const total = item.unitPrice * item.quantity;
    // Safe car unitPrice et quantity sont déjà validés par Zod
    return Money.schema.parse(total);
  }
};

// Schémas Zod pour les états
const EmptyCartSchema = z.object({ type: z.literal('EmptyCart') });
const ActiveCartSchema = z.object({
  type: z.literal('ActiveCart'),
  items: z.array(ItemSchema).min(1) // NonEmptyArray
});
const PaidCartSchema = z.object({
  type: z.literal('PaidCart'),
  items: z.array(ItemSchema).min(1),
  totalPaid: MoneySchema
});

const ShoppingCartSchema = z.discriminatedUnion("type", [EmptyCartSchema, ActiveCartSchema, PaidCartSchema]);

// Types inférés
type EmptyCart = z.infer<typeof EmptyCartSchema>;
type ActiveCart = z.infer<typeof ActiveCartSchema>;
type PaidCart = z.infer<typeof PaidCartSchema>;
type ShoppingCart = z.infer<typeof ShoppingCartSchema>;

// Smart constructors sous forme d'objets
const EmptyCart = {
  schema: EmptyCartSchema,
  create: (): EmptyCart => ({ type: "EmptyCart" })
};

const ActiveCart = {
  schema: ActiveCartSchema,
  create: (items: Item[]): ActiveCart => {
    if (items.length === 0) {
      throw new Error("ActiveCart must have at least one item");
    }
    return {
      type: "ActiveCart",
      items
    };
  }
};

const PaidCart = {
  schema: PaidCartSchema,
  create: (items: Item[], totalPaid: Money): PaidCart => {
    if (items.length === 0) {
      throw new Error("PaidCart must have at least one item");
    }
    return {
      type: "PaidCart",
      items,
      totalPaid
    };
  }
};

// Types d'erreurs du domaine
abstract class DomainError extends Error {
  abstract readonly code: string;
}

class CannotModifyPaidCartError extends DomainError {
  readonly code = "CANNOT_MODIFY_PAID_CART";

}

class CannotPayEmptyCartError extends DomainError {
  readonly code = "CANNOT_PAY_EMPTY_CART";
}

class InsufficientPaymentError extends DomainError {
  readonly code = "INSUFFICIENT_PAYMENT";
  constructor(payment: Money, required: Money) {
    super(`Insufficient payment: ${payment}, required: ${required}`);
  }
}

class AlreadyPaidError extends DomainError {
  readonly code = "ALREADY_PAID";

}



// Calcul du total avec logique métier pure
const calculateTotal = (items: readonly Item[]): Money => {
  const total = items.reduce((acc, item) => acc + Item.totalPrice(item), 0);
  // Safe car tous les items ont des prix positifs validés par Zod
  return Money.schema.parse(total);
};

// Transitions d'état avec gestion d'erreurs
export const addItem = (cart: ShoppingCart, item: Item): Result<ShoppingCart, DomainError> => {
  return match(cart)
    .with({ type: "EmptyCart" }, () => ok(ActiveCart.create([item])))
    .with({ type: "ActiveCart" }, (cart) => ok(ActiveCart.create([...cart.items, item])))
    .with({ type: "PaidCart" }, () => err(new CannotModifyPaidCartError()))
    .exhaustive();
};

export const makePayment = (cart: ShoppingCart, payment: Money): Result<PaidCart, DomainError> => {
  return match(cart)
    .with({ type: 'EmptyCart' }, () => err(new CannotPayEmptyCartError()))
    .with({ type: 'ActiveCart' }, (cart) => {
      const total = calculateTotal(cart.items);
      return payment >= total
        ? ok(PaidCart.create(cart.items, payment))
        : err(new InsufficientPaymentError(payment, total));
    })
    .with({ type: 'PaidCart' }, () => err(new AlreadyPaidError()))
    .exhaustive();
};


import { fileURLToPath } from "node:url";

// Demo des cas d'usage pour montrer pourquoi cette modélisation est excellente
if (typeof process !== 'undefined' && process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log("🛒 Demo Shopping Cart - Domain Modeling Made Functional\n");

  // ✅ Création d'items valides avec smart constructors
  const productId1 = ProductId.create("laptop-123");
  const quantity1 = Quantity.create(1);
  const unitPrice1 = Money.create(999.99);

  const productId2 = ProductId.create("mouse-456");
  const quantity2 = Quantity.create(2);
  const unitPrice2 = Money.create(25.50);

  if (productId1._tag === "Failure" || quantity1._tag === "Failure" || unitPrice1._tag === "Failure" ||
    productId2._tag === "Failure" || quantity2._tag === "Failure" || unitPrice2._tag === "Failure") {
    console.error("❌ Erreur lors de la création des items");
    process.exit(1);
  }

  const item1Result = Item.create(productId1.data, quantity1.data, unitPrice1.data);
  const item2Result = Item.create(productId2.data, quantity2.data, unitPrice2.data);

  if (item1Result._tag === "Failure" || item2Result._tag === "Failure") {
    console.error("❌ Erreur lors de la création des items");
    process.exit(1);
  }

  const item1 = item1Result.data;
  const item2 = item2Result.data;

  // 🎯 Alternative: création directe depuis raw values
  const item3Result = Item.createFromRaw("keyboard-789", 1, 75.00);
  if (item3Result._tag === "Success") {
    console.log(`   ✅ Item créé depuis raw values: ${item3Result.data.productId}`);
  }

  // ✅ Workflow normal - ajout d'items
  console.log("1. Ajout d'items au panier vide:");
  let cart: ShoppingCart = EmptyCart.create();

  const result1 = addItem(cart, item1);
  if (result1._tag === "Success") {
    cart = result1.data;
    console.log(`   ✅ Item ajouté: ${cart.type} avec ${cart.type === 'EmptyCart' ? 0 : cart.items.length} item(s)`);
  }

  const result2 = addItem(cart, item2);
  if (result2._tag === "Success") {
    cart = result2.data;
    console.log(`   ✅ Item ajouté: ${cart.type} avec ${cart.type === 'EmptyCart' ? 0 : cart.items.length} item(s)`);
  }

  // ✅ Paiement valide
  console.log("\n2. Paiement du panier:");
  const paymentMoney = Money.create(1100.00);
  if (paymentMoney._tag === "Failure") {
    console.error(`❌ Erreur création money: ${paymentMoney.error}`);
    process.exit(1);
  }
  const paymentResult = makePayment(cart, paymentMoney.data);
  if (paymentResult._tag === "Success") {
    cart = paymentResult.data;
    console.log(`   ✅ Paiement réussi: ${cart.type}, total payé: ${cart.totalPaid}`);
  }

  // ❌ Tentative d'ajout à un panier payé (échec attendu)
  console.log("\n3. Tentative d'ajout à un panier payé:");
  const failResult = addItem(cart, item1);
  if (failResult._tag === "Failure") {
    console.log(`   ❌ Échec attendu: ${failResult.error.message}`);
  }

  // ❌ Tentative de paiement insuffisant
  console.log("\n4. Démonstration des erreurs métier protégées:");
  const newCart = ActiveCart.create([item1, item2]);
  const insufficientMoney = Money.create(50.00);
  if (insufficientMoney._tag === "Success") {
    const insufficientPayment = makePayment(newCart, insufficientMoney.data);
    if (insufficientPayment._tag === "Failure") {
      console.log(`   ❌ Paiement insuffisant: ${insufficientPayment.error.message}`);
    }
  }

  // ❌ Tentative de paiement d'un panier vide
  const validMoney = Money.create(100.00);
  if (validMoney._tag === "Success") {
    const emptyPayment = makePayment(EmptyCart.create(), validMoney.data);
    if (emptyPayment._tag === "Failure") {
      console.log(`   ❌ Panier vide: ${emptyPayment.error.message}`);
    }
  }

  console.log("\n🎯 Conclusion: Le type system empêche 99% des bugs métier!");

  // Démonstration des erreurs de compilation (commentées)
  console.log("\n📝 Erreurs TypeScript et runtime empêchées :");
  console.log("   // makePayment(cart, 42) // ❌ number ≠ Money");
  console.log("   // makePayment(cart, item1.productId) // ❌ ProductId ≠ Money");
  console.log("   // ActiveCart.create([]) // ❌ Violation d'invariant - minimum 1 item");

  // Démonstration des validations
  const invalidMoney = Money.create(-10);
  const invalidQuantity = Quantity.create(0);
  const invalidProductId = ProductId.create("");

  console.log("\n5. Validations des smart constructors:");
  if (invalidMoney._tag === "Failure") console.log(`   ❌ ${invalidMoney.error}`);
  if (invalidQuantity._tag === "Failure") console.log(`   ❌ ${invalidQuantity.error}`);
  if (invalidProductId._tag === "Failure") console.log(`   ❌ ${invalidProductId.error}`);
}

// Exports séparés pour éviter les conflits de noms
export type {
  ShoppingCart,
  Item as ItemType,
  Money as MoneyType,
  ProductId as ProductIdType,
  Quantity as QuantityType,
  DomainError,
  EmptyCart as EmptyCartType,
  ActiveCart as ActiveCartType,
  PaidCart as PaidCartType
};

export {
  Money,
  ProductId,
  Quantity,
  Item,
  EmptyCart,
  ActiveCart,
  PaidCart
};
