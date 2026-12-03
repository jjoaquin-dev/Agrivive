import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ButtonComponent } from "../../src/components/ButtonComponent";
import { useAuth } from "../../src/context/AuthContext";
import { formatDateTime } from "../../src/utils/dates";
import {
  fetchMyAccreditation,
  type MobileMyAccreditation,
  submitMobileAccreditation,
  uploadMobileDocument,
} from "../../src/features/accreditation/api";
import { AccreditationOtpCard } from "../../src/features/accreditation/AccreditationOtpCard";
import { accreditationStyles as styles } from "../../src/features/accreditation/accreditation.styles";
import { useLiveSocket } from "../../src/features/notifications/live/useLiveSocket";
import { useRefreshOnSignal } from "../../src/hooks/useRefreshOnSignal";

interface PickedDocument {
  uri: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
}

export default function MobileAccreditationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { refreshSetup, signOut } = useAuth();
  const [data, setData] = useState<MobileMyAccreditation | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idPhoto, setIdPhoto] = useState<PickedDocument | null>(null);
  const [permitDoc, setPermitDoc] = useState<PickedDocument | null>(null);
  const [notes, setNotes] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (!quiet) { setLoading(true); setError(null); }
    try {
      const res = await fetchMyAccreditation();
      setData(res);
      if (res.account.accountStatus === "active") {
        await refreshSetup();
        router.replace("/");
      }
    } catch (err: any) {
      if (!quiet) setError(err?.message || "Could not load your account review status.");
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [refreshSetup, router]);

  useEffect(() => { void load(); }, [load]);
  useLiveSocket(true);
  useRefreshOnSignal(() => void load(true), { pushTypes: ["seller_accreditation"], enabled: true });

  function setTarget(target: "id" | "permit", item: PickedDocument) {
    setError(null);
    if (target === "id") setIdPhoto(item);
    else setPermitDoc(item);
  }

  async function pickPhoto(target: "id" | "permit") {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Allow photo access in Settings so you can pick a photo.");
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    setTarget(target, {
      uri: asset.uri,
      name: asset.fileName || `${target}-document.jpg`,
      mimeType: asset.mimeType || "image/jpeg",
      sizeBytes: asset.fileSize ?? undefined,
    });
  }

  async function pickFile(target: "id" | "permit") {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
      copyToCacheDirectory: true,
    });
    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    setTarget(target, {
      uri: asset.uri,
      name: asset.name || `${target}-document.pdf`,
      mimeType: asset.mimeType || "application/octet-stream",
      sizeBytes: asset.size ?? undefined,
    });
  }

  async function handleSubmit() {
    const reusableId = data?.availableDocuments.find((d) => d.purpose === "accreditation_id");
    if (!idPhoto && !reusableId) {
      setError("Choose a clear photo or PDF of your government ID first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const uploadedId = idPhoto ? await uploadMobileDocument({ ...idPhoto, purpose: "accreditation_id" }) : reusableId!;
      const docs: { documentId: string; label: "government_id" | "business_permit" }[] = [
        { documentId: uploadedId.id, label: "government_id" },
      ];
      if (permitDoc) {
        const permit = await uploadMobileDocument({ ...permitDoc, purpose: "accreditation_business_permit" });
        docs.push({ documentId: permit.id, label: "business_permit" });
      }
      await submitMobileAccreditation({ targetRole: "seller", notes: notes.trim() || undefined, documents: docs });
      setIdPhoto(null);
      setPermitDoc(null);
      await load();
    } catch (err: any) {
      setError(err?.message || "Could not send your documents. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const app = data?.latestApplication;
  const canSendForm = !app || app.status === "rejected";

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Account Review</Text>
      <Text style={styles.subtitle}>
        {data?.featureEnabled
          ? "Send a clear photo or PDF of your government ID. A reviewer checks it before you open your stall."
          : "Verify your email with a 6-digit code to finish setting up your seller account."}
      </Text>

      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

      {loading ? (
        <View style={styles.card}><Text style={styles.bodyText}>Checking your review status...</Text></View>
      ) : (
        <>
          {app ? (
            <View style={styles.card}>
              <View style={styles.badgeRow}>
                <Text style={styles.cardTitle}>Latest Application</Text>
                <View style={styles.badge}><Text style={styles.badgeText}>{app.status}</Text></View>
              </View>
              <Text style={styles.metaText}>{`Sent ${formatDateTime(app.createdAt)}`}</Text>
              {app.status === "pending" && data?.featureEnabled ? (
                <Text style={styles.bodyText}>Your documents are waiting for review. Tap Check Status Again after you receive our approval email.</Text>
              ) : null}
              {app.status === "rejected" && app.reviewNote ? (
                <View style={styles.errorBox}><Text style={styles.errorText}>{`Reviewer note: ${app.reviewNote}`}</Text></View>
              ) : null}
            </View>
          ) : null}

          {!data?.featureEnabled ? (
            <AccreditationOtpCard onError={setError} onActivated={async () => { await refreshSetup(); router.replace("/"); }} />
          ) : canSendForm ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{app?.status === "rejected" ? "Send Updated ID" : "Upload Your ID"}</Text>
              <Text style={styles.fieldLabel}>Government ID (required)</Text>
              <View style={styles.pickerRow}>
                <Pressable accessibilityRole="button" onPress={() => void pickPhoto("id")} style={styles.pickerButton}>
                  <Text style={styles.pickerButtonText} numberOfLines={1}>{idPhoto ? `Selected: ${idPhoto.name}` : "Choose ID Photo"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => void pickFile("id")} style={styles.pickerFileButton}>
                  <Text style={styles.pickerFileText}>PDF / File</Text>
                </Pressable>
              </View>

              <Text style={styles.fieldLabel}>Stall or business permit (optional)</Text>
              <View style={styles.pickerRow}>
                <Pressable accessibilityRole="button" onPress={() => void pickPhoto("permit")} style={styles.pickerButton}>
                  <Text style={styles.pickerButtonText} numberOfLines={1}>{permitDoc ? `Selected: ${permitDoc.name}` : "Choose Permit Photo"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => void pickFile("permit")} style={styles.pickerFileButton}>
                  <Text style={styles.pickerFileText}>PDF / File</Text>
                </Pressable>
              </View>
              <Text style={styles.pickerHint}>Supports JPG, PNG, WebP, or PDF up to 5 MB.</Text>
              <Text style={styles.fieldLabel}>Note for reviewer (optional)</Text>
              <TextInput value={notes} onChangeText={setNotes} multiline maxLength={1000} placeholder="Write a short note if needed" placeholderTextColor="#7A8875" style={styles.noteInput} />
              <View style={styles.actions}><ButtonComponent title={submitting ? "Sending..." : "Send for Review"} loading={submitting} onPress={() => void handleSubmit()} /></View>
            </View>
          ) : null}

          <View style={styles.actions}>
            <ButtonComponent title="Check Status Again" variant="secondary" onPress={() => void load()} />
            <ButtonComponent title="Sign Out" variant="ghost" onPress={() => void signOut().then(() => router.replace("/(auth)/login"))} />
          </View>
        </>
      )}
    </ScrollView>
  );
}
