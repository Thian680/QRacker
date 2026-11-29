import { QRCodeSVG } from "qrcode.react";
import { formatCode } from "../lib/format";

// The session's QR code, with the same code written underneath for students who have no camera.
export default function QRDisplay({ code, size = 280 }) {
  return (
    <div className="space-y-4 text-center">
      <div className="inline-block border border-line bg-white p-2">
        <QRCodeSVG
          value={code}
          size={size}
          level="M"
          marginSize={2}
          bgColor="#FFFFFF"
          fgColor="#14231B"
          role="img"
          aria-label="Attendance QR code"
          style={{ display: "block", maxWidth: "100%", height: "auto" }}
        />
      </div>
      <div>
        <p className="text-sm text-muted">No camera? Students can type this code on the Scan page.</p>
        <p className="mt-1 select-all font-mono text-3xl font-bold tracking-widest" aria-label="Session code">
          {formatCode(code)}
        </p>
      </div>
    </div>
  );
}
