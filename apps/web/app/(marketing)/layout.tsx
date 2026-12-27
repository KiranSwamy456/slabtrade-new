import { ReactLenis } from "lenis/react";

import "lenis/dist/lenis.css";

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="marketing-canvas min-h-screen text-[#101820]">
      <ReactLenis root options={{ lerp: 0.1, smoothWheel: true }}>
        {children}
      </ReactLenis>
    </div>
  );
}
