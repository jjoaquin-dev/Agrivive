import React, { useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { MapPin, Search, X } from "lucide-react-native";
import { colors } from "../../theme";
import { searchDavaoLocations, type DavaoLocationResult } from "../../utils/davaoLocation";
import { mapLocationSearchStyles as styles } from "./MapLocationSearch.styles";

interface MapLocationSearchProps {
  onSelect: (result: DavaoLocationResult) => void;
}

export function MapLocationSearch({ onSelect }: MapLocationSearchProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<DavaoLocationResult[]>([]);
  const [searched, setSearched] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = async () => {
    const clean = query.trim();
    if (clean.length < 2) {
      setError("Type at least 2 letters to search in Davao City.");
      setResults([]);
      setSearched(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const matches = await searchDavaoLocations(clean, controller.signal);
      setResults(matches);
      setSearched(true);
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setError(err?.message || "Could not search Davao City places right now.");
      setResults([]);
      setSearched(false);
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    abortRef.current?.abort();
    setQuery("");
    setResults([]);
    setSearched(false);
    setError(null);
  };

  const pick = (item: DavaoLocationResult) => {
    onSelect(item);
    setQuery(item.shortLabel);
    setResults([]);
    setSearched(false);
    setError(null);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <View style={styles.inputBox}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              if (error) setError(null);
            }}
            onSubmitEditing={() => void runSearch()}
            placeholder="Search market, street, or barangay in Davao City"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            accessibilityLabel="Search Davao City location"
            style={styles.input}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={clear}
              accessibilityRole="button"
              accessibilityLabel="Clear location search"
              style={styles.clearButton}
            >
              <X size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={() => void runSearch()}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel="Search Davao City map"
          style={({ pressed }) => [styles.searchButton, pressed && styles.searchButtonPressed]}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.searchButtonText}>Find</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.hint}>Search uses OpenStreetMap Nominatim, limited to Davao City.</Text>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {searched ? (
        <View style={styles.resultsCard}>
          {results.length === 0 ? (
            <Text style={styles.emptyText}>No Davao City locations matched your search. Try another street or market name.</Text>
          ) : (
            results.map((item, idx) => (
              <Pressable
                key={item.placeId}
                onPress={() => pick(item)}
                accessibilityRole="button"
                accessibilityLabel={`Select ${item.shortLabel}`}
                style={({ pressed }) => [
                  styles.resultRow,
                  idx === results.length - 1 && styles.resultRowLast,
                  pressed && styles.resultRowPressed,
                ]}
              >
                <MapPin size={16} color={colors.primary} style={{ marginTop: 2 }} />
                <View style={styles.resultTextWrap}>
                  <Text style={styles.resultTitle}>{item.shortLabel}</Text>
                  <Text style={styles.resultAddress} numberOfLines={2}>
                    {item.displayName}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}
