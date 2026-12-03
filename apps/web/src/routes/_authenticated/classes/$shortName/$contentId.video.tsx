import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { useEffect, useRef } from "react";
import { TiptapRenderer } from "@/components/tiptap/renderer";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import YouTubePlayer, { youtubeWatchUrl } from "@/components/media/youtube-player";
import { orpc } from "@/utils/orpc";
import { extractYouTubeId } from "@habitutor/shared/youtube";
import { classPageMeta } from "@/lib/class-page-meta";

export const Route = createFileRoute("/_authenticated/classes/$shortName/$contentId/video")({
  head: ({ params }) => ({ meta: classPageMeta(params.shortName, "Video") }),
  component: RouteComponent,
});

function RouteComponent() {
  const { contentId } = Route.useParams();
  const queryClient = useQueryClient();
  const hasUpdatedProgress = useRef(false);

  const content = useQuery(
    orpc.subtest.content.find.queryOptions({
      input: { contentId: Number(contentId) },
    }),
  );

  const updateProgressMutation = useMutation(
    orpc.subtest.content.progress.mutationOptions({
      onSuccess: () => {
        console.log("Progress updated successfully for video:", contentId);
        queryClient.invalidateQueries({
          queryKey: orpc.subtest.content.stats.key(),
        });
        // Also invalidate the content list to refresh completed status
        queryClient.invalidateQueries({
          queryKey: orpc.subtest.content.list.key(),
        });
        queryClient.invalidateQueries({ queryKey: orpc.streak.get.key() });
      },
      onError: (error) => {
        console.error("Failed to update progress:", error);
        // Reset flag so it can retry
        hasUpdatedProgress.current = false;
      },
    }),
  );

  // Update progress when video is viewed
  useEffect(() => {
    if (content.data?.video && !hasUpdatedProgress.current) {
      hasUpdatedProgress.current = true;
      updateProgressMutation.mutate({
        id: Number(contentId),
        videoCompleted: true,
      });
    }
  }, [content.data?.video, contentId, updateProgressMutation]);

  if (content.isPending) {
    return <p className="animate-pulse text-sm">Memuat video...</p>;
  }

  if (content.isError) {
    return <p className="text-sm text-red-500">Error: {content.error.message}</p>;
  }

  if (!content.data) return notFound();

  const video = content.data.video;
  if (!video) {
    return (
      <div className="space-y-5">
        <p className="text-base font-semibold text-sr-blue-600">Video Materi</p>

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

  const videoId = extractYouTubeId(video.videoUrl);

  return (
    <div className="space-y-5">
      <p className="text-base font-semibold text-sr-blue-600">Video Materi</p>

      <div className="aspect-video w-full">
        <YouTubePlayer videoId={videoId} />
      </div>
      {/* Cadangan kalau pemutar di dalam halaman tidak jalan (mis. dibuka dari browser bawaan WhatsApp/Instagram). */}
      <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-sr-muted">
        Video tidak mau diputar?
        <a
          href={youtubeWatchUrl(videoId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-sr-blue-50 px-3 py-1.5 font-bold text-sr-blue-700 hover:bg-sr-blue-100"
        >
          Buka di YouTube <ArrowSquareOutIcon weight="bold" className="size-3.5" />
        </a>
      </p>

      <h2 className="text-xl leading-snug font-extrabold text-pretty text-sr-ink sm:text-2xl">{content.data.title}</h2>
      <hr />

      <h3 className="text-base font-bold text-sr-ink sm:text-lg">Tentang Video</h3>
      <TiptapRenderer content={video.content} />
    </div>
  );
}
