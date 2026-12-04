import { periksaPengaturan } from "@habitutor/shared/peluang";
import { ORPCError } from "@orpc/server";
import { type } from "arktype";
import { admin } from "../../../index";
import { peluangSettingRepo } from "../../../lib/peluang-setting";

const ambil = admin
  .route({ path: "/admin/peluang-setting", method: "GET", tags: ["Admin - Universitas"] })
  .handler(() => peluangSettingRepo.ambil());

const simpan = admin
  .route({ path: "/admin/peluang-setting", method: "PUT", tags: ["Admin - Universitas"] })
  .input(
    type({
      aktif: "boolean",
      selisihAman: "number",
      selisihWaspada: "number",
      persenSangatKetat: "number",
      tambahanSangatKetat: "number",
      minTryout: "number",
    }),
  )
  .handler(async ({ input }) => {
    const salah = periksaPengaturan(input);
    if (salah) throw new ORPCError("BAD_REQUEST", { message: salah });
    return peluangSettingRepo.simpan({ pengaturan: input });
  });

export const adminPeluangRouter = { ambil, simpan };
