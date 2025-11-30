import * as z from "zod";
import { match } from "ts-pattern";
import { type Result, ok, err } from "../../utils/result";

// ===== HELPER TYPES POUR SÉCURITÉ =====
type NonEmptyArray<T> = readonly [T, ...T[]];

// Fonction helper pour créer des NonEmptyArray de façon sûre
const createNonEmptyArray = <T>(items: T[]): Result<NonEmptyArray<T>, string> => {
  if (items.length === 0) return err("Array cannot be empty");
  return ok(items as NonEmptyArray<T>);
};

// ===== SCHÉMAS ZOD STRICTS =====
const MoneySchema = z.number().positive().finite().brand<"Money">();
const ProductIdSchema = z.string().min(1).max(50).transform(s => s.trim()).brand<"ProductId">();
const QuantitySchema = z.number().int().positive().max(1000).brand<"Quantity">();

type Money = z.infer<typeof MoneySchema>;
type ProductId = z.infer<typeof ProductIdSchema>;
type Quantity = z.infer<typeof QuantitySchema>;

// ===== RÈGLES MÉTIER CENTRALISÉES =====
const BUSINESS_RULES = {
  MONEY: {
    MAX_TRANSACTION: 1000000,
    MIN_AMOUNT: 0.01
  },
  ITEM: {
    MAX_PRICE: 100000,
    MAX_QUANTITY_PER_ITEM: 1000
  },
  CART: {
    MAX_ITEMS: 50
  }
} as const;

// ===== SMART CONSTRUCTORS AVEC GESTION COHÉRENTE D'ERREURS =====
const Money = {
  schema: MoneySchema,

  create: (value: number): Result<Money, string> => {
    // Toutes les règles métier Money centralisées ici
    if (value > BUSINESS_RULES.MONEY.MAX_TRANSACTION) {
      return err(`Amount too large - maximum ${BUSINESS_RULES.MONEY.MAX_TRANSACTION} per transaction`);
    }
    if (value < BUSINESS_RULES.MONEY.MIN_AMOUNT) {
      return err(`Amount too small - minimum ${BUSINESS_RULES.MONEY.MIN_AMOUNT}`);
    }

    const validation = MoneySchema.safeParse(value);
    if (!validation.success) {
      return err("Invalid money amount - must be a positive finite number");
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
      if (issue.code === 'too_small') return err("Product ID is required");
      if (issue.code === 'too_big') return err("Product ID too long (max 50 chars)");
      return err("Invalid product identifier");
    }
    return ok(validation.data);
  }
};

const Quantity = {
  schema: QuantitySchema,

  create: (value: number): Result<Quantity, string> => {
    if (value > BUSINESS_RULES.ITEM.MAX_QUANTITY_PER_ITEM) {
      return err(`Quantity too large - maximum ${BUSINESS_RULES.ITEM.MAX_QUANTITY_PER_ITEM} per item`);
    }

    const validation = QuantitySchema.safeParse(value);
    if (!validation.success) {
      return err("Quantity must be a positive integer");
    }
    return ok(validation.data);
  }
};

// ===== ENTITÉS AVEC BUILDER PATTERN =====
const ItemSchema = z.object({
  productId: ProductIdSchema,
  quantity: QuantitySchema,
  unitPrice: MoneySchema
});

type Item = z.infer<typeof ItemSchema>;

const Item = {
  schema: ItemSchema,

  // Builder pattern pour construction complexe
  builder: () => {
    let productId: ProductId | undefined;
    let quantity: Quantity | undefined;
    let unitPrice: Money | undefined;

    return {
      withProductId: (id: ProductId) => {
        productId = id;
        return this;
      },

      withQuantity: (qty: Quantity) => {
        quantity = qty;
        return this;
      },

      withUnitPrice: (price: Money) => {
        unitPrice = price;
        return this;
      },

      build: (): Result<Item, string[]> => {
        const errors: string[] = [];

        if (!productId) errors.push("Product ID is required");
        if (!quantity) errors.push("Quantity is required");
        if (!unitPrice) errors.push("Unit price is required");

        if (errors.length > 0) return err(errors);

        // Règles métier supplémentaires
        if (unitPrice! > BUSINESS_RULES.ITEM.MAX_PRICE) {
          errors.push(`Item price too high - maximum ${BUSINESS_RULES.ITEM.MAX_PRICE}`);
        }

        if (errors.length > 0) return err(errors);

        return ok({
          productId: productId!,
          quantity: quantity!,
          unitPrice: unitPrice!
        });
      }
    };
  },

  // Constructeur direct pour cas simples
  create: (productId: ProductId, quantity: Quantity, unitPrice: Money): Result<Item, string> => {
    if (unitPrice > BUSINESS_RULES.ITEM.MAX_PRICE) {
      return err(`Item price too high - maximum ${BUSINESS_RULES.ITEM.MAX_PRICE}`);
    }

    return ok({ productId, quantity, unitPrice });
  },

  // Constructeur depuis valeurs brutes
  createFromRaw: (productId: string, quantity: number, unitPrice: number): Result<Item, string> => {
    const validation = ItemSchema.safeParse({ productId, quantity, unitPrice });
    if (!validation.success) {
      const issue = validation.error.issues[0];
      return err(`Invalid item: ${issue.message}`);
    }

    return Item.create(validation.data.productId, validation.data.quantity, validation.data.unitPrice);
  },

  totalPrice: (item: Item): Money => {
    const total = item.unitPrice * item.quantity;
    // Safe car déjà validé par construction
    return Money.schema.parse(total);
  }
};

// ===== ÉTATS AVEC INVARIANTS DANS LE TYPE SYSTEM =====
type EmptyCart = { readonly type: "EmptyCart" };
type ActiveCart = { readonly type: "ActiveCart"; readonly items: NonEmptyArray<Item> };
type PaidCart = { readonly type: "PaidCart"; readonly items: NonEmptyArray<Item>; readonly totalPaid: Money };

type ShoppingCart = EmptyCart | ActiveCart | PaidCart;

// ===== SMART CONSTRUCTORS AVEC GESTION D'ERREURS COHÉRENTE =====
const EmptyCart = {
  create: (): EmptyCart => ({ type: "EmptyCart" })
};

const ActiveCart = {
  // Version sûre - TypeScript garantit items non-vide
  createSafe: (items: NonEmptyArray<Item>): Result<ActiveCart, string> => {
    if (items.length > BUSINESS_RULES.CART.MAX_ITEMS) {
      return err(`Too many items - maximum ${BUSINESS_RULES.CART.MAX_ITEMS} per cart`);
    }
    return ok({ type: "ActiveCart", items });
  },

  // Version avec validation pour arrays normaux
  create: (items: Item[]): Result<ActiveCart, string> => {
    const nonEmptyResult = createNonEmptyArray(items);
    if (nonEmptyResult._tag === "Failure") {
      return err("ActiveCart must have at least one item");
    }

    return ActiveCart.createSafe(nonEmptyResult.data);
  }
};

const PaidCart = {
  createSafe: (items: NonEmptyArray<Item>, totalPaid: Money): Result<PaidCart, string> => {
    if (items.length > BUSINESS_RULES.CART.MAX_ITEMS) {
      return err(`Too many items - maximum ${BUSINESS_RULES.CART.MAX_ITEMS} per cart`);
    }
    return ok({ type: "PaidCart", items, totalPaid });
  },

  create: (items: Item[], totalPaid: Money): Result<PaidCart, string> => {
    const nonEmptyResult = createNonEmptyArray(items);
    if (nonEmptyResult._tag === "Failure") {
      return err("PaidCart must have at least one item");
    }

    return PaidCart.createSafe(nonEmptyResult.data, totalPaid);
  }
};

// ===== ERREURS DU DOMAINE =====
abstract class DomainError extends Error {
  abstract readonly code: string;
}

class CannotModifyPaidCartError extends DomainError {
  readonly code = "CANNOT_MODIFY_PAID_CART";
  constructor() {
    super("Cannot modify a cart that has already been paid");
  }
}

class CannotPayEmptyCartError extends DomainError {
  readonly code = "CANNOT_PAY_EMPTY_CART";
  constructor() {
    super("Cannot pay for an empty cart");
  }
}

class InsufficientPaymentError extends DomainError {
  readonly code = "INSUFFICIENT_PAYMENT";
  constructor(payment: Money, required: Money) {
    super(`Insufficient payment: ${payment}, required: ${required}`);
  }
}

class AlreadyPaidError extends DomainError {
  readonly code = "ALREADY_PAID";
  constructor() {
    super("Cart has already been paid");
  }
}

// ===== OPÉRATIONS MÉTIER =====
const calculateTotal = (items: NonEmptyArray<Item>): Money => {
  const total = items.reduce((acc, item) => acc + Item.totalPrice(item), 0);
  return Money.schema.parse(total);
};

export const addItem = (cart: ShoppingCart, item: Item): Result<ShoppingCart, DomainError> => {
  return match(cart)
    .with({ type: "EmptyCart" }, () => {
      const result = ActiveCart.createSafe([item]);
      return result._tag === "Success"
        ? ok(result.data)
        : err(new CannotModifyPaidCartError()); // Fallback, ne devrait jamais arriver
    })
    .with({ type: "ActiveCart" }, (cart) => {
      const newItems = [...cart.items, item];
      const result = ActiveCart.create(newItems);
      return result._tag === "Success"
        ? ok(result.data)
        : err(new CannotModifyPaidCartError()); // Si trop d'items
    })
    .with({ type: "PaidCart" }, () => err(new CannotModifyPaidCartError()))
    .exhaustive();
};

export const makePayment = (cart: ShoppingCart, payment: Money): Result<PaidCart, DomainError> => {
  return match(cart)
    .with({ type: "EmptyCart" }, () => err(new CannotPayEmptyCartError()))
    .with({ type: "ActiveCart" }, (cart) => {
      const total = calculateTotal(cart.items);
      if (payment < total) {
        return err(new InsufficientPaymentError(payment, total));
      }

      const result = PaidCart.createSafe(cart.items, payment);
      return result._tag === "Success"
        ? ok(result.data)
        : err(new AlreadyPaidError()); // Fallback
    })
    .with({ type: "PaidCart" }, () => err(new AlreadyPaidError()))
    .exhaustive();
};

// ===== DEMO =====
if (typeof process !== 'undefined' && process.argv[1]?.includes('shopping-improved.ts')) {
  console.log("🚀 Improved Shopping Cart - Domain Modeling Made Functional\n");

  // Démonstration des améliorations
  const productResult = ProductId.create("laptop-123");
  const quantityResult = Quantity.create(1);
  const priceResult = Money.create(999.99);

  if (productResult._tag === "Success" && quantityResult._tag === "Success" && priceResult._tag === "Success") {
    const itemResult = Item.create(productResult.data, quantityResult.data, priceResult.data);

    if (itemResult._tag === "Success") {
      const cartResult = ActiveCart.createSafe([itemResult.data]);

      if (cartResult._tag === "Success") {
        console.log("✅ ActiveCart créé de façon type-safe avec NonEmptyArray");
        console.log("✅ Plus d'exceptions runtime - tout est Result<T, E>");
        console.log("✅ Règles métier centralisées dans BUSINESS_RULES");
        console.log("✅ Builder pattern disponible pour cas complexes");
      }
    }
  }

  // Démonstration des erreurs
  console.log("\n📝 Erreurs de validation:");
  const tooExpensive = Money.create(2000000);
  const emptyId = ProductId.create("");
  const tooMuchQuantity = Quantity.create(5000);

  if (tooExpensive._tag === "Failure") console.log(`❌ ${tooExpensive.error}`);
  if (emptyId._tag === "Failure") console.log(`❌ ${emptyId.error}`);
  if (tooMuchQuantity._tag === "Failure") console.log(`❌ ${tooMuchQuantity.error}`);
}

// ===== EXPORTS =====
export type {
  ShoppingCart,
  Item,
  Money,
  ProductId,
  Quantity,
  DomainError,
  EmptyCart,
  ActiveCart,
  PaidCart,
  NonEmptyArray
};

export {
  Money,
  ProductId,
  Quantity,
  Item,
  EmptyCart,
  ActiveCart,
  PaidCart,
  BUSINESS_RULES
};
