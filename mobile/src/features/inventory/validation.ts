import type { CreateProductInput, UpdateProductInput } from "./types";

export interface ProductFormErrors {
  catalogId?: string;
  productName?: string;
  imagUrl?: string;
  productPrice?: string;
  priceReductionAmount?: string;
  minimumPrice?: string;
  productQty?: string;
  productType?: string;
  scalingType?: string;
  lowStockThreshold?: string;
  general?: string;
}

export function hasTwoDecimalsOrLess(val: number): boolean {
  if (!Number.isFinite(val)) return false;
  const scaled = val * 100;
  return Math.abs(scaled - Math.round(scaled)) < 0.00001;
}

export function validateCreateProduct(
  input: Partial<CreateProductInput>,
  mediaCount = input.media?.length ?? 0,
): {
  isValid: boolean;
  errors: ProductFormErrors;
} {
  const errors: ProductFormErrors = {};

  if (input.catalogId) {
    if (!input.catalogId.trim()) errors.catalogId = "Please choose a vegetable from the list.";
  } else {
    const customName = input.productName?.trim() ?? "";
    if (!customName) errors.catalogId = "Choose a vegetable or use Other to enter a name.";
    else if (customName.length < 2) errors.productName = "Enter a vegetable name with at least 2 characters.";
    if (!input.productType) errors.productType = "Please choose a category for this vegetable.";
  }

  if ((!input.imagUrl || !input.imagUrl.trim()) && mediaCount === 0) {
    errors.imagUrl = "Please add at least one photo or video of the produce.";
  }

  if (input.productPrice === undefined || input.productPrice === null || isNaN(input.productPrice)) {
    errors.productPrice = "Please enter a selling price.";
  } else if (input.productPrice < 1 || input.productPrice > 99_999_999.99) {
    errors.productPrice = "Price must be between ₱1 and ₱99,999,999.99.";
  } else if (!hasTwoDecimalsOrLess(input.productPrice)) {
    errors.productPrice = "Price may have at most two decimal places.";
  }

  validatePriceReduction(input, errors);

  if (input.productQty === undefined || input.productQty === null || isNaN(input.productQty)) {
    errors.productQty = "Please enter available quantity.";
  } else if (input.productQty < 0.01 || input.productQty > 99_999_999) {
    errors.productQty = "Quantity must be between 0.01 and 99,999,999.";
  } else if (!hasTwoDecimalsOrLess(input.productQty)) {
    errors.productQty = "Quantity may have at most two decimal places.";
  }

  if (!input.scalingType) {
    errors.scalingType = "Please select a selling unit.";
  }

  if (input.lowStockThreshold !== undefined && input.lowStockThreshold !== null) {
    if (input.lowStockThreshold < 0 || input.lowStockThreshold > 99_999_999.99) {
      errors.lowStockThreshold = "Threshold must be a non-negative number.";
    } else if (!hasTwoDecimalsOrLess(input.lowStockThreshold)) {
      errors.lowStockThreshold = "Threshold may have at most two decimal places.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateUpdateProduct(input: Partial<UpdateProductInput>): {
  isValid: boolean;
  errors: ProductFormErrors;
} {
  const errors: ProductFormErrors = {};

  if (input.catalogId !== undefined && input.catalogId !== null && !input.catalogId.trim()) {
    errors.catalogId = "Please choose a vegetable from the list.";
  }
  if (input.productName !== undefined && input.productName.trim().length < 2) {
    errors.productName = "Enter a vegetable name with at least 2 characters.";
  }
  if (input.catalogId === null && !input.productType && input.productType !== undefined) {
    errors.productType = "Please choose a category for this vegetable.";
  }

  if (input.productPrice !== undefined) {
    if (isNaN(input.productPrice) || input.productPrice < 1 || input.productPrice > 99_999_999.99) {
      errors.productPrice = "Price must be between ₱1 and ₱99,999,999.99.";
  } else if (!hasTwoDecimalsOrLess(input.productPrice)) {
      errors.productPrice = "Price may have at most two decimal places.";
    }
  }

  validatePriceReduction(input, errors);

  if (input.lowStockThreshold !== undefined && input.lowStockThreshold !== null) {
    if (input.lowStockThreshold < 0 || input.lowStockThreshold > 99_999_999.99) {
      errors.lowStockThreshold = "Threshold must be a non-negative number.";
    } else if (!hasTwoDecimalsOrLess(input.lowStockThreshold)) {
      errors.lowStockThreshold = "Threshold may have at most two decimal places.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

function validatePriceReduction(
  input: Partial<CreateProductInput | UpdateProductInput>,
  errors: ProductFormErrors,
) {
  const drop = input.priceReductionAmount;
  const minimum = input.minimumPrice;

  if (drop !== undefined &&
    (isNaN(drop) || drop < 0 || drop > 99_999_999.99 || !hasTwoDecimalsOrLess(drop))) {
    errors.priceReductionAmount = "Enter a peso amount like 1.25, with up to 2 numbers after the dot.";
  } else if (drop !== undefined && drop > 0 && input.productPrice !== undefined && drop >= input.productPrice) {
    errors.priceReductionAmount = "The drop must be smaller than the selling price.";
  }

  if (minimum !== undefined && minimum !== null) {
    if (isNaN(minimum) || minimum < 1 || minimum > 99_999_999.99 || !hasTwoDecimalsOrLess(minimum)) {
      errors.minimumPrice = "Final price must be at least ₱1, with up to 2 numbers after the dot.";
    }
    if (input.productPrice !== undefined && minimum > input.productPrice) {
      errors.minimumPrice = "Final price cannot be higher than the selling price.";
    }
  }

  if (drop !== undefined && drop > 0 && (minimum === undefined || minimum === null)) {
    errors.minimumPrice = "Enter a final price so the drops know where to stop.";
  }
}
