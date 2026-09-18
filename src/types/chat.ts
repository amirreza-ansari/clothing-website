export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  requestId: string;
  message: string;
  history: ChatMessage[];
  productSlug?: string;
  /** Public IDs from the most recent recommendation cards; always re-read server-side. */
  productIds?: string[];
}

export interface ChatProduct {
  id: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  specs: string[];
  reason: string;
}

export type ChatStatus = "ok" | "unavailable" | "budget" | "limited";
export interface ChatResponse {
  answer: string;
  products: ChatProduct[];
  status: ChatStatus;
}

export interface ShoppingFilters {
  category: string | null;
  brands: string[];
  keywords: string[];
  minPrice: number | null;
  maxPrice: number | null;
  minRam: number | null;
  maxRam: number | null;
  cpu: string | null;
  gpu: string | null;
  storage: string | null;
  minScreen: number | null;
  maxScreen: number | null;
}

export type ChatDecision =
  | { kind: "reply"; answer: string }
  | { kind: "search"; filters: ShoppingFilters; intent: string; purpose: string | null; budgetFlexible: boolean };
