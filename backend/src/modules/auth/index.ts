import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../../db/index";
import * as schema from "../../db/schema";
import { bearer, captcha, emailOTP, twoFactor } from "better-auth/plugins";
import { sendAuthCode, sendEmail } from "../../utils/email";
import { expo } from "@better-auth/expo";
import { readLoginBlock } from "../../utils/trust/read-login-block";
import { isRecaptchaEnabled, recaptchaMinScore } from "../../utils/recaptcha";
import { isFeatureEnabled } from "../../utils/feature-flags";
import { resolveWebAppBaseUrl } from "../../utils/admin-access";

const webBaseUrl = resolveWebAppBaseUrl();

export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.BETTER_AUTH_URL || undefined,
  onAPIError: {
    errorURL: `${webBaseUrl}/login`,
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for", "x-real-ip", "cf-connecting-ip"],
      trustedProxies: [
        "127.0.0.1",
        "::1",
        "10.0.0.0/8",
        "172.16.0.0/12",
        "192.168.0.0/16",
      ],
    },
  },
  trustedOrigins: [
    "agrivive://",
    webBaseUrl,
    ...(process.env.NODE_ENV !== "production"
      ? [
          "exp://",
          "http://localhost:*",
          "http://127.0.0.1:*",
          "http://10.0.2.2:*",
          "http://192.168.*:*",
          "http://10.*:*",
        ]
      : []),
    ...(process.env.MOBILE_TRUSTED_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    ...(process.env.WEB_TRUSTED_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            prompt: "select_account consent",
          },
        }
      : {},
  plugins: [
    expo(),
    bearer(),
    emailOTP({
      sendVerificationOnSignUp: true,
      disableSignUp: true,
      overrideDefaultEmailVerification: true,
      storeOTP: "hashed",
      sendVerificationOTP: async ({ email, otp, type }) => {
        if (type === "email-verification" && (await isFeatureEnabled("accreditation"))) {
          return;
        }
        return sendAuthCode(email, otp, type);
      },
    }),
    twoFactor({ issuer: "Agrivive" }),
    ...(isRecaptchaEnabled()
      ? [
          captcha({
            provider: "google-recaptcha",
            secretKey: process.env.RECAPTCHA_SECRET_KEY!.trim(),
            minScore: recaptchaMinScore(),
            endpoints: [
              "/sign-in/email",
              "/sign-in/email-otp",
              "/email-otp/send-verification-otp",
            ],
          }),
        ]
      : []),
  ],
  user: {
    additionalFields: {
      role: {
        defaultValue: ["buyer"],
        type: "string[]",
        required: true,
        returned: true,
        input: false,
      },
      accountStatus: {
        defaultValue: "active",
        type: "string",
        required: true,
        returned: true,
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        returned: true,
        input: false,
      },
      isActive: {
        defaultValue: true,
        type: "boolean",
        required: true,
        returned: true,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (incomingUser) => {
          const roles = Array.isArray((incomingUser as { role?: string[] }).role)
            ? (incomingUser as { role?: string[] }).role!
            : [];
          if (roles.includes("admin") || roles.includes("super_admin")) {
            return;
          }
          if (await isFeatureEnabled("accreditation")) {
            return {
              data: {
                ...incomingUser,
                accountStatus: "pending_accreditation",
                isActive: false,
                emailVerified: true,
              },
            };
          }
        },
      },
    },
    session: {
      create: {
        // Runs for every sign-in method. Blocked, deactivated, or suspended accounts never get a session.
        before: async (session) => {
          const reason = await readLoginBlock(session.userId);
          if (reason) throw new APIError("FORBIDDEN", { message: reason, code: "ACCOUNT_RESTRICTED" });
        },
      },
    },
  },
  emailVerification: {
    autoSignInAfterVerification: true,
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    async sendResetPassword({ user: targetUser, token }) {
      const resetLink = `${resolveWebAppBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;
      await sendEmail(
        targetUser.email,
        "Reset your Agrivive password",
        `Hello ${targetUser.name || "there"},\n\nA password reset was requested for your Agrivive account.\n\nOpen this link within 1 hour to set a new password:\n${resetLink}\n\nIf you did not expect this email, you can ignore it.`,
        `reset-password:${targetUser.id}:${token}`,
      );
    },
  },
});
