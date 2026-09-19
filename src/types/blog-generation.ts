export interface BlogSource {
  title: string;
  url: string;
  excerpt: string;
}

export interface BlogGenerationRequest {
  productId: string;
  productVersion: string;
  idempotencyKey: string;
  notes: string;
  sources: BlogSource[];
}

export interface BlogGenerationStatus {
  id: string;
  productId: string;
  status: "running" | "completed" | "failed";
  draftId?: string;
  error?: string;
}

export interface BlogGenerationReview {
  model: string;
  productVersion: string;
  notes: string;
  sources: BlogSource[];
  warnings: string[];
  productChanged: boolean;
}
