import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import { Suspense } from "react";
import { toast } from "sonner";
import { AdminContainer, AdminHeader } from "@/components/admin/dashboard-layout";
import { missingMeanings } from "@/components/classes/study/study-logic";
import { TiptapSimpleEditor } from "./-components/lazy-tiptap-simple-editor";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/admin/classes/$shortName/$contentId/notes")({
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

  const saveMutation = useMutation(
    orpc.admin.subtest.content.note.update.mutationOptions({
      onSuccess: (data) => {
        toast.success(data.message);
        queryClient.invalidateQueries({
          queryKey: orpc.subtest.content.find.queryKey({
            input: { contentId: Number(contentId) },
          }),
        });
      },
      onError: (error) => {
        toast.error(error.message || "Gagal menyimpan catatan");
      },
    }),
  );

  const deleteMutation = useMutation(
    orpc.admin.subtest.content.note.remove.mutationOptions({
      onSuccess: (data) => {
        toast.success(data.message);
        queryClient.invalidateQueries({
          queryKey: orpc.subtest.content.find.queryKey({
            input: { contentId: Number(contentId) },
          }),
        });
      },
      onError: (error) => {
        toast.error(error.message || "Gagal menghapus catatan");
      },
    }),
  );

  const form = useForm({
    defaultValues: {
      content: {} as object,
    },
    onSubmit: async ({ value }) => {
      // Daftar kosakata dipakai sebagai kartu latihan siswa, jadi tiap kata wajib punya arti.
      const missing = missingMeanings(value.content);
      if (missing.length) {
        toast.error(`${missing.length} kata belum ada artinya`, {
          description: `${missing.slice(0, 8).join(", ")}${missing.length > 8 ? ", ..." : ""}. Tulis dengan format "● kata : arti".`,
        });
        return;
      }
      saveMutation.mutate({
        id: Number(contentId),
        content: value.content,
      });
    },
    validators: {
      onSubmit: type({
        content: "object",
      }),
    },
  });

  // Update form when content loads
  if (content.data?.note) {
    if (form.state.values.content !== content.data.note.content) {
      form.setFieldValue("content", (content.data.note.content as object) || {});
    }
  }

  if (content.isPending) {
    return <p className="animate-pulse text-sm">Memuat catatan...</p>;
  }

  if (content.isError) {
    return <p className="text-sm text-destructive">Error: {content.error.message}</p>;
  }

  if (!content.data) return notFound();

  const hasNote = !!content.data.note;

  return (
    <AdminContainer>
      <AdminHeader title="Edit Catatan" description="Kelola catatan dan materi belajar" />
      <div className="mt-6 space-y-6">
        <div className="flex flex-col items-start justify-between space-y-1 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold">Edit Catatan Materi</h2>
          <div className="flex gap-2">
            <form.Subscribe>
              {(state) => (
                <Button
                  type="submit"
                  variant="default"
                  disabled={!state.canSubmit || saveMutation.isPending}
                  size="sm"
                  onClick={() => form.handleSubmit()}
                >
                  {saveMutation.isPending ? "Menyimpan..." : "Simpan"}
                </Button>
              )}
            </form.Subscribe>
            {hasNote && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="destructive" disabled={deleteMutation.isPending} size="sm">
                    Hapus
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Hapus Catatan?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Apakah Anda yakin ingin menghapus catatan ini? Tindakan ini tidak dapat dibatalkan.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Batal</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        deleteMutation.mutate({ id: Number(contentId) });
                      }}
                    >
                      Hapus
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field name="content">
            {(field) => (
              <div className="space-y-2">
                <Suspense fallback={<div className="h-40 w-full animate-pulse rounded bg-muted" />}>
                  <TiptapSimpleEditor content={field.state.value} onChange={(content) => field.handleChange(content)} />
                </Suspense>
                {field.state.meta.errors.map((error) => (
                  <p key={error?.message} className="text-sm text-destructive">
                    {error?.message}
                  </p>
                ))}
              </div>
            )}
          </form.Field>
        </form>
      </div>
    </AdminContainer>
  );
}
