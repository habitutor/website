import { ArrowRight, Check, Eye, Scroll } from "@phosphor-icons/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { orpc } from "@/utils/orpc";
import { createMeta } from "@/lib/seo-utils";

export const Route = createFileRoute("/_authenticated/latihan-soal/")({
  head: () => ({ meta: createMeta({ title: "Latihan Soal", description: "Paket latihan soal UTBK.", noIndex: true }) }),
  component: RouteComponent,
});

function RouteComponent() {
  const packs = useQuery(orpc.practicePack.list.queryOptions());

  return (
    <>
      <div className="flex justify-between gap-4">
        <h1 className="mb-6 text-2xl font-bold">Latihan Soal</h1>

        <Button asChild>
          <Link to="/latihan-soal/riwayat">
            <Scroll />
            Lihat Riwayat
          </Link>
        </Button>
      </div>

      <div className="space-y-4">
        {packs.isPending && <p className="animate-pulse">Memasak Nasi Custom...</p>}

        {packs.isError && <p className="text-red-500">Error: {packs.error.message}</p>}

        {packs.data && packs.data.length === 0 && <p className="text-muted-foreground">No packs yet</p>}

        <div className="grid grid-cols-3 gap-2">
          {packs.data?.map((pack) => (
            <PacketCard key={pack.id} title={pack.title} packId={pack.id} packStatus={pack.status} />
          ))}
        </div>
      </div>
    </>
  );
}

const PacketCard = (props: {
  title: string;
  packId: number;
  packStatus: "not_started" | "ongoing" | "finished" | null;
}) => {
  const navigate = useNavigate();
  const startMutation = useMutation(
    orpc.practicePack.start.mutationOptions({
      onSuccess: (data, pack) => {
        toast.success(data.message);
        navigate({
          to: "/latihan-soal/$id",
          params: { id: pack.id },
        });
      },
      onError: (data) => {
        toast.error("Error", {
          description: () => <p>{data.message}</p>,
        });
      },
    }),
  );

  return (
    <Card className="p-4">
      <div className="flex flex-col justify-between gap-4">
        <h3 className="text-lg font-medium">{props.title}</h3>
        {props.packStatus === "ongoing" ? (
          <Button asChild type="button" variant={"secondary"} className="flex-1 hover:cursor-pointer">
            <Link
              to="/latihan-soal/$id"
              params={{
                id: props.packId,
              }}
            >
              <ArrowRight />
              Lanjutkan
            </Link>
          </Button>
        ) : props.packStatus === "finished" ? (
          <Button type="button" variant={"secondary"} className="flex-1 hover:cursor-pointer" disabled={true}>
            <Check />
            Sudah Dikerjakan
          </Button>
        ) : (
          <Button
            type="button"
            variant={"secondary"}
            className="flex-1 hover:cursor-pointer"
            onClick={() =>
              startMutation.mutate({
                id: props.packId,
              })
            }
            disabled={startMutation.isPending}
          >
            <Eye />
            {startMutation.isPending ? "Memasak..." : "Kerjakan"}
          </Button>
        )}
      </div>
    </Card>
  );
};
