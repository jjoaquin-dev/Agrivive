import React from "react";
import { View } from "react-native";
import { ProductMediaField } from "./ProductMediaField";
import { VegetableCatalogPicker, type VegetableIdentitySelection } from "./VegetableCatalogPicker";
import type { ListingMediaItem, ProductCategory, StagedListingMediaItem } from "../types";
import type { ProductFormErrors } from "../validation";

interface ProductFormIdentityProps {
  mode: "create" | "edit";
  productId?: string;
  initialMedia?: ListingMediaItem[];
  displayImageUrl: string;
  initialName?: string;
  initialCatalogId?: string | null;
  initialCategory?: ProductCategory | null;
  errors: ProductFormErrors;
  onStagedMediaChange: (items: StagedListingMediaItem[]) => void;
  onIdentityChange: (selection: VegetableIdentitySelection) => void;
}

export const ProductFormIdentity: React.FC<ProductFormIdentityProps> = ({
  mode,
  productId,
  initialMedia,
  displayImageUrl,
  initialName,
  initialCatalogId,
  initialCategory,
  errors,
  onStagedMediaChange,
  onIdentityChange,
}) => (
  <View>
    <ProductMediaField
      mode={mode}
      productId={productId}
      initialMedia={initialMedia}
      legacyImageUrl={displayImageUrl || null}
      error={errors.imagUrl}
      onStagedMediaChange={onStagedMediaChange}
    />
    <VegetableCatalogPicker
      initialName={initialName}
      initialItemId={initialCatalogId}
      initialCategory={initialCategory}
      catalogError={errors.catalogId}
      nameError={errors.productName}
      categoryError={errors.productType}
      onChange={onIdentityChange}
    />
  </View>
);
