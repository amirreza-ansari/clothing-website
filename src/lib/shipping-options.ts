export type ShippingDeliveryDate = {
  dayName: string;
  dayNumber: string;
  monthName: string;
  fullDate: string;
};

export type ShippingTimeSlot = {
  id: string;
  label: string;
  disabled: boolean;
};

const TEHRAN_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Tehran",
  weekday: "short",
});

const TEHRAN_HOUR_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Tehran",
  hour: "numeric",
  hour12: false,
});

const PERSIAN_DATE_FORMATTER = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  calendar: "persian",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const PERSIAN_DAY_NUMBER_FORMATTER = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  calendar: "persian",
  day: "numeric",
});

const JALALI_DATE_FORMATTER = new Intl.DateTimeFormat("en-US-u-ca-persian", {
  timeZone: "Asia/Tehran",
  calendar: "persian",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string {
  return parts.find((part) => part.type === type)?.value ?? "";
}

function formatJalaliDeliveryDate(date: Date): ShippingDeliveryDate {
  const displayParts = PERSIAN_DATE_FORMATTER.formatToParts(date);
  const dateParts = JALALI_DATE_FORMATTER.formatToParts(date);

  return {
    dayName: partValue(displayParts, "weekday"),
    dayNumber: PERSIAN_DAY_NUMBER_FORMATTER.format(date),
    monthName: partValue(displayParts, "month"),
    fullDate: `${partValue(dateParts, "year")}/${partValue(dateParts, "month")}/${partValue(dateParts, "day")}`,
  };
}

export function getFallbackDeliveryDates(count = 3): ShippingDeliveryDate[] {
  const dates: ShippingDeliveryDate[] = [];
  let cursor = new Date();

  while (dates.length < Math.max(0, count)) {
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);

    if (TEHRAN_WEEKDAY_FORMATTER.format(cursor) === "Fri") {
      continue;
    }

    dates.push(formatJalaliDeliveryDate(cursor));
  }

  return dates;
}

export function getFallbackTimeSlots(): ShippingTimeSlot[] {
  return [
    { id: "15-16", label: "۱۵ تا ۱۶", disabled: false },
    { id: "16-17", label: "۱۶ تا ۱۷", disabled: true },
  ];
}

export function getShippingTimeSlots(
  date?: string | null,
  now = new Date(),
): ShippingTimeSlot[] {
  const selectedDate = date ?? "";
  const isToday = selectedDate === JALALI_DATE_FORMATTER.format(now);
  const currentHour = Number(TEHRAN_HOUR_FORMATTER.format(now)) || 0;

  return [
    {
      id: "15-16",
      label: "۱۵ تا ۱۶",
      disabled: isToday && currentHour >= 15,
    },
    {
      id: "16-17",
      label: "۱۶ تا ۱۷",
      disabled: true,
    },
  ];
}
