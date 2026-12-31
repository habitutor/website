import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { db } from "@habitutor/db";
import { affiliateCommission } from "@habitutor/db/schema/affiliate";
import { referralCode, referralUsage } from "@habitutor/db/schema/referral";
import { transaction } from "@habitutor/db/schema/transaction";
import { user } from "@habitutor/db/schema/user";
import { like } from "drizzle-orm";
import { affiliateRepo } from "./repo";

setDefaultTimeout(30_000);

const AWALAN = "integration-afiliasi-";
const AFFILIATOR = `${AWALAN}pemilik`;
const teman = Array.from({ length: 120 }, (_, n) => ({ n, id: `${AWALAN}teman-${n}`, tx: `${AWALAN}tx-${n}` }));
// 105 komisi aktif, 5 dibatalkan, 10 belum membeli. Yang belum membeli dibuat paling baru.
const pembeli = teman.slice(0, 110);

async function bersihkan() {
  await db.delete(user).where(like(user.id, `${AWALAN}%`));
  await db.delete(transaction).where(like(transaction.id, `${AWALAN}%`));
}

describe("ringkasan afiliasi - integration", () => {
  beforeAll(async () => {
    await bersihkan();
    await db
      .insert(user)
      .values([AFFILIATOR, ...teman.map((t) => t.id)].map((id) => ({ id, name: id, email: `${id}@test.local` })));
    const [kode] = await db.insert(referralCode).values({ code: "UJIAFILIASI", userId: AFFILIATOR }).returning();
    await db
      .insert(transaction)
      .values(pembeli.map((t) => ({ id: t.tx, userId: t.id, grossAmount: "100000", status: "success" as const })));
    await db.insert(referralUsage).values(
      teman.map((t) => ({
        userId: t.id,
        referralCodeId: kode!.id,
        transactionId: t.n < pembeli.length ? t.tx : null,
        createdAt: new Date(Date.UTC(2026, 11, 1, 0, t.n)),
      })),
    );
    await db.insert(affiliateCommission).values(
      pembeli.map((t) => ({
        affiliateUserId: AFFILIATOR,
        buyerUserId: t.id,
        transactionId: t.tx,
        baseAmount: 100_000,
        ratePercent: 10,
        amount: 10_000,
        status: t.n < 105 ? "active" : "void",
        availableAt: new Date(0),
      })),
    );
  });
  afterAll(bersihkan);

  test("jumlah teman dihitung semua walau daftarnya dibatasi 100 terbaru", async () => {
    const ringkasan = await affiliateRepo.getOverview({ userId: AFFILIATOR });

    expect(ringkasan.referrals).toHaveLength(100);
    expect(ringkasan.signupCount).toBe(120);
    expect(ringkasan.buyerCount).toBe(105);
  });

  test("affiliator tanpa teman mendapat angka nol", async () => {
    const ringkasan = await affiliateRepo.getOverview({ userId: teman[0]!.id });

    expect(ringkasan).toMatchObject({ signupCount: 0, buyerCount: 0, referrals: [] });
  });
});
