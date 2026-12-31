import type { ReactNode } from "react";

/** Dark teal banner with a soft glow, for the top of a vendor page. */
export function AuroraBanner({ children }: { children: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#052a2e] px-5 py-4 text-white shadow-[0_20px_50px_-36px_rgba(5,42,46,0.9)] sm:px-6">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-16 size-64 rounded-full bg-teal-400/25 blur-3xl" />
        <div className="absolute top-0 right-1/3 size-48 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="absolute -right-12 -bottom-28 size-72 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] [background-size:18px_18px]" />
      </div>
      {children}
    </section>
  );
}
