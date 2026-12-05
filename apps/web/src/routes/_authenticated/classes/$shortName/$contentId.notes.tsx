import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { useEffect } from "react";
import { StudyNote } from "@/components/classes/study/study-note";
import { orpc } from "@/utils/orpc";
import { classPageMeta } from "@/lib/class-page-meta";

export const Route = createFileRoute("/_authenticated/classes/$shortName/$contentId/notes")({
  head: ({ params }) => ({ meta: classPageMeta(params.shortName, "Catatan") }),
  component: RouteComponent,
});

function RouteComponent() {
  const { contentId } = Route.useParams();
  const queryClient = useQueryClient();

  const content = useQuery(
    orpc.subtest.content.find.queryOptions({
      input: { contentId: Number(contentId) },
    }),
  );

  const updateProgressMutation = useMutation(
    orpc.subtest.content.progress.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: orpc.subtest.content.stats.key(),
        });
        queryClient.invalidateQueries({ queryKey: orpc.streak.get.key() });
      },
    }),
  );

  // Update progress when notes are viewed
  useEffect(() => {
    if (content.data?.note) {
      updateProgressMutation.mutate({
        id: Number(contentId),
        noteCompleted: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content.data?.note, contentId, updateProgressMutation.mutate]);

  if (content.isPending) {
    return <p className="animate-pulse text-sm">Memuat catatan...</p>;
  }

  if (content.isError) {
    return <p className="text-sm text-red-500">Error: {content.error.message}</p>;
  }

  if (!content.data) return notFound();

  const note = content.data.note;
  if (!note) {
    return (
      <div className="space-y-5">
        <p className="text-base font-semibold text-sr-blue-600">Catatan Materi</p>

        <div className="flex flex-col items-center justify-center gap-2 text-center text-pretty">
          <Image src="/avatar/confused-avatar.webp" alt="Empty State" width={150} height={150} />
          <p>
            Ups, kontennya belum tersedia,
            <br />
            Tunggu kontennya diracik dulu ya!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-base font-semibold text-sr-blue-600">Catatan Materi</p>

      <h2 className="text-xl leading-snug font-extrabold text-pretty text-sr-ink sm:text-2xl">{content.data.title}</h2>

      <hr />

      <StudyNote contentId={contentId} title={content.data.title} content={note.content} />
    </div>
  );
}
