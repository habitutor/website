import { createFileRoute } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import Header from "@/components/navigation/header";
import { createMeta } from "@/lib/seo-utils";
import { CallToAction } from "./-home/call-to-action";
import { FAQ } from "./-home/faq";
import { Features } from "./-home/features";
import { FundedBy } from "./-home/funded-by";
import { Hero } from "./-home/hero";
import { Pricing } from "./-home/pricing";
import { Statistics } from "./-home/statistics";
import Testimonial from "./-home/testimonial";
import { HargaAwalProvider, muatHargaAwal } from "@/lib/harga-awal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: createMeta({
      description:
        "Ubah persiapan ujian SNBT/UTBK menjadi lebih mudah dan terstruktur dengan Habitutor. Materi lengkap, latihan soal interaktif, dan analisis progres belajar.",
      image: "/og-image.png",
    }),
  }),
  loader: muatHargaAwal,
  component: HomeComponent,
});

function HomeComponent() {
  const { hargaAwal } = Route.useLoaderData();

  return (
    <HargaAwalProvider value={hargaAwal}>
      <MotionConfig reducedMotion="user">
        <div className="overflow-x-clip">
          <Header />
          <Hero />
          <FundedBy />
          <Testimonial />
          <Statistics />
          <Features />
          <Pricing />
          <FAQ />
          <CallToAction />
          {/* <Footer /> */}
        </div>
      </MotionConfig>
    </HargaAwalProvider>
  );
}
