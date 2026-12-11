type ShareDeps = {
  canShare: (data: ShareData) => boolean;
  share: (data: ShareData) => Promise<void>;
  download: (blob: Blob, fileName: string) => void;
};

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const browserDeps = (): ShareDeps => ({
  canShare: (data) => typeof navigator.canShare === "function" && navigator.canShare(data),
  share: (data) => navigator.share(data),
  download: downloadBlob,
});

/**
 * Di HP membuka menu bagikan bawaan (IG Story, WA, dll.); kalau perangkat tidak bisa membagikan berkas,
 * gambarnya diunduh. Menutup menu bagikan bukan kesalahan.
 */
export async function shareImage(
  blob: Blob,
  fileName: string,
  text: string,
  deps: ShareDeps = browserDeps(),
): Promise<"shared" | "cancelled" | "downloaded"> {
  const data: ShareData = { files: [new File([blob], fileName, { type: blob.type })], text };
  if (deps.canShare(data)) {
    try {
      await deps.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  deps.download(blob, fileName);
  return "downloaded";
}
