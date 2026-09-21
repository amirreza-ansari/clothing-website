"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { getSessionUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User";
import {
  IRANIAN_MOBILE_REGEX,
  POSTAL_CODE_REGEX,
  normalizeMobileNumber,
  normalizePostalCode,
  type AddressDraft,
} from "@/lib/address";
import type { UserAddress } from "@/types/user";

export type SaveAddressActionState = {
  address?: UserAddress;
  error?: string;
};

export type DeleteAddressActionState = {
  error?: string;
};

function parseAddressInput(input: AddressDraft): {
  address?: AddressDraft;
  error?: string;
} {
  const receiverName = String(input.receiverName ?? "").trim();
  const receiverPhone = normalizeMobileNumber(
    String(input.receiverPhone ?? ""),
  );
  const city = String(input.city ?? "").trim();
  const postalCode = normalizePostalCode(String(input.postalCode ?? ""));
  const address = String(input.address ?? "").trim();

  if (receiverName.length < 2 || receiverName.length > 50) {
    return { error: "نام گیرنده باید بین ۲ تا ۵۰ کاراکتر باشد." };
  }

  if (!IRANIAN_MOBILE_REGEX.test(receiverPhone)) {
    return { error: "شماره موبایل معتبر نیست. مثال: ۰۹۱۲۳۴۵۶۷۸۹" };
  }

  if (!city) {
    return { error: "نام شهر را وارد کنید." };
  }

  if (!POSTAL_CODE_REGEX.test(postalCode)) {
    return { error: "کد پستی باید دقیقاً ۱۰ رقم باشد." };
  }

  if (address.length < 10) {
    return { error: "آدرس کامل باید حداقل ۱۰ کاراکتر باشد." };
  }

  return {
    address: {
      receiverName,
      receiverPhone,
      city,
      postalCode,
      address,
    },
  };
}

function serializeAddress(address: unknown): UserAddress | null {
  if (!address || typeof address !== "object") return null;

  const savedAddress = address as {
    _id?: unknown;
    postalCode?: unknown;
    address?: unknown;
    city?: unknown;
    receiverName?: unknown;
    receiverPhone?: unknown;
  };

  if (!savedAddress._id) return null;

  return {
    _id: String(savedAddress._id),
    postalCode: String(savedAddress.postalCode),
    address: String(savedAddress.address),
    city: String(savedAddress.city),
    receiverName: String(savedAddress.receiverName),
    receiverPhone: String(savedAddress.receiverPhone),
  };
}

export async function saveAddressAction(
  input: AddressDraft,
): Promise<SaveAddressActionState> {
  const userId = await getSessionUserId();

  if (!userId) {
    redirect("/login");
  }

  const parsed = parseAddressInput(input);

  if (!parsed.address) {
    return { error: parsed.error };
  }

  try {
    await connectDB();

    const user = await UserModel.findByIdAndUpdate(
      userId,
      { $push: { addresses: parsed.address } },
      { new: true, select: "addresses" },
    ).lean();

    const savedAddress = user?.addresses?.[user.addresses.length - 1];

    if (!savedAddress) {
      return { error: "ذخیره آدرس انجام نشد. لطفاً دوباره تلاش کنید." };
    }

    const address = serializeAddress(savedAddress);

    if (!address) {
      return { error: "ذخیره آدرس انجام نشد. لطفاً دوباره تلاش کنید." };
    }

    revalidatePath("/checkout/shipping");
    revalidatePath("/account", "layout");

    return { address };
  } catch (error) {
    console.error("Saving checkout address failed", error);
    return { error: "ذخیره آدرس انجام نشد. لطفاً دوباره تلاش کنید." };
  }
}

export async function updateAddressAction(
  addressId: string,
  input: AddressDraft,
): Promise<SaveAddressActionState> {
  const userId = await getSessionUserId();

  if (!userId) {
    redirect("/login");
  }

  if (!addressId || !Types.ObjectId.isValid(addressId)) {
    return { error: "شناسه آدرس نامعتبر است." };
  }

  const parsed = parseAddressInput(input);

  if (!parsed.address) {
    return { error: parsed.error };
  }

  try {
    await connectDB();

    const addressObjectId = new Types.ObjectId(addressId);
    const user = await UserModel.findOneAndUpdate(
      { _id: userId, "addresses._id": addressObjectId },
      {
        $set: {
          "addresses.$.receiverName": parsed.address.receiverName,
          "addresses.$.receiverPhone": parsed.address.receiverPhone,
          "addresses.$.city": parsed.address.city,
          "addresses.$.postalCode": parsed.address.postalCode,
          "addresses.$.address": parsed.address.address,
        },
      },
      { new: true, select: "addresses" },
    ).lean();

    if (!user) {
      return { error: "آدرس موردنظر یافت نشد." };
    }

    const savedAddress = user.addresses?.find(
      (address) => String(address._id) === addressId,
    );
    const address = serializeAddress(savedAddress);

    if (!address) {
      return { error: "به‌روزرسانی آدرس انجام نشد. لطفاً دوباره تلاش کنید." };
    }

    revalidatePath("/checkout/shipping");
    revalidatePath("/account", "layout");

    return { address };
  } catch (error) {
    console.error("Updating checkout address failed", error);
    return { error: "به‌روزرسانی آدرس انجام نشد. لطفاً دوباره تلاش کنید." };
  }
}

export async function deleteAddressAction(
  addressId: string,
): Promise<DeleteAddressActionState> {
  const userId = await getSessionUserId();

  if (!userId) {
    redirect("/login");
  }

  if (!addressId || !Types.ObjectId.isValid(addressId)) {
    return { error: "شناسه آدرس نامعتبر است." };
  }

  try {
    await connectDB();

    const addressObjectId = new Types.ObjectId(addressId);
    const result = await UserModel.updateOne(
      { _id: userId, "addresses._id": addressObjectId },
      { $pull: { addresses: { _id: addressObjectId } } },
    );

    if (!result.modifiedCount) {
      return { error: "آدرس موردنظر یافت نشد یا حذف نشد." };
    }

    revalidatePath("/checkout/shipping");
    revalidatePath("/account", "layout");

    return {};
  } catch (error) {
    console.error("Deleting checkout address failed", error);
    return { error: "حذف آدرس انجام نشد. لطفاً دوباره تلاش کنید." };
  }
}
