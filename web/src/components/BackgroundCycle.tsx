import { useEffect, useState } from "react";

type Props = {
  images?: string[];
  intervalMs?: number;
};

export default function BackgroundCycle({
  images = [],
  intervalMs = 24000,
}: Props) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => {
      setActive((i) => (i + 1) % images.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [images.length, intervalMs]);

  return (
    <>
      {/* Deep void — drifting radial glows (bottom) */}
      <div
        className="fixed inset-0 animate-bg-drift pointer-events-none"
        style={{
          zIndex: 0,
          background: `
            radial-gradient(ellipse 60% 50% at 18% 8%, rgba(34, 255, 136, 0.08), transparent 60%),
            radial-gradient(ellipse 70% 60% at 82% 112%, rgba(34, 255, 136, 0.05), transparent 65%),
            radial-gradient(ellipse 120% 80% at 50% 50%, rgba(20, 22, 28, 0.5), transparent 70%),
            linear-gradient(180deg, #06070a 0%, #030406 100%)
          `,
        }}
      />

      {/* Image layers (cross-fade when provided) */}
      {images.map((src, i) => (
        <div
          key={src}
          className="fixed inset-0 transition-opacity ease-in-out pointer-events-none"
          style={{
            zIndex: 1,
            backgroundImage: `url(${src})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: i === active ? 0.55 : 0,
            transitionDuration: "2400ms",
          }}
        />
      ))}

      {/* Vignette */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 2,
          background:
            "radial-gradient(ellipse at center, transparent 52%, rgba(0, 0, 0, 0.68) 100%)",
        }}
      />

      {/* Film grain (on top of everything, non-interactive) */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.04] mix-blend-overlay"
        style={{
          zIndex: 50,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "220px 220px",
        }}
      />
    </>
  );
}
