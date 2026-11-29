import { Link } from "react-router-dom";
import CRTWarp from "../components/CRTWarp";
import PixelCracker from "../components/PixelCracker";
import { useAuth } from "../context/AuthContext";

const STEPS = [
  {
    title: "Register",
    text: "Sign up with your student ID, email, a photo of your ID, and a selfie.",
  },
  {
    title: "Get approved",
    text: "An Admin validates your credentials and approves your account.",
  },
  {
    title: "Scan to check in",
    text: "Point your phone at the session's QR code in which the admin will provide, or type the code under it.",
  },
];

function WaveStrip() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, black 0%, black 12%, transparent 22%, transparent 78%, black 88%, black 100%)",
          maskImage:
            "linear-gradient(to right, black 0%, black 12%, transparent 22%, transparent 78%, black 88%, black 100%)",
        }}
      >
        <CRTWarp
          lightMode
          color="darkgreen"
          backgroundColor="#E1D9D1"
          mask="none"
          curvature={0}
          levels={6}
          columns={120}
          scanlineStrength={0.2}
          bloom={0}
          rgbShift={0}
          noise={0.02}
          flicker={0}
          interference={0}
          vignette={0}
          brightness={1.1}
          mouseStrength={false}
          changeOnClick={false}
          dpr={1}
        />
      </div>

      {/* Soft white veil in the center so text sits on clean paper */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,transparent_0%,transparent_18%,white_30%,white_70%,transparent_82%,transparent_100%)]" />
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="relative min-h-svh overflow-hidden bg-white">
      {/* ── Background: thin wave bands on the edges only ── */}

      {/* Mobile: top + bottom bands */}
      <WaveStrip className="absolute inset-x-0 top-0 h-[6svh] md:hidden" />
      <WaveStrip className="absolute inset-x-0 bottom-0 h-[6svh] md:hidden" />

      {/* Desktop: left + right bands */}
      <WaveStrip className="absolute inset-y-0 left-0 hidden w-[clamp(2.5rem,6vw,6rem)] md:block" />
      <WaveStrip className="absolute inset-y-0 right-0 hidden w-[clamp(2.5rem,6vw,6rem)] md:block" />

      {/* ── Center content column, sits above the waves ── */}
      <div
        className="relative z-10 mx-auto flex min-h-svh max-w-6xl flex-col bg-white px-6 sm:px-10
                      md:shadow-[inset_1px_0_0_rgba(0,0,0,0.04),inset_-1px_0_0_rgba(0,0,0,0.04)]"
      >
        <div className="grid flex-1 items-start gap-12 py-12 sm:py-16 lg:grid-cols-12 lg:gap-16 lg:py-24">
          {/* Left column — brand (h1), tagline (h2) + CTA */}
          <div className="lg:col-span-7">
            {/* Brand as the H1 */}
            <h1 className="flex items-center gap-3">
              <PixelCracker className="h-12 w-12 sm:h-14 sm:w-14" />
              <span className="font-pixel text-3xl font-bold tracking-wider text-brand sm:text-4xl">
                QRacker
              </span>
            </h1>

            {/* Tagline as the H2 */}
            <div className="bg-[#b6e4b6] p-3 my-2">
              <h2 className="mt-8 text-3xl font-bold leading-[1.05] tracking-tight text-ink sm:text-4xl lg:text-5xl">
                Take attendance
                <br />
                with a single <span className="text-brand">scan.</span>
              </h2>
            </div>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              QRacker is a QR code–based attendance tracker built to simplify
              student tracking for the Computer Science Department. It lets the
              department create sessions digitally, and verified students check
              in by scanning the session's QR code with their phones. The
              department admin immediately sees who is present, late, or absent.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              {user ? (
                <Link
                  to={`/${user.role}`}
                  className="btn btn-primary px-6 py-3 text-base"
                >
                  Open your dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="btn btn-primary px-6 py-3 text-base"
                  >
                    Sign up
                  </Link>
                  <Link
                    to="/login"
                    className="group relative inline-flex items-center gap-1.5 rounded-lg px-4 py-3 text-base font-medium text-brand-dark hover:text-brand transition-colors"
                  >
                    <span className="pointer-events-none absolute inset-0 rounded-lg border border-dashed border-brand/0 transition-colors duration-300 group-hover:border-brand/40" />
                    Sign in
                    <span className="transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </Link>
                </>
              )}
            </div>

            <div className="mt-12 flex items-center gap-6 border-t border-line/60 pt-6 text-xs text-muted">
              <span>Built by Students</span>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span>For Students</span>
            </div>
          </div>

          {/* Right column — steps */}
          <div className="lg:col-span-5 lg:border-l lg:border-line/60 lg:pl-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              How it works
            </p>
            <ol className="mt-6 space-y-0">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className={`flex gap-4 py-5 ${index !== 0 ? "border-t border-line/60" : ""}`}
                >
                  <span
                    className="mt-0.5 font-pixel text-lg leading-none text-brand"
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Footerrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr */}
        <div className="flex flex-col items-center justify-center gap-6 border-t border-line/60 py-8 text-sm text-muted md:flex-row md:items-center md:justify-between md:py-6">
          <span className="order-3 text-center md:order-1 md:text-left">
            &copy; Popple Studio 2026
          </span>

          <div className="order-1 flex w-full flex-col items-center justify-center gap-4 md:order-2 md:w-auto md:flex-row">
            <div className="flex items-center justify-center gap-3">
              <img
                src="/wmsu.png"
                alt="WMSU"
                className="h-9 w-auto object-contain grayscale opacity-60 transition-all duration-300 hover:grayscale-0 hover:opacity-100 sm:h-10"
              />
              <img
                src="/esu.png"
                alt="ESU"
                className="h-9 w-auto object-contain grayscale opacity-60 transition-all duration-300 hover:grayscale-0 hover:opacity-100 sm:h-10"
              />
              <img
                src="/compsci.png"
                alt="Computer Science"
                className="h-9 w-auto object-contain grayscale opacity-60 transition-all duration-300 hover:grayscale-0 hover:opacity-100 sm:h-10 md:hidden"
              />
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="text-center text-sm font-medium text-ink/80 md:text-left">
                Western Mindanao State University
              </span>
              <img
                src="/compsci.png"
                alt="Computer Science"
                className="hidden h-9 w-auto object-contain grayscale opacity-60 transition-all duration-300 hover:grayscale-0 hover:opacity-100 sm:h-10 md:block"
              />
            </div>
          </div>

          {/* Right: Tagline */}
          <span className="order-2 text-center font-pixel text-sm tracking-wider text-brand/70 md:order-3 md:text-right">
            scan · verify · done
          </span>
        </div>
      </div>
    </div>
  );
}
