"use client";

const LOGO_URL = "/logo.webp";

export default function SalesWalyLoader({
  subtitle = "Preparing your workspace...",
}: {
  subtitle?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center p-6">
      {/* Top Orange Accent Bar */}
      <div className="fixed top-0 inset-x-0 h-1 bg-gradient-to-r from-[#f47d1f] via-[#ff9a44] to-[#f47d1f]" />

      {/* Center Animated Ring + SalesWaly Logo */}
      <div className="relative flex items-center justify-center">
        {/* Soft Ambient Orange Glow */}
        <div className="absolute w-32 h-32 rounded-full bg-[#f47d1f]/15 blur-xl animate-pulse" />

        {/* Outer Spinning Gradient Ring */}
        <div className="w-28 h-28 rounded-full border-[3.5px] border-slate-100 border-t-[#f47d1f] border-r-[#f47d1f]/60 animate-spin" />

        {/* Inner White Circle with SalesWaly Logo */}
        <div className="absolute w-20 h-20 rounded-full bg-white shadow-md border border-slate-100 flex items-center justify-center p-3">
          <img
            src={LOGO_URL}
            alt="SalesWaly"
            className="w-full h-full object-contain animate-pulse"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>
      </div>

      {/* Brand Title & Status Text */}
      <div className="mt-6 text-center space-y-1.5">
        <p className="text-base font-extrabold tracking-tight text-slate-900">
          SALES<span className="text-[#f47d1f]">WALY</span>
        </p>
        <p className="text-xs font-medium text-slate-500">{subtitle}</p>
      </div>

      {/* Smooth Animated Progress Bar */}
      <div className="mt-5 w-44 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full w-1/2 bg-gradient-to-r from-[#f47d1f] to-[#ff9a44] rounded-full animate-[pulse_1.2s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}