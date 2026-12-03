import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronDown, Tag } from "lucide-react-native";
import { InputComponent } from "../../../components/InputComponent";
import { colors } from "../../../theme";
import { fetchVegetableCatalog } from "../api/products";
import type { ProductCategory, VegetableCatalogItem } from "../types";
import { CategorySheet } from "./CategorySheet";
import { styles } from "./VegetableCatalogPicker.styles";

export interface VegetableIdentitySelection {
  catalogId: string | null;
  productName: string;
  productType: ProductCategory | null;
}

interface VegetableCatalogPickerProps {
  initialName?: string;
  initialItemId?: string | null;
  initialCategory?: ProductCategory | null;
  catalogError?: string;
  nameError?: string;
  categoryError?: string;
  onChange: (selection: VegetableIdentitySelection) => void;
}

export const VegetableCatalogPicker: React.FC<VegetableCatalogPickerProps> = ({
  initialName = "",
  initialItemId,
  initialCategory = null,
  catalogError,
  nameError,
  categoryError,
  onChange,
}) => {
  const startCustom = Boolean(!initialItemId && initialName.trim());
  const [isCustom, setIsCustom] = useState(startCustom);
  const [query, setQuery] = useState(initialName);
  const [items, setItems] = useState<VegetableCatalogItem[]>([]);
  const [selected, setSelected] = useState<VegetableCatalogItem | null>(null);
  const [customCategory, setCustomCategory] = useState<ProductCategory | null>(startCustom ? initialCategory : null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isCustom) {
      setItems([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const search = query.trim();
      if (!search || (selected && search.toLowerCase() === selected.filipinoName.toLowerCase())) {
        setItems([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const result = await fetchVegetableCatalog(search);
        if (!cancelled) {
          const matching = result.filter((item) => !initialItemId || item.id === initialItemId || item.filipinoName.toLowerCase().includes(search.toLowerCase()) || item.englishName.toLowerCase().includes(search.toLowerCase()));
          setItems(matching);
          const initialItem = result.find((item) => item.id === initialItemId);
          if (initialItem) setSelected(initialItem);
        }
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [initialItemId, isCustom, query, selected]);

  const chooseCatalog = (item: VegetableCatalogItem) => {
    setIsCustom(false);
    setSelected(item);
    setQuery(item.filipinoName);
    setItems([]);
    onChange({ catalogId: item.id, productName: item.filipinoName, productType: item.category });
  };

  const enterCustomMode = () => {
    setIsCustom(true);
    setSelected(null);
    setItems([]);
    onChange({ catalogId: null, productName: query.trim(), productType: customCategory });
  };

  const exitCustomMode = () => {
    setIsCustom(false);
    setCustomCategory(null);
    onChange({ catalogId: null, productName: "", productType: null });
  };

  const trimmedQuery = query.trim();
  const showDropdown = !isCustom && !selected && (items.length > 0 || (trimmedQuery.length >= 2 && !loading));

  return (
    <View style={styles.container}>
      {isCustom ? (
        <View style={styles.customHeader}>
          <Text style={styles.customBadge}>Custom vegetable (Other)</Text>
          <Pressable onPress={exitCustomMode} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.switchText}>Search catalog instead</Text>
          </Pressable>
        </View>
      ) : null}

      <InputComponent
        label={isCustom ? "Custom vegetable name" : "Vegetable name"}
        placeholder={isCustom ? "Enter vegetable name" : "Search Filipino or English name"}
        value={query}
        error={nameError || catalogError}
        hint={isCustom ? "Enter the name buyers will see on the marketplace." : loading ? "Looking for vegetables..." : "Pick from the list or choose Other below."}
        leftIcon={<Tag size={18} color={colors.textMuted} />}
        onChangeText={(text) => {
          setQuery(text);
          if (isCustom) {
            onChange({ catalogId: null, productName: text, productType: customCategory });
          } else if (selected && text.trim().toLowerCase() !== selected.filipinoName.toLowerCase()) {
            setSelected(null);
            onChange({ catalogId: null, productName: "", productType: null });
          }
        }}
      />

      {showDropdown ? (
        <View style={styles.results}>
          {items.slice(0, 8).map((item) => (
            <Pressable key={item.id} onPress={() => chooseCatalog(item)} accessibilityRole="button" accessibilityLabel={`Choose ${item.filipinoName}, ${item.englishName}`} style={styles.result}>
              <View style={styles.resultText}>
                <Text style={styles.filipinoName}>{item.filipinoName}</Text>
                <Text style={styles.englishName}>{item.englishName}</Text>
              </View>
              <Text style={styles.category}>{item.category}</Text>
            </Pressable>
          ))}
          <Pressable onPress={enterCustomMode} accessibilityRole="button" accessibilityLabel="Other, enter custom vegetable name and category" style={[styles.result, styles.otherResult]}>
            <View style={styles.resultText}>
              <Text style={styles.filipinoName}>Other (not in catalog)</Text>
              <Text style={styles.englishName}>{trimmedQuery ? `Use "${trimmedQuery}" and pick a category` : "Enter custom name and category"}</Text>
            </View>
            <Text style={styles.category}>Custom</Text>
          </Pressable>
        </View>
      ) : !isCustom && !selected ? (
        <Pressable onPress={enterCustomMode} accessibilityRole="button" style={styles.otherTrigger}>
          <Text style={styles.otherTriggerText}>Other (not in catalog)</Text>
        </Pressable>
      ) : null}

      {!isCustom && selected ? (
        <View style={styles.selected}>
          <Text style={styles.selectedLabel}>Selected category</Text>
          <Text style={styles.selectedCategory}>{selected.category}</Text>
        </View>
      ) : null}

      {isCustom ? (
        <View>
          <Text style={styles.fieldLabel}>Category</Text>
          <Pressable
            onPress={() => setSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Choose vegetable category"
            style={[styles.categoryButton, categoryError && styles.categoryButtonError]}
          >
            <Text style={customCategory ? styles.categoryValue : styles.categoryPlaceholder}>
              {customCategory ?? "Choose category"}
            </Text>
            <ChevronDown size={18} color={colors.textMuted} />
          </Pressable>
          {categoryError ? <Text style={styles.errorText}>{categoryError}</Text> : null}
          <CategorySheet
            visible={sheetOpen}
            includeAll={false}
            selected={customCategory}
            onSelect={(value) => {
              if (value === "all") return;
              setCustomCategory(value);
              onChange({ catalogId: null, productName: query, productType: value });
            }}
            onClose={() => setSheetOpen(false)}
          />
        </View>
      ) : null}
    </View>
  );
};
