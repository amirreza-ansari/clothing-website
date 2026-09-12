"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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

    const address: UserAddress = {
      _id: String(savedAddress._id),
      postalCode: String(savedAddress.postalCode),
      address: String(savedAddress.address),
      city: String(savedAddress.city),
      receiverName: String(savedAddress.receiverName),
      receiverPhone: String(savedAddress.receiverPhone),
    };

    revalidatePath("/checkout/shipping");

    return { address };
  } catch (error) {
    console.error("Saving checkout address failed", error);
    return { error: "ذخیره آدرس انجام نشد. لطفاً دوباره تلاش کنید." };
  }
}
