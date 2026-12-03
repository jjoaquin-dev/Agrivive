import type { HoursDay } from "../stall/components/StallHoursEditor";
import { isInsideDavaoCity } from "../../utils/davaoLocation";
import { MAX_SELLER_MEDIA } from "../../api/sellerMedia";

export type SellerSetupErrors = {
  personName?: string;
  shopName?: string;
  phoneNumber?: string;
  detailAddress?: string;
  coordinates?: string;
  media?: string;
  hours?: string;
  general?: string;
};

export type SellerSetupInput = {
  personName: string;
  needsOwnerName: boolean;
  phoneNumber: string;
  shopName: string;
  detailAddress: string;
  coordinates: { latitude: number; longitude: number } | null;
  mediaCount: number;
  hours: HoursDay[];
};

export function validateSellerSetupStep(step: number, input: SellerSetupInput): SellerSetupErrors {
  const errors: SellerSetupErrors = {};
  if (step === 0) {
    if (input.needsOwnerName && !input.personName.trim()) {
      errors.personName = "Please enter your full personal name.";
    }
    if (!input.shopName.trim()) errors.shopName = "Please enter your stall or shop name.";
    if (!input.phoneNumber.trim()) errors.phoneNumber = "Please enter your contact phone number.";
    else if (input.phoneNumber.trim().length < 7) errors.phoneNumber = "Please enter a valid phone number (at least 7 digits).";
  } else if (step === 1) {
    const pin = input.coordinates;
    if (!pin || typeof pin.latitude !== "number" || typeof pin.longitude !== "number") {
      errors.coordinates = "Please set your stall location on the map.";
    } else if (!isInsideDavaoCity(pin.latitude, pin.longitude)) {
      errors.coordinates = "Stall location must be inside Davao City.";
    }
    if (!input.detailAddress.trim()) errors.detailAddress = "Please enter your stall address or market section.";
  } else if (step === 2) {
    if (input.mediaCount < 1) {
      errors.media = "Add at least 1 stall photo or video.";
    } else if (input.mediaCount > MAX_SELLER_MEDIA) {
      errors.media = `You can upload at most ${MAX_SELLER_MEDIA} stall photos and videos combined.`;
    }
  } else if (step === 3) {
    if (input.hours.every((day) => day.isClosed)) errors.hours = "Open at least one day so buyers can reserve pickup times.";
  }
  return errors;
}

/** Checks the first-time setup form and returns a plain message for each field that needs fixing. */
export function validateSellerSetup(input: SellerSetupInput): SellerSetupErrors {
  return {
    ...validateSellerSetupStep(0, input),
    ...validateSellerSetupStep(1, input),
    ...validateSellerSetupStep(2, input),
    ...validateSellerSetupStep(3, input),
  };
}
