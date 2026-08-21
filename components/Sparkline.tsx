export default function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;

  const width = 600;
  const height = 120;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - ((p - min) / range) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-32 rounded-2xl border border-border bg-surface"
      role="img"
      aria-label="outbid.lol's #1 price over time"
      preserveAspectRatio="none"
    >
      <polyline fill="none" stroke="currentColor" className="text-accent" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" points={coords.join(" ")} />
    </svg>
  );
}
