import React from "react";
import { Text, View } from "react-native";
import { InputComponent } from "../../../components/InputComponent";
import { styles } from "./ProductForm.styles";

export interface ProductAboutValues { description: string; storageTip: string; bestFor: string }

interface ProductFormAboutProps {
  values: ProductAboutValues;
  onChange: (next: ProductAboutValues) => void;
}

/** Three optional lines buyers see under the photo on the product page. */
export const ProductFormAbout: React.FC<ProductFormAboutProps> = ({ values, onChange }) => (
  <View style={styles.section}>
    <Text style={styles.sectionLabel}>About this item (optional)</Text>
    <Text style={[styles.sectionHint, { marginBottom: 12 }]}>Buyers see this under the photo. Leave a line empty and it is hidden.</Text>
    <InputComponent
      label="Description"
      placeholder="e.g. Fresh and crisp, picked this morning."
      value={values.description}
      multiline
      maxLength={500}
      textAlignVertical="top"
      inputWrapperStyle={{ minHeight: 88, alignItems: "flex-start" }}
      onChangeText={(description) => onChange({ ...values, description })}
    />
    <InputComponent
      label="How to keep it"
      placeholder="e.g. Cool, dry place. Lasts up to 2 weeks."
      value={values.storageTip}
      maxLength={200}
      onChangeText={(storageTip) => onChange({ ...values, storageTip })}
    />
    <InputComponent
      label="Good for"
      placeholder="e.g. Sinigang, tinola, chopsuey"
      value={values.bestFor}
      maxLength={200}
      onChangeText={(bestFor) => onChange({ ...values, bestFor })}
    />
  </View>
);
