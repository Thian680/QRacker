import { useEffect, useRef, useState } from "react";

// Live webcam preview with a "Capture" button. Calls onCapture(file) with a JPEG File.
export default function WebcamCapture({
  facing = "user",
  onCapture,
  onCancel,
}) {
  const videoRef = useRef(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let stream;

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: facing } }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = s;
        videoRef.current.srcObject = s;
      })
      .catch(() =>
        setError(
          "Could not open the camera. Allow camera access in your browser, or choose a photo instead.",
        ),
      );

    // Turn the camera off when the popup closes.
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facing]);

  function capture() {
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) =>
        blob &&
        onCapture(
          new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" }),
        ),
      "image/jpeg",
      0.9,
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p className="text-sm text-muted" role="alert">
          {error}
        </p>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onLoadedMetadata={() => setReady(true)}
          className="w-full rounded-md bg-black"
          style={facing === "user" ? { transform: "scaleX(-1)" } : undefined} // mirror the selfie preview only
        />
      )}
      <div className="flex gap-2">
        {!error && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!ready}
            onClick={capture}
          >
            Capture
          </button>
        )}
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
