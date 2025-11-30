import * as z from "zod";
import { match } from "ts-pattern";

const Item = z.any()
type Item = z.infer<typeof Item>

const ActiveCart = z.object({ type: z.literal('ActiveCart'), unpaidItems: z.array(Item) })
type ActiveCart = z.infer<typeof ActiveCart>

const PaidCart = z.object({ type: z.literal('PaidCart'), paidItems: z.array(Item), payment: z.number() })
type PaidCart = z.infer<typeof PaidCart>

const EmptyCart = z.object({ type: z.literal('EmptyCart') });
type EmptyCart = z.infer<typeof EmptyCart>;


const ShoppingCart = z.discriminatedUnion("type", [EmptyCart, ActiveCart, PaidCart])
type ShoppingCart = z.infer<typeof ShoppingCart>

const createActiveCart = (items: Item[]): ActiveCart => ({ type: "ActiveCart", unpaidItems: items })
const createPaidCart = (items: Item[], payment: number): PaidCart => ({ type: "PaidCart", paidItems: items, payment })

export const addItem = (cart: ShoppingCart, item: Item): ShoppingCart => {
	return match(cart)
		.with({ type: "EmptyCart" }, () => createActiveCart([item]))
		.with({ type: "ActiveCart" }, (cart) => createActiveCart([...cart.unpaidItems, item]))
		.with({ type: "PaidCart" }, (cart) => (cart))
		.exhaustive()
}

export const makePayment = (cart: ShoppingCart, payment: number): ShoppingCart => {
	return match(cart)
		.with({ type: 'EmptyCart' }, cart => cart)
		.with({ type: 'ActiveCart' }, cart => createPaidCart(cart.unpaidItems, payment))
		.with({ type: 'PaidCart' }, cart => cart)
		.exhaustive()
}
