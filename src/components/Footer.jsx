import { useState } from "react";
import Brand from "./Brand";

export default function Footer() {
  const [isSharing, setIsSharing] = useState(false);

  const handleShare = async () => {
    if (isSharing) return;
    setIsSharing(true);

    const message = "Check today's mess menu on messmate@UH 🍽️";
    const url = window.location.origin;

    try {
      let file;
      try {
        const response = await fetch("/share-card.jpg");
        if (response.ok) {
          file = new File([await response.blob()], "messmate.jpg", { type: "image/jpeg" });
        }
      } catch {
        // Continue with text sharing if the image cannot be loaded.
      }

      if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "messmate@UH",
          text: `${message}\n${url}`,
        });
      } else if (navigator.share) {
        await navigator.share({ title: "messmate@UH", text: message, url });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      if (error?.name !== "AbortError") console.error("Unable to share MessMate", error);
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <footer className="app-footer">
      <div className="app-footer-brand" aria-hidden="true">
        <Brand />
      </div>
      <p className="app-footer-text">
        Made by{" "}
        <a
          href="https://souryajeet10.github.io/portfolio/"
          target="_blank"
          rel="noopener noreferrer"
          id="footer-souryajeet-link"
        >
          <strong>Souryajeet</strong>
        </a>{" "}
        who simply wanted an alert for <span>Paneer ;)</span>
      </p>
      <div className="app-footer-actions">
        <button type="button" className="app-footer-pill" onClick={handleShare} disabled={isSharing}>
          Share with friends
        </button>
        <a
          className="app-footer-pill"
          href="https://docs.google.com/forms/d/e/1FAIpQLSd95Gy6e8oyQIP4-cshS2SqY6Uz45TZVhoW2ZIPLA9yj0Psag/viewform?usp=publish-editor"
          target="_blank"
          rel="noopener"
        >
          Feedback
        </a>
      </div>
      <span className="app-footer-version">V 1.3.0</span>
    </footer>
  );
}
