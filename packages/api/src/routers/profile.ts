import { db } from "@habitutor/db";
import { user } from "@habitutor/db/schema/auth";
import { referralCode } from "@habitutor/db/schema/referral";
import { type } from "arktype";
import { eq } from "drizzle-orm";
import { authed } from "..";
import { PAKET_2_BULAN, PERINTIS_2027, isPremiumPackageSlug, type PremiumPackageSlug } from "../lib/constants";
import { transactionRepo } from "./transaction/repo";

const LEGACY_AVATAR_PATH_PATTERN = /\/avatar\/profile\/tupai-(\d+)\.webp$/;

function toCanonicalAvatarId(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^\d+$/.test(value)) return value;
  const match = value.match(LEGACY_AVATAR_PATH_PATTERN);
  return match ? match[1]! : null;
}

const getProfile = authed
  .route({
    path: "/profile",
    method: "GET",
    tags: ["Profile"],
  })
  .output(
    type({
      id: "string",
      name: "string",
      email: "string",
      "phoneNumber?": "string | null",
      "image?": "string | null",
      "referralCode?": "string | null",
      referralUsage: "number",
      canChangeReferralCode: "boolean",
      "dreamCampus?": "string | null",
      "dreamMajor?": "string | null",
      "age?": "number | null",
      "educationLevel?": "string | null",
      "difficultSubjects?": "string[] | null",
      "dailyGoalMinutes?": "number | null",
      hasSeenWelcomeVideo: "boolean",
      hasJoinedPremiumWhatsapp: "boolean",
      premiumPlan:
        "'paketmandiri2027' | 'paketutbk2027' | 'paketutbk2027nolive' | 'paket3bulan' | 'paket1bulan' | 'perintis2027' | 'paket2bulan' | null",
    }),
  )
  .handler(async ({ context }) => {
    const { id, email } = context.session.user;
    const [row] = await db
      .select({
        name: user.name,
        image: user.image,
        phoneNumber: user.phoneNumber,
        referralCode: referralCode.code,
        referralUsage: referralCode.referralCount,
        previousReferralCode: referralCode.previousCode,
        dreamCampus: user.dreamCampus,
        dreamMajor: user.dreamMajor,
        age: user.age,
        educationLevel: user.educationLevel,
        difficultSubjects: user.difficultSubjects,
        dailyGoalMinutes: user.dailyGoalMinutes,
        hasSeenWelcomeVideo: user.hasSeenWelcomeVideo,
        hasJoinedPremiumWhatsapp: user.hasJoinedPremiumWhatsapp,
      })
      .from(user)
      .leftJoin(referralCode, eq(user.id, referralCode.userId))
      .where(eq(user.id, id))
      .limit(1);

    const canonicalImage = toCanonicalAvatarId(row?.image);
    if (row?.image && canonicalImage && canonicalImage !== row.image) {
      await db.update(user).set({ image: canonicalImage }).where(eq(user.id, id));
    }

    let premiumPlan: PremiumPackageSlug | typeof PERINTIS_2027.SLUG | typeof PAKET_2_BULAN.SLUG | null = null;
    if (context.session.user.isPremium) {
      const latest = await transactionRepo.getLatestSuccessfulSubscriptionByUserId({ userId: id });
      const slug = latest?.prodSlug;
      if (slug && (isPremiumPackageSlug(slug) || slug === PERINTIS_2027.SLUG || slug === PAKET_2_BULAN.SLUG)) {
        premiumPlan = slug;
      }
    }

    return {
      id,
      name: row?.name ?? context.session.user.name,
      email,
      phoneNumber: row?.phoneNumber ?? null,
      image: canonicalImage,
      referralCode: row?.referralCode ?? null,
      referralUsage: row?.referralUsage ?? 0,
      canChangeReferralCode: !row?.previousReferralCode,
      dreamCampus: row?.dreamCampus ?? null,
      dreamMajor: row?.dreamMajor ?? null,
      age: row?.age ?? null,
      educationLevel: row?.educationLevel ?? null,
      difficultSubjects: row?.difficultSubjects ?? null,
      dailyGoalMinutes: row?.dailyGoalMinutes ?? null,
      hasSeenWelcomeVideo: row?.hasSeenWelcomeVideo ?? false,
      hasJoinedPremiumWhatsapp: row?.hasJoinedPremiumWhatsapp ?? false,
      premiumPlan,
    };
  });

const updateProfile = authed
  .route({
    path: "/profile",
    method: "PUT",
    tags: ["Profile"],
  })
  .input(
    type({
      "name?": "string",
      "phoneNumber?": "string | null",
      "dreamCampus?": "string",
      "dreamMajor?": "string",
      "age?": "number",
      "educationLevel?": "string",
      "difficultSubjects?": "string[]",
      "dailyGoalMinutes?": "number",
    }),
  )
  .output(
    type({
      success: "boolean",
    }),
  )
  .handler(async ({ input, context }) => {
    const updates: Partial<typeof user.$inferInsert> = {};
    if (input.name !== undefined) updates.name = input.name;
    if (input.phoneNumber !== undefined) {
      const normalizedPhone = typeof input.phoneNumber === "string" ? input.phoneNumber.trim() : input.phoneNumber;
      updates.phoneNumber = normalizedPhone === "" ? null : normalizedPhone;
    }
    if (input.dreamCampus !== undefined) updates.dreamCampus = input.dreamCampus;
    if (input.dreamMajor !== undefined) updates.dreamMajor = input.dreamMajor;
    if (input.age !== undefined) updates.age = input.age;
    if (input.educationLevel !== undefined) updates.educationLevel = input.educationLevel;
    if (input.difficultSubjects !== undefined) updates.difficultSubjects = input.difficultSubjects;
    if (input.dailyGoalMinutes !== undefined) updates.dailyGoalMinutes = input.dailyGoalMinutes;
    if (Object.keys(updates).length > 0) {
      await db.update(user).set(updates).where(eq(user.id, context.session.user.id));
    }

    return { success: true };
  });

const updateAvatar = authed
  .route({
    path: "/profile/avatar",
    method: "PUT",
    tags: ["Profile"],
  })
  .input(
    type({
      image: "string",
    }),
  )
  .output(
    type({
      image: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    const avatarId = input.image.trim();
    await db.update(user).set({ image: avatarId }).where(eq(user.id, context.session.user.id));
    return { image: avatarId };
  });

const markWelcomeVideoSeen = authed
  .route({
    path: "/profile/welcome-video-seen",
    method: "POST",
    tags: ["Profile"],
  })
  .output(
    type({
      success: "boolean",
    }),
  )
  .handler(async ({ context }) => {
    await db.update(user).set({ hasSeenWelcomeVideo: true }).where(eq(user.id, context.session.user.id));
    return { success: true };
  });

const markPremiumWhatsappJoined = authed
  .route({
    path: "/profile/premium-whatsapp-joined",
    method: "POST",
    tags: ["Profile"],
  })
  .output(
    type({
      success: "boolean",
    }),
  )
  .handler(async ({ context }) => {
    await db.update(user).set({ hasJoinedPremiumWhatsapp: true }).where(eq(user.id, context.session.user.id));
    return { success: true };
  });

export const profileRouter = {
  me: getProfile,
  update: updateProfile,
  avatar: { update: updateAvatar },
  markWelcomeVideoSeen,
  markPremiumWhatsappJoined,
};
