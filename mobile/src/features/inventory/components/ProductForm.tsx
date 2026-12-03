import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { ButtonComponent } from "../../../components/ButtonComponent";
import {
  type CreateProductInput,
  type Product,
  type ProductCategory,
  type ProductScalingType,
  type StagedListingMediaItem,
  type UpdateProductInput,
} from "../types";
import { validateCreateProduct, validateUpdateProduct, type ProductFormErrors } from "../validation";
import { ProductFormAbout, type ProductAboutValues } from "./ProductFormAbout";
import { ProductFormIdentity } from "./ProductFormIdentity";
import { ProductFormOperations } from "./ProductFormOperations";
import { styles } from "./ProductForm.styles";

const aboutToSend = (about: ProductAboutValues) => ({
  description: about.description.trim() || null,
  storageTip: about.storageTip.trim() || null,
  bestFor: about.bestFor.trim() || null,
});

/** Only the lines the seller changed, so saving other fields does not touch them. */
function changedAbout(about: ProductAboutValues, product: Product) {
  const next = aboutToSend(about);
  return {
    ...(next.description !== (product.description ?? null) ? { description: next.description } : {}),
    ...(next.storageTip !== (product.storageTip ?? null) ? { storageTip: next.storageTip } : {}),
    ...(next.bestFor !== (product.bestFor ?? null) ? { bestFor: next.bestFor } : {}),
  };
}

interface ProductFormProps {
  mode: "create" | "edit";
  initialProduct?: Product;
  onSubmit: (data: CreateProductInput | UpdateProductInput) => Promise<void>;
  loading: boolean;
  submitButtonText?: string;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  mode,
  initialProduct,
  onSubmit,
  loading,
  submitButtonText = mode === "create" ? "Save Produce" : "Save Changes",
}) => {
  const [catalogId, setCatalogId] = useState<string | null>(initialProduct?.vegetableCatalogId ?? null);
  const [productName, setProductName] = useState(initialProduct?.productName ?? "");
  const [productType, setProductType] = useState<ProductCategory | null>(initialProduct?.productType ?? null);
  const [imagUrl] = useState(initialProduct?.imagUrl || "");
  const [displayImageUrl] = useState(initialProduct?.displayImageUrl || initialProduct?.imagUrl || "");
  const [stagedMedia, setStagedMedia] = useState<StagedListingMediaItem[]>([]);
  const [productPrice, setProductPrice] = useState(initialProduct?.productPrice ? String(initialProduct.productPrice) : "");
  const [priceReductionAmount, setPriceReductionAmount] = useState(initialProduct?.priceReductionAmount != null ? String(initialProduct.priceReductionAmount) : "");
  const [minimumPrice, setMinimumPrice] = useState(initialProduct?.minimumPrice != null ? String(initialProduct.minimumPrice) : "");
  const [lowStockThreshold, setLowStockThreshold] = useState(initialProduct?.lowStockThreshold != null ? String(initialProduct.lowStockThreshold) : "");
  const [productQty, setProductQty] = useState(initialProduct?.productQty ? String(initialProduct.productQty) : "");
  const [scalingType, setScalingType] = useState<ProductScalingType>(initialProduct?.scalingType || "kilo");
  const [isMarketable, setIsMarketable] = useState(initialProduct ? initialProduct.isMarketable : true);
  const [about, setAbout] = useState<ProductAboutValues>({
    description: initialProduct?.description ?? "",
    storageTip: initialProduct?.storageTip ?? "",
    bestFor: initialProduct?.bestFor ?? "",
  });
  const [errors, setErrors] = useState<ProductFormErrors>({});

  const clearFieldError = (field: keyof ProductFormErrors) => {
    if (errors[field] || errors.general) setErrors((prev) => ({ ...prev, [field]: undefined, general: undefined }));
  };

  const handleSubmit = async () => {
    const numPrice = parseFloat(productPrice);
    const numPriceReduction = priceReductionAmount.trim() ? parseFloat(priceReductionAmount) : 0;
    const numMinimumPrice = minimumPrice.trim() ? parseFloat(minimumPrice) : undefined;
    const numQty = parseFloat(productQty);
    const numThreshold = lowStockThreshold.trim() ? parseFloat(lowStockThreshold) : null;

    if (mode === "create") {
      const payload: CreateProductInput = {
        ...(catalogId ? { catalogId } : {
          productName: productName.trim(),
          ...(productType ? { productType } : {}),
        }),
        ...(imagUrl ? { imagUrl } : {}),
        ...(stagedMedia.length ? { media: stagedMedia.map(({ displayUrl: _d, ...rest }) => rest) } : {}),
        productPrice: numPrice,
        priceReductionAmount: numPriceReduction,
        minimumPrice: numMinimumPrice,
        productQty: numQty,
        scalingType,
        isMarketable,
        ...(numThreshold !== null ? { lowStockThreshold: numThreshold } : {}),
        ...aboutToSend(about),
      };
      const result = validateCreateProduct(payload, stagedMedia.length);
      if (!result.isValid) return setErrors(result.errors);
      try { await onSubmit(payload); }
      catch (err: any) {
        setErrors({ general: err?.message || "Could not create product. Please try again." });
      }
      return;
    }

    const customName = productName.trim();
    if (!catalogId && (!customName || !productType)) {
      return setErrors({
        ...(customName.length < 2 ? { productName: "Enter a vegetable name with at least 2 characters." } : {}),
        ...(!productType ? { productType: "Please choose a category for this vegetable." } : {}),
      });
    }
    const initialPrice = initialProduct?.productPrice == null ? null : Number(initialProduct.productPrice);
    const initialReduction = Number(initialProduct?.priceReductionAmount ?? 0);
    const initialMinimum = initialProduct?.minimumPrice == null ? null : Number(initialProduct.minimumPrice);
    const pricingChanged = numPrice !== initialPrice || numPriceReduction !== initialReduction || (numMinimumPrice ?? null) !== initialMinimum;
    const initialThreshold = initialProduct?.lowStockThreshold == null ? null : Number(initialProduct.lowStockThreshold);
    const initialCatalogId = initialProduct?.vegetableCatalogId ?? null;
    const identityPatch = catalogId
      ? (catalogId !== initialCatalogId ? { catalogId } : {})
      : {
          ...(initialCatalogId !== null ? { catalogId: null } : {}),
          ...(customName !== (initialProduct?.productName ?? "") ? { productName: customName } : {}),
          ...(productType && productType !== initialProduct?.productType ? { productType } : {}),
        };
    const payload: UpdateProductInput = {
      ...(numThreshold !== initialThreshold ? { lowStockThreshold: numThreshold } : {}),
      ...identityPatch,
      imagUrl: imagUrl || undefined,
      ...(pricingChanged ? { productPrice: numPrice, priceReductionAmount: numPriceReduction, minimumPrice: numMinimumPrice ?? null } : {}),
      ...(initialProduct ? changedAbout(about, initialProduct) : {}),
      isMarketable,
    };
    const result = validateUpdateProduct(payload);
    if (!result.isValid) return setErrors(result.errors);
    try { await onSubmit(payload); }
    catch (err: any) {
      setErrors({ general: err?.message || "Could not save product. Please try again." });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {errors.general ? <View style={styles.errorBox}><Text style={styles.errorBoxText}>{errors.general}</Text></View> : null}
        <ProductFormIdentity
          mode={mode}
          productId={initialProduct?.id}
          initialMedia={initialProduct?.media}
          displayImageUrl={displayImageUrl}
          initialName={initialProduct?.productName}
          initialCatalogId={initialProduct?.vegetableCatalogId}
          initialCategory={initialProduct?.productType ?? null}
          errors={errors}
          onStagedMediaChange={(items) => { setStagedMedia(items); clearFieldError("imagUrl"); }}
          onIdentityChange={(selection) => {
            setCatalogId(selection.catalogId);
            setProductName(selection.productName);
            setProductType(selection.productType);
            setErrors((prev) => ({ ...prev, catalogId: undefined, productName: undefined, productType: undefined, general: undefined }));
          }}
        />
        <ProductFormOperations
          mode={mode}
          scalingType={scalingType}
          setScalingType={setScalingType}
          productQty={productQty}
          setProductQty={setProductQty}
          productPrice={productPrice}
          setProductPrice={setProductPrice}
          priceReductionAmount={priceReductionAmount}
          setPriceReductionAmount={setPriceReductionAmount}
          minimumPrice={minimumPrice}
          setMinimumPrice={setMinimumPrice}
          lowStockThreshold={lowStockThreshold}
          setLowStockThreshold={setLowStockThreshold}
          isMarketable={isMarketable}
          setIsMarketable={setIsMarketable}
          errors={errors}
          clearFieldError={clearFieldError}
        />
        <ProductFormAbout values={about} onChange={setAbout} />
      </ScrollView>
      <View style={styles.footer}>
        <ButtonComponent title={submitButtonText} onPress={handleSubmit} loading={loading} style={styles.submitButton} textStyle={styles.submitText} />
      </View>
    </KeyboardAvoidingView>
  );
};
