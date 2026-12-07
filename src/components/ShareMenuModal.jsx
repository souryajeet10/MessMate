import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { renderMenuShareImage } from "../utils/shareMenuImage";

export default function ShareMenuModal({ isOpen, onClose, date, dayName, dayMenu, isToday = false }) {
  const [blob, setBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const dateStamp = date
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    : "menu";
  const fileName = `messmate-menu-${dateStamp}.png`;

  useEffect(() => {
    if (!isOpen || !dayMenu) return;

    let cancelled = false;
    let generatedUrl = "";

    setBlob(null);
    setPreviewUrl("");
    setError("");
    setCopied(false);

    renderMenuShareImage({ date, dayName, dayMenu, isToday })
      .then((nextBlob) => {
        if (cancelled) return;
        generatedUrl = URL.createObjectURL(nextBlob);
        setBlob(nextBlob);
        setPreviewUrl(generatedUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not generate the menu image. Please try again.");
        }
      });

    return () => {
      cancelled = true;
      if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    };
  }, [isOpen, date, dayName, dayMenu, isToday]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const canShareFiles = (() => {
    if (!blob || typeof navigator === "undefined" || !navigator.share || !navigator.canShare) {
      return false;
    }
    try {
      const testFile = new File([blob], fileName, { type: "image/png" });
      return navigator.canShare({ files: [testFile] });
    } catch {
      return false;
    }
  })();

  const canCopyImage =
    typeof navigator !== "undefined" &&
    typeof ClipboardItem !== "undefined" &&
    Boolean(navigator.clipboard?.write);

  const handleNativeShare = async () => {
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    const formattedDate = date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    try {
      await navigator.share({
        files: [file],
        title: `MessMate Menu — ${formattedDate}`,
        text: `Mess menu for ${formattedDate} (messmate@UH)`,
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError("Sharing failed. You can download or copy the image instead.");
      }
    }
  };

  const handleCopyImage = async () => {
    if (!blob || !canCopyImage) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy image to clipboard. Try downloading it instead.");
    }
  };

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return createPortal(
    <div className="share-modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Share menu image">
      <div className="share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="share-modal-header">
          <div>
            <h2 className="share-modal-title">Share Menu</h2>
            <p className="share-modal-subtitle">Ready to post in your WhatsApp group</p>
          </div>
          <button type="button" className="share-modal-close" onClick={onClose} aria-label="Close share dialog">
            <X size={18} />
          </button>
        </div>

        <div className="share-modal-preview">
          {error ? (
            <p className="share-modal-status share-modal-error">{error}</p>
          ) : previewUrl ? (
            <img src={previewUrl} alt="Generated menu card preview" className="share-modal-img" />
          ) : (
            <p className="share-modal-status">Generating menu image…</p>
          )}
        </div>

        <div className="share-modal-actions">
          {canShareFiles && (
            <button
              type="button"
              className="share-action-btn share-action-primary"
              onClick={handleNativeShare}
              disabled={!blob}
            >
              <Share2 size={16} />
              <span>Share to WhatsApp</span>
            </button>
          )}
          {canCopyImage && (
            <button
              type="button"
              className={`share-action-btn ${!canShareFiles ? "share-action-primary" : ""}`}
              onClick={handleCopyImage}
              disabled={!blob}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? "Copied!" : "Copy Image"}</span>
            </button>
          )}
          <button
            type="button"
            className={`share-action-btn ${!canShareFiles && !canCopyImage ? "share-action-primary" : ""}`}
            onClick={handleDownload}
            disabled={!previewUrl}
          >
            <Download size={16} />
            <span>Download PNG</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
