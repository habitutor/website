import { db } from "@habitutor/db";
import { logger } from "@habitutor/shared/logger";
import * as schema from "@habitutor/db/schema/auth";
import { expo } from "@better-auth/expo";
import { type } from "arktype";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { Resend } from "resend";
import { referral } from "./lib/referral";
import { generateDeleteAccountEmail } from "./lib/templates/delete-account";
import { generateResetPasswordEmail } from "./lib/templates/reset-password";
import { generateVerifyOtpEmail } from "./lib/templates/verify-otp";

const localDevOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const trustedOrigins = Array.from(
  new Set([
    process.env.CORS_ORIGIN || "http://localhost:3000",
    ...localDevOrigins,
    "https://habitutor.id",
    "https://www.habitutor.id",
    "https://api.habitutor.id",
    // Mobile app (Expo) deep-link scheme + dev-client origins
    "habitutor://",
    "exp://",
  ]),
);

const authBaseUrl = process.env.BETTER_AUTH_URL;
const parsedAuthBaseUrl = (() => {
  if (!authBaseUrl) {
    return null;
  }

  try {
    return new URL(authBaseUrl);
  } catch {
    return null;
  }
})();
const authHost = parsedAuthBaseUrl?.hostname;
const isHabitutorHost = authHost === "habitutor.id" || authHost?.endsWith(".habitutor.id");
const cookieDomain = process.env.BETTER_AUTH_COOKIE_DOMAIN?.trim() || (isHabitutorHost ? ".habitutor.id" : undefined);
const corsOrigin = process.env.CORS_ORIGIN?.trim();
const isLocalhostOrigin = (origin: string | undefined) => {
  if (!origin) return false;
  try {
    const hostname = new URL(origin).hostname;
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
};

const explicitCookieSameSite = process.env.BETTER_AUTH_COOKIE_SAMESITE?.trim();
const cookieSameSite =
  explicitCookieSameSite === "Lax" || explicitCookieSameSite === "Strict" || explicitCookieSameSite === "None"
    ? explicitCookieSameSite
    : isLocalhostOrigin(corsOrigin) && isHabitutorHost
      ? "None"
      : "Lax";

const cookieSecure =
  cookieSameSite === "None"
    ? true
    : process.env.BETTER_AUTH_COOKIE_SECURE === "true" ||
      (process.env.BETTER_AUTH_COOKIE_SECURE !== "false" &&
        (parsedAuthBaseUrl ? parsedAuthBaseUrl.protocol === "https:" : process.env.NODE_ENV === "production"));

const resendClient = new Resend(process.env.RESEND_API_KEY || "Re_api_key");

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),

  user: {
    additionalFields: {
      role: {
        type: "string",
        validator: {
          input: type('"user" | "admin"'),
        },
        defaultValue: "user",
        input: false,
      },
      isPremium: {
        type: "boolean",
        validator: {
          input: type("boolean"),
        },
        defaultValue: false,
        input: false,
      },
      flashcardStreak: {
        type: "number",
        validator: {
          input: type("number"),
        },
        defaultValue: 0,
        input: false,
      },
      lastCompletedFlashcardAt: {
        type: "date",
        validator: {
          input: type("Date"),
        },
        defaultValue: null,
        input: false,
      },
      premiumExpiresAt: {
        type: "date",
        validator: {
          input: type("Date"),
        },
        required: false,
        defaultValue: null,
        input: false,
      },
      premiumTier: {
        type: "string",
        validator: {
          input: type('"premium" | "premium2" | null'),
        },
        required: false,
        defaultValue: null,
        input: false,
      },
      phoneNumber: {
        type: "string",
        validator: {
          input: type("string | null"),
        },
        required: false,
        defaultValue: null,
        input: true,
      },
      referralCode: {
        type: "string",
        required: false,
        input: false,
      },
      referralUsage: {
        type: "number",
        required: false,
        defaultValue: 0,
        input: false,
      },
      dreamCampus: {
        type: "string",
        required: false,
        defaultValue: null,
        input: false,
      },
      dreamMajor: {
        type: "string",
        required: false,
        defaultValue: null,
        input: false,
      },
    },
    // Store-compliance requirement (Play "Account deletion" policy, App Store
    // guideline 5.1.1(v)): users must be able to delete their account in-app.
    // Password holders confirm with their password; OAuth-only users (no
    // password) confirm through this verification email instead.
    deleteUser: {
      enabled: true,
      sendDeleteAccountVerification: async ({ user, url }) => {
        resendClient.emails
          .send({
            from: "Habitutor <noreply@habitutor.id>",
            to: user.email,
            subject: "Konfirmasi Penghapusan Akun Habitutor",
            html: generateDeleteAccountEmail(user.name, url),
          })
          .catch(() => {
            logger.error("Failed to send delete account email");
          });
      },
    },
  },

  trustedOrigins,

  emailAndPassword: {
    enabled: true,
    // Kalau orang lain mendaftar duluan pakai email ini, reset password sekaligus mengeluarkannya.
    revokeSessionsOnPasswordReset: true,
    // Tautan reset hanya bisa dibuka pemilik email, jadi emailnya terbukti. Login Google ke akun
    // email/password baru diizinkan Better Auth setelah email terverifikasi.
    onPasswordReset: async ({ user }) => {
      await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, user.id));
    },
    sendResetPassword: async ({ user, url, token }) => {
      resendClient.emails
        .send({
          from: "Habitutor <noreply@habitutor.id>",
          to: user.email,
          subject: "Pesan Otomatis: Permintaan Pengaturan Ulang Kata Sandi",
          html: generateResetPasswordEmail(user.name, url, token),
        })
        .catch(() => {
          logger.error("Failed to send reset email");
        });
    },
  },

  socialProviders: {
    google: {
      clientId: (process.env.GOOGLE_CLIENT_ID as string)?.trim(),
      clientSecret: (process.env.GOOGLE_CLIENT_SECRET as string)?.trim(),
      accessType: "offline",
      prompt: "select_account consent",
    },
  },

  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },

  plugins: [
    expo(),
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      async sendVerificationOTP({ email, otp, type: otpType }) {
        if (otpType !== "email-verification") return;
        resendClient.emails
          .send({
            from: "Habitutor <noreply@habitutor.id>",
            to: email,
            subject: "Kode Verifikasi Akun Habitutor",
            html: generateVerifyOtpEmail(otp),
          })
          .catch(() => {
            logger.error("Failed to send verification OTP email");
          });
      },
    }),
  ],

  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,

  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await referral.createForUser(user.id);
        },
      },
    },
  },

  advanced: {
    defaultCookieAttributes: {
      sameSite: cookieSameSite,
      secure: cookieSecure,
      httpOnly: true,
    },
    ...(cookieDomain && {
      crossSubDomainCookies: {
        enabled: true,
        domain: cookieDomain,
      },
    }),
  },
});

export type AuthInstance = typeof auth;
