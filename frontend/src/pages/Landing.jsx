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

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="relative min-h-svh overflow-hidden bg-white">
      {/* ── Background: ONE wave animation behind the whole page. ──
          The white panel below covers the middle, so the waves only show in thin bands:
          at the top and bottom on a phone, and at the left and right on a computer. */}
      <div className="absolute inset-0" aria-hidden="true">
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
          mouseReact={false}
          changeOnClick={false}
          dpr={1}
        />
      </div>

      {/* ── White content panel. The margins are what leave the wave bands visible.
          Mobile: 6svh top + bottom (unchanged).
          Desktop: widened to clamp(4rem, 10vw, 10rem) per side so the bands match the
          previous version's visual weight without touching the mobile media query. ── */}
      <div className="relative z-10 my-[6svh] flex min-h-[88svh] flex-col bg-white md:mx-[clamp(4rem,14vw,14rem)] md:my-0 md:min-h-svh">
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 sm:px-10">
          <div className="grid flex-1 items-start gap-10 py-10 sm:py-14 lg:grid-cols-12 lg:gap-16 lg:py-24">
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
              <div className="my-2 bg-[#b6e4b6] p-3">
                <h2 className="mt-4 text-3xl font-bold leading-[1.05] tracking-tight text-ink sm:mt-8 sm:text-4xl lg:text-5xl">
                  Take attendance
                  <br />
                  with a single <span className="text-brand">scan.</span>
                </h2>
              </div>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                QRacker is a QR code–based attendance tracker built to simplify
                student tracking for the Computer Science Department. It lets
                the department create sessions digitally, and verified students
                check in by scanning the session's QR code with their phones.
                The department admin immediately sees who is present, late, or
                absent.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4 sm:mt-10">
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
                      className="group relative inline-flex items-center gap-1.5 rounded-lg px-4 py-3 text-base font-medium text-brand-dark transition-colors hover:text-brand"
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

              <div className="mt-10 flex items-center gap-6 border-t border-line/60 pt-6 text-xs text-muted sm:mt-12">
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
                  className="h-9 w-auto object-contain opacity-60 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0 sm:h-10"
                />
                <img
                  src="/esu.png"
                  alt="ESU"
                  className="h-9 w-auto object-contain opacity-60 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0 sm:h-10"
                />
                <img
                  src="/compsci.png"
                  alt="Computer Science"
                  className="h-9 w-auto object-contain opacity-60 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0 sm:h-10 md:hidden"
                />
              </div>

              <div className="flex items-center justify-center gap-3">
                <span className="text-center text-sm font-medium text-ink/80 md:text-left">
                  Western Mindanao State University
                </span>
                <img
                  src="/compsci.png"
                  alt="Computer Science"
                  className="hidden h-9 w-auto object-contain opacity-60 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0 sm:h-10 md:block"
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
    </div>
  );
}
