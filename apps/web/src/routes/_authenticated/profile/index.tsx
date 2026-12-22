import { createFileRoute } from "@tanstack/react-router";
import Frame from "./-components";
import { createMeta } from "@/lib/seo-utils";

export const Route = createFileRoute("/_authenticated/profile/")({
  head: () => ({ meta: createMeta({ title: "Profil", description: "Data akun dan target kampusmu.", noIndex: true }) }),
  component: RouteComponent,
});

function RouteComponent() {
  return <Frame />;
}
