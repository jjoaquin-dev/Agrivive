import React from "react";
import { Pressable, Text, View } from "react-native";
import type { Coordinates } from "../../../components/MapPickerComponent";
import { openLegalPage } from "../../legal/legalLinks";
import { minuteLabel, weekdayNames } from "../../stall/stallFormat";
import { groupDays, is24Hours, type HoursDay } from "../../stall/stallSchedule";
import { profileSetupStyles as styles } from "../profileSetup.styles";

interface Props {
  personName: string;
  needsOwnerName: boolean;
  shopName: string;
  phoneNumber: string;
  hasAvatar: boolean;
  detailAddress: string;
  pickupInstructions?: string;
  coordinates: Coordinates;
  mediaCount: number;
  hours: HoursDay[];
  onEditStep: (step: number) => void;
}

function ReviewSection({ title, step, onEdit, children }: { title: string; step: number; onEdit: (step: number) => void; children: React.ReactNode }) {
  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHead}>
        <Text style={styles.reviewTitle}>{title}</Text>
        <Pressable onPress={() => onEdit(step)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Edit ${title}`} style={styles.reviewEdit}>
          <Text style={styles.reviewEditText}>Edit</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{value}</Text>
    </View>
  );
}

/** Final check before creating the seller's stall. */
export function StallReviewStep({
  personName,
  needsOwnerName,
  shopName,
  phoneNumber,
  hasAvatar,
  detailAddress,
  pickupInstructions,
  coordinates,
  mediaCount,
  hours,
  onEditStep,
}: Props) {
  const scheduleCards = groupDays(hours);
  return (
    <>
      <Text style={styles.fieldLabel}>Review Your Stall</Text>
      <Text style={styles.fieldHint}>Check your details below, then tap Create.</Text>

      <ReviewSection title="Your Details" step={0} onEdit={onEditStep}>
        {needsOwnerName && personName.trim() ? <ReviewRow label="Full Name" value={personName.trim()} /> : null}
        <ReviewRow label="Stall Name" value={shopName.trim()} />
        <ReviewRow label="Phone" value={phoneNumber.trim()} />
        <ReviewRow label="Profile Photo" value={hasAvatar ? "Added" : "Skipped (optional)"} />
      </ReviewSection>

      <ReviewSection title="Stall Location" step={1} onEdit={onEditStep}>
        <ReviewRow label="Address" value={detailAddress.trim()} />
        {pickupInstructions?.trim() ? <ReviewRow label="Pickup Note" value={pickupInstructions.trim()} /> : null}
        <ReviewRow label="Map Pin" value={`${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`} />
      </ReviewSection>

      <ReviewSection title="Stall Photos & Videos" step={2} onEdit={onEditStep}>
        <ReviewRow label="Uploaded" value={`${mediaCount} ${mediaCount === 1 ? "file" : "files"}`} />
      </ReviewSection>

      <ReviewSection title="Opening Hours" step={3} onEdit={onEditStep}>
        {scheduleCards.length ? scheduleCards.map((card) => {
          const daysLabel = card.weekdays.map((w) => weekdayNames[w].slice(0, 3)).join(", ");
          const timeLabel = is24Hours(card.opensMinute, card.closesMinute)
            ? "Open 24 hours"
            : `${minuteLabel(card.opensMinute)} - ${minuteLabel(card.closesMinute)}`;
          return <ReviewRow key={card.weekdays.join("-")} label={daysLabel} value={timeLabel} />;
        }) : <ReviewRow label="Schedule" value="All days closed" />}
      </ReviewSection>

      <View style={styles.termsCard}>
        <Text style={styles.fieldHint}>
          By tapping Create, you confirm your agreement to our{" "}
          <Text style={{ textDecorationLine: "underline" }} onPress={() => openLegalPage("terms")}>Terms of Use</Text>
          {" "}and{" "}
          <Text style={{ textDecorationLine: "underline" }} onPress={() => openLegalPage("privacy")}>Privacy Policy</Text>.
        </Text>
      </View>
    </>
  );
}
