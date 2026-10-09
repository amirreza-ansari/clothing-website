export const USER_ROLES = ["user", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** Shipping address as consumed by UI code (serialized, plain JSON). */
export interface UserAddress {
  _id: string;
  /** ۱۰-digit Iranian postal code. */
  postalCode: string;
  /** Full address text, e.g. «فارس، لامرد، خیابان معلم، پلاک ۱۲». */
  address: string;
  city: string;
  receiverName: string;
  /** Iranian mobile format: 09xxxxxxxxx. */
  receiverPhone: string;
}

/**
 * User as consumed by UI code (serialized, plain JSON).
 * Authentication fields (OTP and password) are intentionally omitted; they must never leave the server.
 */
export interface User {
  _id: string;
  /** Iranian mobile format: 09xxxxxxxxx. */
  mobileNumber: string;
  name: string;
  email: string | null;
  role: UserRole;
  addresses: UserAddress[];
  /** Products the user has saved to their favorites. */
  favoriteProductIds: string[];
  createdAt: string;
  updatedAt: string;
}

/** Public user fields safe to render in navigation and client components. */
export type AuthUser = Pick<User, "_id" | "name" | "mobileNumber"> & {
  favoriteCount: number;
  addresses: UserAddress[];
  profileCompleted: boolean;
};
