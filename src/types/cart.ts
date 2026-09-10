export interface CartItemSpecs {
  cpu: string;
  ram: string;
  storage: string;
  gpu: string;
  screenSize: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  englishName: string;
  brand: string;
  image: string;
  originalPrice: number;
  finalPrice: number;
  discountPercent: number;
  stock: number;
  warranty: string;
  specs: CartItemSpecs;
  quantity: number;
  giftWrap: boolean;
}

export interface CartProductInput {
  productId: string;
  slug: string;
  name: string;
  englishName: string;
  brand: string;
  image: string;
  originalPrice: number;
  finalPrice: number;
  discountPercent: number;
  stock: number;
  warranty: string;
  specs: CartItemSpecs;
}
