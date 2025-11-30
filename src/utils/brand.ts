type Brand<B> = { __brand: B };

export type Branded<TBrand, BrandName> = TBrand & Brand<BrandName>
