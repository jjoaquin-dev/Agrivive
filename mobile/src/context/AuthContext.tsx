import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import * as SecureStore from "expo-secure-store";
import { authClient, setAccountClosedHandler } from "../api/client";
import { fetchSellerSetup, SellerSetupResponse } from "../api/seller";
import { disableNotificationDevice } from "../features/notifications/api/notification-devices";
import { clearReads } from "../api/readCache";
import { setShowingSaved } from "../api/readStatus";
import { DEVICE_ID_KEY } from "../features/notifications/api/deviceKey";

const ONBOARDING_KEY = "agrivive_onboarding_completed";

interface AuthContextType {
  isOnboardingCompleted: boolean;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  session: ReturnType<typeof authClient.useSession>["data"];
  isSessionPending: boolean;
  setup: SellerSetupResponse | null;
  loadingSetup: boolean;
  setupError: string | null;
  setupErrorStatus: number;
  accreditationPending: boolean;
  refreshSetup: () => Promise<SellerSetupResponse | null>;
  signOut: () => Promise<void>;
  isReady: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOnboardingCompleted, setIsOnboardingCompleted] = useState<boolean>(false);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [setup, setSetup] = useState<SellerSetupResponse | null>(null);
  const [loadingSetup, setLoadingSetup] = useState<boolean>(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupErrorStatus, setSetupErrorStatus] = useState<number>(0);
  const [accreditationPending, setAccreditationPending] = useState<boolean>(false);

  const { data: session, isPending: isSessionPendingRaw } = authClient.useSession();
  const [sessionTimedOut, setSessionTimedOut] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => setSessionTimedOut(true), 600);
    return () => clearTimeout(timer);
  }, []);

  const isSessionPending = isSessionPendingRaw && !sessionTimedOut;

  useEffect(() => {
    async function loadInitialState() {
      try {
        const completed = await SecureStore.getItemAsync(ONBOARDING_KEY);
        setIsOnboardingCompleted(completed === "true");
      } catch (err) {
        console.error("Failed to load onboarding status", err);
      } finally {
        setIsReady(true);
      }
    }
    void loadInitialState();
  }, []);

  const refreshSetup = useCallback(async (): Promise<SellerSetupResponse | null> => {
    const sUser = session?.user as { role?: string[]; accountStatus?: string } | undefined;
    const roles = sUser?.role ?? [];
    if (roles.includes("admin") || roles.includes("super_admin")) {
      setSetup(null);
      setAccreditationPending(false);
      setSetupError("Administrator accounts can only be used on the Agrivive website.");
      setSetupErrorStatus(403);
      return null;
    }

    setLoadingSetup(true);
    setSetupError(null);
    setSetupErrorStatus(0);
    try {
      const data = await fetchSellerSetup();
      setSetup(data);
      setAccreditationPending(false);
      return data;
    } catch (err: any) {
      if (err?.statusCode === 401) {
        setSetup(null);
        setAccreditationPending(false);
        return null;
      }
      if (
        err?.statusCode === 403 &&
        (err?.data?.code === "ACCREDITATION_PENDING" || /accreditation/i.test(String(err?.message ?? "")))
      ) {
        setSetup(null);
        setAccreditationPending(true);
        return null;
      }
      if (err?.statusCode === 403) console.warn("Account is not open:", err?.message);
      else console.error("Failed to fetch seller setup", err);
      setSetup(null);
      setAccreditationPending(false);
      setSetupError(err?.message || "Could not load seller setup status");
      setSetupErrorStatus(typeof err?.statusCode === "number" ? err.statusCode : 0);
      return null;
    } finally {
      setLoadingSetup(false);
    }
  }, [session?.user]);

  useEffect(() => {
    setAccountClosedHandler((message) => {
      setSetup(null);
      setSetupError(message);
      setSetupErrorStatus(403);
    });
    return () => setAccountClosedHandler(null);
  }, []);

  useEffect(() => {
    if (session?.user) {
      void refreshSetup();
    } else {
      setSetup(null);
      setAccreditationPending(false);
    }
  }, [session?.user?.id, refreshSetup]);

  const completeOnboarding = async () => {
    try {
      await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
      setIsOnboardingCompleted(true);
    } catch (err) {
      console.error("Failed to persist onboarding state", err);
    }
  };

  const resetOnboarding = async () => {
    try {
      await SecureStore.deleteItemAsync(ONBOARDING_KEY);
      setIsOnboardingCompleted(false);
    } catch (err) {
      console.error("Failed to reset onboarding state", err);
    }
  };

  const handleSignOut = async () => {
    try {
      const deviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);
      if (deviceId) {
        await disableNotificationDevice(deviceId);
        await SecureStore.deleteItemAsync(DEVICE_ID_KEY);
      }
    } catch (err) {
      console.warn("Could not turn off push on sign out", err);
    }
    try {
      await authClient.signOut();
      clearReads();
      setShowingSaved(null);
      setSetup(null);
      setAccreditationPending(false);
    } catch (err) {
      console.error("Sign out error", err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isOnboardingCompleted,
        completeOnboarding,
        resetOnboarding,
        session,
        isSessionPending,
        setup,
        loadingSetup,
        setupError,
        setupErrorStatus,
        accreditationPending,
        refreshSetup,
        signOut: handleSignOut,
        isReady,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
