import React, { useState, useRef } from "react";
import { Alert, View, Text, ScrollView, KeyboardAvoidingView, Platform, Pressable } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useCanGoBack, useRouter } from "expo-router";
import { ArrowLeft, ArrowRight, ChevronLeft } from "lucide-react-native";
import { useAuth } from "../../../src/context/AuthContext";
import { createSellerProfile, updateSellerPersonalName } from "../../../src/api/seller";
import { colors, spacing } from "../../../src/theme";
import { SetupProgress } from "../../../src/features/profile/components/SetupProgress";
import { profileSetupStyles as styles } from "../../../src/features/profile/profileSetup.styles";
import { InputComponent } from "../../../src/components/InputComponent";
import { ButtonComponent } from "../../../src/components/ButtonComponent";
import { MapPickerComponent, Coordinates, DAVAO_CITY_COORDINATES } from "../../../src/components/MapPickerComponent";
import { StallHoursSetupSection } from "../../../src/features/stall/components/StallHoursSetupSection";
import { StallMediaSection } from "../../../src/features/stall/components/StallMediaSection";
import { defaultHours, type HoursDay } from "../../../src/features/stall/components/StallHoursEditor";
import { saveStallHours } from "../../../src/features/orders/api/seller-pickup";
import { validateSellerSetup, validateSellerSetupStep, type SellerSetupErrors } from "../../../src/features/profile/sellerSetupValidation";
import { useProfileAvatar } from "../../../src/features/profile/hooks/useProfileAvatar";
import { ProfileEditPhotoRow } from "../../../src/features/profile/components/ProfileEditPhotoRow";
import { ProfilePhotoSheet } from "../../../src/features/profile/components/ProfilePhotoSheet";
import { StallReviewStep } from "../../../src/features/profile/components/StallReviewStep";

const STALL_PARTS = [
  "Part 1 of 5: Your Details", "Part 2 of 5: Stall Location",
  "Part 3 of 5: Stall Photos & Videos", "Part 4 of 5: Opening Hours", "Part 5 of 5: Review & Create",
] as const;

export default function ProfileSetupScreen() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const insets = useSafeAreaInsets();
  const { session, setup, refreshSetup } = useAuth();
  const avatar = useProfileAvatar();
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const filledAddress = useRef("");

  const existingAccountName = (setup?.account?.name || session?.user?.name || "").trim();
  const needsOwnerName = !existingAccountName || existingAccountName === "Seller" || existingAccountName === "Buyer";

  const [step, setStep] = useState(0);
  const [personName, setPersonName] = useState(needsOwnerName ? "" : existingAccountName);
  const [shopName, setShopName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [detailAddress, setDetailAddress] = useState("");
  const [pickupInstructions, setPickupInstructions] = useState("");
  const [coordinates, setCoordinates] = useState<Coordinates>(DAVAO_CITY_COORDINATES);
  const [loading, setLoading] = useState(false);
  const [mediaCount, setMediaCount] = useState(0);
  const [hours, setHours] = useState<HoursDay[]>(defaultHours);
  const [errors, setErrors] = useState<SellerSetupErrors>({});

  const formInput = { personName, needsOwnerName, phoneNumber, shopName, detailAddress, coordinates, mediaCount, hours };
  const clear = (key: keyof SellerSetupErrors) => setErrors((prev) => ({ ...prev, [key]: undefined, general: undefined }));
  const goToStep = (target: number) => { setErrors({}); setStep(target); scrollViewRef.current?.scrollTo({ y: 0, animated: false }); };

  const handlePrev = () => {
    if (step > 0) return goToStep(step - 1);
    setErrors({});
    if (router.canGoBack()) router.back();
  };

  const handleNext = () => {
    const stepErrors = validateSellerSetupStep(step, formInput);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      const firstMsg = Object.values(stepErrors).find(Boolean);
      if (firstMsg) Alert.alert("Check Your Stall", firstMsg);
      return;
    }
    goToStep(Math.min(step + 1, STALL_PARTS.length - 1));
  };

  const handleSaveProfile = async () => {
    const allErrors = validateSellerSetup(formInput);
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      const firstMsg = Object.values(allErrors).find(Boolean);
      if (firstMsg) Alert.alert("Check Your Stall", firstMsg);
      return;
    }
    setLoading(true);
    setErrors({});
    try {
      if (needsOwnerName && personName.trim()) await updateSellerPersonalName(personName.trim());
      await createSellerProfile({ shopName: shopName.trim(), detailAddress: detailAddress.trim(), phoneNumber: phoneNumber.trim(), pickupInstructions: pickupInstructions.trim() || null, latitude: coordinates.latitude, longitude: coordinates.longitude });
      try { await saveStallHours(hours); } catch (hoursError: any) {
        const reason = typeof hoursError?.message === "string" && hoursError.message ? ` (${hoursError.message})` : "";
        Alert.alert("Hours Not Saved", `Your stall is ready, but your opening hours did not save${reason}. Set them in Stall Hours before buyers reserve.`);
      }
      const nextSetup = await refreshSetup();
      if (nextSetup && !nextSetup.emailVerified) {
        router.replace({ pathname: "/(auth)/verify-email", params: { email: session?.user?.email ?? "", sent: "true" } });
        return;
      }
      if (nextSetup?.passwordSetupRequired || nextSetup?.nextStep === "password-setup") {
        router.replace("/(auth)/password-setup");
        return;
      }
      router.replace("/(app)/(tabs)/home");
    } catch (err: any) {
      console.error("Seller profile setup failed", err);
      setErrors({ general: err?.message || "Could not save profile. Please check all fields and try again." });
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } finally {
      setLoading(false);
    }
  };

  const isLastStep = step === STALL_PARTS.length - 1;
  const canGoPrev = step > 0 || canGoBack;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <KeyboardAvoidingView style={styles.keyboardContainer} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.topRow}>
          {canGoPrev ? (
            <Pressable onPress={handlePrev} accessibilityRole="button" accessibilityLabel="Previous step" style={styles.back}>
              <ChevronLeft size={24} color={colors.text} />
            </Pressable>
          ) : <View style={styles.back} />}
          <Text style={styles.topTitle}>Agrivive Seller Setup</Text>
          <View style={styles.back} />
        </View>
        <ScrollView ref={scrollViewRef} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={styles.header}>
            <Text style={styles.title}>Set Up Your Stall</Text>
            <Text style={styles.subtitle}>Step 2 of 3 · Your Stall</Text>
            <SetupProgress current={2} />
            <Text style={styles.partBadge}>{STALL_PARTS[step]}</Text>
          </View>
          {errors.general ? <View style={styles.errorBox}><Text style={styles.errorBoxText}>{errors.general}</Text></View> : null}

          {step === 0 ? (
            <>
              <Text style={styles.fieldLabel}>Profile Photo (Optional)</Text>
              <Text style={styles.fieldHint}>You can skip this for now and add a photo later in Profile.</Text>
              <ProfileEditPhotoRow avatarUrl={setup?.account?.image || session?.user?.image} initial={(personName.trim() || existingAccountName || "S")[0].toUpperCase()} uploading={avatar.uploading} onPress={avatar.openSheet} />
              {needsOwnerName ? (
                <InputComponent label="Your Full Name" placeholder="e.g. Juan dela Cruz" value={personName} error={errors.personName} hint="Shown as stall owner and used for seller review" onChangeText={(text) => { setPersonName(text); clear("personName"); }} />
              ) : null}
              <InputComponent label="Stall Name" placeholder="e.g. Dela Cruz Fresh Veggies" value={shopName} error={errors.shopName} onChangeText={(text) => { setShopName(text); clear("shopName"); }} />
              <InputComponent label="Phone Number" placeholder="09123456789" keyboardType="phone-pad" value={phoneNumber} error={errors.phoneNumber} hint="Buyers contact you about reservations" onChangeText={(text) => { setPhoneNumber(text); clear("phoneNumber"); }} />
            </>
          ) : null}

          {step === 1 ? (
            <>
              <Text style={styles.fieldLabel}>Stall Location</Text>
              <Text style={styles.fieldHint}>Search in Davao City, tap the map, or use My GPS Location. Only Davao City locations are allowed.</Text>
              <MapPickerComponent initialCoordinates={coordinates} error={errors.coordinates}
                onCoordinatesChange={(newCoords, suggestedAddress) => {
                  setCoordinates(newCoords);
                  if (suggestedAddress && (!detailAddress.trim() || detailAddress === filledAddress.current)) {
                    setDetailAddress(suggestedAddress);
                    filledAddress.current = suggestedAddress;
                  }
                  clear("coordinates");
                }} />
              <View style={styles.afterMap}>
                <InputComponent label="Address" placeholder="e.g. Stall #14, Vegetable Section, Bankerohan" multiline numberOfLines={2} value={detailAddress} error={errors.detailAddress}
                  hint="Shown on buyer reservations and pickup directions." onChangeText={(text) => { setDetailAddress(text); clear("detailAddress"); }} />
                <InputComponent label="Pickup Instructions (Optional)" placeholder="e.g. Beside Gate 2, green tarpaulin" multiline numberOfLines={2} maxLength={500}
                  value={pickupInstructions} hint="Helps buyers find your stall during pickup." onChangeText={setPickupInstructions} />
              </View>
            </>
          ) : null}

          {step === 2 ? (
            <StallMediaSection required error={errors.media} onCountChange={(count) => { setMediaCount(count); if (count > 0) clear("media"); }} />
          ) : null}

          {step === 3 ? (
            <StallHoursSetupSection days={hours} error={errors.hours}
              onChange={(weekday, patch) => { setHours((rows) => rows.map((row) => (row.weekday === weekday ? { ...row, ...patch } : row))); clear("hours"); }} />
          ) : null}
          {step === 4 ? (
            <StallReviewStep {...formInput} pickupInstructions={pickupInstructions} hasAvatar={Boolean(setup?.account?.image || session?.user?.image)} coordinates={coordinates}
              onEditStep={goToStep} />
          ) : null}
        </ScrollView>

        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <ButtonComponent title="Previous" variant="secondary" icon={<ArrowLeft size={18} color={canGoPrev && !loading ? colors.primary : colors.textMuted} />} onPress={handlePrev} disabled={!canGoPrev || loading} style={styles.navButton} />
          <ButtonComponent title={isLastStep ? "Create" : "Next"} icon={<ArrowRight size={18} color={colors.white} />} onPress={isLastStep ? handleSaveProfile : handleNext} loading={loading} style={styles.navButton} />
        </View>
      </KeyboardAvoidingView>
      <ProfilePhotoSheet visible={avatar.sheetOpen} onTake={avatar.takePhoto} onChoose={avatar.choosePhoto} onClose={avatar.closeSheet} />
    </SafeAreaView>
  );
}
