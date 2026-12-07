import { useCallback, useEffect, useRef, useState } from "react";
import { toBlob } from "html-to-image";

const SHARE_SITE_URL = "https://messmate-uh.vercel.app";

async function waitForNodeAssets(node) {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        });
      }
      if (typeof img.decode === "function") {
        await img.decode().catch(() => {});
      }
    })
  );
}

export function useShareImage({ cardRef, date, mode, mealTitle }) {
  const [generating, setGenerating] = useState(false);
  const [pngBlob, setPngBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const previewUrlRef = useRef("");

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const dateStamp = date
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    : "menu";
  const slug = mode === "meal" && mealTitle ? mealTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "full-day";
  const fileName = `messmate-${slug}-${dateStamp}.png`;

  const clearPreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setPreviewUrl("");
    setPngBlob(null);
    setError("");
  }, []);

  const generateImage = useCallback(async () => {
    const node = cardRef.current;
    if (!node) return null;

    setGenerating(true);
    setError("");
    try {
      await waitForNodeAssets(node);
      const captureWidth = node.offsetWidth || 1080;
      const captureHeight = node.offsetHeight || 1350;
      const blob = await toBlob(node, {
        pixelRatio: 2,
        width: captureWidth,
        height: captureHeight,
        cacheBust: false,
      });

      if (!blob) {
        throw new Error("Empty image generated");
      }

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(blob);
      previewUrlRef.current = nextUrl;
      setPngBlob(blob);
      setPreviewUrl(nextUrl);
      return blob;
    } catch {
      const msg = "Could not create menu image. Please try again.";
      setError(msg);
      showToast(msg, "error");
      return null;
    } finally {
      setGenerating(false);
    }
  }, [cardRef, showToast]);

  const canCopyImage =
    typeof navigator !== "undefined" &&
    typeof ClipboardItem !== "undefined" &&
    Boolean(navigator.clipboard?.write);

  const canShareFiles = useCallback(
    (blob = pngBlob) => {
      if (!blob || typeof navigator === "undefined" || !navigator.share || !navigator.canShare) {
        return false;
      }
      try {
        const testFile = new File([blob], fileName, { type: "image/png" });
        return navigator.canShare({ files: [testFile] });
      } catch {
        return false;
      }
    },
    [fileName, pngBlob]
  );

  const downloadImage = useCallback(
    (blobOverride) => {
      const targetBlob = blobOverride || pngBlob;
      if (!targetBlob) return;
      const url = targetBlob === pngBlob && previewUrl ? previewUrl : URL.createObjectURL(targetBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      if (url !== previewUrl) {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      showToast("Menu image downloaded!", "success");
    },
    [fileName, pngBlob, previewUrl, showToast]
  );

  const shareImage = useCallback(async () => {
    const activeBlob = pngBlob || (await generateImage());
    if (!activeBlob) return;

    const shortDate = date
      ? date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
      : "Today";
    const shareText =
      mode === "meal" && mealTitle
        ? `${mealTitle} menu (${shortDate}) 🍽️ ${SHARE_SITE_URL}`
        : `Today's mess menu 🍽️ ${SHARE_SITE_URL}`;

    if (canShareFiles(activeBlob)) {
      const pngFile = new File([activeBlob], fileName, { type: "image/png" });
      try {
        await navigator.share({
          files: [pngFile],
          title: `MESSMATE @ UH — ${shortDate}`,
          text: shareText,
        });
        showToast("Menu image shared!", "success");
        return;
      } catch (err) {
        if (err?.name === "AbortError") {
          return;
        }
        // Fallback to download if Web Share rejects at runtime
        downloadImage(activeBlob);
        return;
      }
    }

    // Fallback for unsupported desktop browsers: download the PNG
    downloadImage(activeBlob);
  }, [canShareFiles, date, downloadImage, fileName, generateImage, mealTitle, mode, pngBlob, showToast]);

  const copyImage = useCallback(async () => {
    const activeBlob = pngBlob || (await generateImage());
    if (!activeBlob) return;

    if (!canCopyImage) {
      showToast("Clipboard image copy isn't supported here — downloaded instead.", "error");
      downloadImage(activeBlob);
      return;
    }

    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": activeBlob })]);
      showToast("Image copied! Paste it in WhatsApp.", "success");
    } catch {
      showToast("Couldn't copy image. Try Download PNG instead.", "error");
    }
  }, [canCopyImage, downloadImage, generateImage, pngBlob, showToast]);

  return {
    generating,
    pngBlob,
    previewUrl,
    error,
    toast,
    dismissToast,
    generateImage,
    clearPreview,
    shareImage,
    copyImage,
    downloadImage,
    canNativeShare: canShareFiles(),
    canCopyImage,
  };
}
