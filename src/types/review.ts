/** Review as consumed by UI code (serialized, plain JSON). */
export interface Review {
  _id: string;
  productId: string;
  userId: string;
  /** Star rating, 1–5. */
  rating: number;
  /** Farsi review text. */
  comment: string;
  /** Only approved reviews are shown on the PDP. */
  isApproved: boolean;
  isRejected?: boolean;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
}
