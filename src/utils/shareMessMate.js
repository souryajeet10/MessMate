export async function shareMessMate() {
  const message = "Check today's mess menu on messmate@UH 🍽️";
  const url = window.location.origin;

  try {
    let file;
    try {
      const response = await fetch("/share-card.jpg?v=cf3ba80");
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
  }
}
