import React, { useRef, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import * as Location from "expo-location";
import { Expand, LocateFixed } from "lucide-react-native";
import { colors } from "../theme";
import { ButtonComponent } from "./ButtonComponent";
import { getStallAddressSuggestion } from "./map-picker/location-address";
import { MapPickerMap, type MapPickerMapHandle } from "./map-picker/MapPickerMap";
import { MapPickerFullScreen } from "./map-picker/MapPickerFullScreen";
import { MapLocationSearch } from "./map-picker/MapLocationSearch";
import { isInsideDavaoCity, type DavaoLocationResult } from "../utils/davaoLocation";
import styles from "./map-picker/MapPicker.styles";
import type { Coordinates } from "./map-picker/types";

export type { Coordinates } from "./map-picker/types";

export const DAVAO_CITY_COORDINATES = {
  latitude: 7.0731,
  longitude: 125.6128,
};

export interface MapPickerComponentProps {
  initialCoordinates?: Coordinates | null;
  onCoordinatesChange?: (coords: Coordinates, suggestedAddress?: string) => void;
  height?: number;
  readOnly?: boolean;
  error?: string | null;
}

export const MapPickerComponent: React.FC<MapPickerComponentProps> = ({
  initialCoordinates,
  onCoordinatesChange,
  height = 200,
  readOnly = false,
  error,
}) => {
  const safeInitial =
    initialCoordinates && isInsideDavaoCity(initialCoordinates.latitude, initialCoordinates.longitude)
      ? initialCoordinates
      : DAVAO_CITY_COORDINATES;
  const [selectedCoords, setSelectedCoords] = useState<Coordinates>(safeInitial);
  const [boundaryError, setBoundaryError] = useState<string | null>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const [locating, setLocating] = useState(false);
  const mapRef = useRef<MapPickerMapHandle | null>(null);
  const fullMapRef = useRef<MapPickerMapHandle | null>(null);
  const addressRun = useRef(0);
  const onCoordinatesChangeRef = useRef(onCoordinatesChange);
  onCoordinatesChangeRef.current = onCoordinatesChange;

  const snapBackToValidPin = () => {
    mapRef.current?.panTo(selectedCoords.latitude, selectedCoords.longitude);
    fullMapRef.current?.panTo(selectedCoords.latitude, selectedCoords.longitude);
  };

  // Pin placement is restricted to Davao City. Reverse geocoding fills the address a moment later.
  const handleMapCoordinatesChange = async (coordinates: Coordinates) => {
    if (!isInsideDavaoCity(coordinates.latitude, coordinates.longitude)) {
      setBoundaryError("Stall location must be inside Davao City.");
      snapBackToValidPin();
      return;
    }
    setBoundaryError(null);
    setSelectedCoords(coordinates);
    onCoordinatesChangeRef.current?.(coordinates);
    const run = ++addressRun.current;
    const suggestedAddress = await getStallAddressSuggestion(coordinates);
    if (suggestedAddress && run === addressRun.current) onCoordinatesChangeRef.current?.(coordinates, suggestedAddress);
  };

  const handleSearchSelect = (place: DavaoLocationResult) => {
    const nextCoords = { latitude: place.latitude, longitude: place.longitude };
    if (!isInsideDavaoCity(nextCoords.latitude, nextCoords.longitude)) {
      setBoundaryError("Choose a place inside Davao City.");
      return;
    }
    addressRun.current++;
    setBoundaryError(null);
    setSelectedCoords(nextCoords);
    mapRef.current?.panTo(nextCoords.latitude, nextCoords.longitude);
    fullMapRef.current?.panTo(nextCoords.latitude, nextCoords.longitude);
    onCoordinatesChangeRef.current?.(nextCoords, place.displayName);
  };

  const closeFullScreen = () => {
    setFullScreen(false);
    mapRef.current?.panTo(selectedCoords.latitude, selectedCoords.longitude);
  };

  const handleUseCurrentLocation = async () => {
    if (readOnly) return;
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location Permission", "You can still search or tap the map to place your pin in Davao City.", [{ text: "OK" }]);
        return;
      }

      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const newCoords = {
        latitude: parseFloat(location.coords.latitude.toFixed(6)),
        longitude: parseFloat(location.coords.longitude.toFixed(6)),
      };

      if (!isInsideDavaoCity(newCoords.latitude, newCoords.longitude)) {
        setBoundaryError("Your current GPS location is outside Davao City. Search or tap inside Davao City instead.");
        Alert.alert("Outside Davao City", "Only stalls inside Davao City can register on Agrivive. Search for your Davao City market or tap the map.", [{ text: "OK" }]);
        return;
      }

      addressRun.current++;
      setBoundaryError(null);
      setSelectedCoords(newCoords);
      mapRef.current?.panTo(newCoords.latitude, newCoords.longitude);
      fullMapRef.current?.panTo(newCoords.latitude, newCoords.longitude);

      const suggestedAddress = await getStallAddressSuggestion(newCoords);
      onCoordinatesChangeRef.current?.(newCoords, suggestedAddress);
      if (!suggestedAddress) {
        Alert.alert("Address Unavailable", "Your GPS pin is set. Please enter your stall address and a nearby landmark.", [{ text: "OK" }]);
      }
    } catch {
      Alert.alert("Notice", "Could not detect GPS location. Please search or tap on the map to place your pin.");
    } finally {
      setLocating(false);
    }
  };

  const displayError = error || boundaryError;

  return (
    <View style={styles.container}>
      {!readOnly ? <MapLocationSearch onSelect={handleSearchSelect} /> : null}
      <View style={[styles.mapContainer, { height }, displayError ? styles.mapContainerError : null]}>
        <MapPickerMap
          ref={mapRef}
          coordinates={selectedCoords}
          readOnly={readOnly}
          onCoordinatesChange={handleMapCoordinatesChange}
        />
        {!readOnly ? (
          <Pressable onPress={() => setFullScreen(true)} accessibilityRole="button" accessibilityLabel="Open the map full screen" style={styles.expandButton}>
            <Expand size={18} color={colors.text} />
          </Pressable>
        ) : null}
      </View>
      {displayError ? <Text style={styles.errorText}>{displayError}</Text> : null}

      <View style={styles.footerRow}>
        <View style={styles.coordsInfo}>
          <Text style={styles.coordsLabel}>Confirmed Pin (Davao City):</Text>
          <Text style={styles.coordsValue}>
            {selectedCoords.latitude.toFixed(4)}, {selectedCoords.longitude.toFixed(4)}
          </Text>
        </View>
        {!readOnly ? (
          <ButtonComponent
            title={locating ? "Locating..." : "My GPS Location"}
            icon={<LocateFixed size={16} color={colors.primary} />}
            onPress={handleUseCurrentLocation}
            variant="secondary"
            loading={locating}
            style={styles.locButton}
            textStyle={styles.locButtonText}
          />
        ) : null}
      </View>
      {!readOnly ? (
        <MapPickerFullScreen
          visible={fullScreen}
          coordinates={selectedCoords}
          locating={locating}
          boundaryError={boundaryError}
          mapRef={fullMapRef}
          onCoordinatesChange={handleMapCoordinatesChange}
          onSearchSelect={handleSearchSelect}
          onUseLocation={handleUseCurrentLocation}
          onClose={closeFullScreen}
        />
      ) : null}
    </View>
  );
};
