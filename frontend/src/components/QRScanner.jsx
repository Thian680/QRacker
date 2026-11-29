import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

function describeError(error) {
  const text = String(error?.message || error);
  if (/permission|denied|NotAllowed/i.test(text)) {
    return "Camera permission was blocked. Allow camera access in your browser, or paste the code below.";
  }
  if (/NotFound|no camera|Requested device not found/i.test(text)) {
    return "No camera was found on this device. Paste the code below instead.";
  }
  return "The camera could not start. On a phone, the page must be opened over HTTPS. You can paste the code below instead.";
}

export default function QRScanner({ onScan }) {
  const elementId = `qr-reader-${useId().replace(/:/g, "")}`;
  const [error, setError] = useState("");
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      // Browsers hide the camera on plain-HTTP pages (except localhost).
      Promise.resolve().then(() =>
        setError("This page cannot use the camera because it is not secure (HTTPS). Paste the code below instead."),
      );
      return undefined;
    }

    let cancelled = false;
    let started = false;
    const scanner = new Html5Qrcode(elementId);

    const stop = () =>
      scanner
        .stop()
        .then(() => scanner.clear())
        .catch(() => {});

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (text) => {
          if (!cancelled) onScanRef.current(text);
        },
        () => {}, // called for every frame without a code: ignore
      )
      .then(() => {
        started = true;
        if (cancelled) stop(); // unmounted while the camera was still starting
      })
      .catch((err) => {
        if (!cancelled) setError(describeError(err));
      });

    return () => {
      cancelled = true;
      if (started) stop();
    };
  }, [elementId]);

  if (error) {
    return <p className="alert-error" role="alert">{error}</p>;
  }

  return <div id={elementId} className="mx-auto w-full max-w-sm overflow-hidden rounded-md border border-line bg-ink/5" />;
}
