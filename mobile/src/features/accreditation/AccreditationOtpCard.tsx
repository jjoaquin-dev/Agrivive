import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { ButtonComponent } from "../../components/ButtonComponent";
import { sendMobileAccreditationOtp, verifyMobileAccreditationOtp } from "./api";
import { accreditationStyles as styles } from "./accreditation.styles";

export function AccreditationOtpCard({
  onActivated,
  onError,
}: {
  onActivated: () => Promise<void>;
  onError: (msg: string | null) => void;
}) {
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  async function handleSendOtp() {
    setBusy(true);
    onError(null);
    setOtpMessage(null);
    try {
      const res = await sendMobileAccreditationOtp();
      if (res.alreadyActive) {
        await onActivated();
        return;
      }
      setOtpMessage(`Sent 6-digit code to ${res.email}`);
    } catch (err: any) {
      onError(err?.message || "Could not send verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    if (!/^\d{6}$/.test(otp.trim())) {
      onError("Enter the 6-digit code from your email.");
      return;
    }
    setBusy(true);
    onError(null);
    try {
      await verifyMobileAccreditationOtp(otp.trim());
      await onActivated();
    } catch (err: any) {
      onError(err?.message || "Invalid or expired verification code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Verify With Email Code</Text>
      <Text style={styles.bodyText}>
        Document review is turned off. Request a 6-digit code to activate your seller account.
      </Text>
      {otpMessage ? <Text style={styles.metaText}>{otpMessage}</Text> : null}
      <View style={styles.actions}>
        <ButtonComponent
          title="Send 6-Digit Code"
          variant="secondary"
          loading={busy}
          onPress={() => void handleSendOtp()}
        />
      </View>
      <Text style={styles.fieldLabel}>6-digit code</Text>
      <TextInput
        value={otp}
        onChangeText={(v) => setOtp(v.replace(/\D/g, "").slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
        placeholder="000000"
        placeholderTextColor="#7A8875"
        style={styles.noteInput}
      />
      <View style={styles.actions}>
        <ButtonComponent
          title="Verify & Activate"
          loading={busy}
          onPress={() => void handleVerifyOtp()}
        />
      </View>
    </View>
  );
}
