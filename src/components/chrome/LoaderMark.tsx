const RADIUS = 72;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The mark inside a gold ring: turning while the wait is unknown, filling once it is. */
export function LoaderMark({ progress }: { progress?: number }) {
  const known = progress !== undefined;
  return (
    <span className="loader-seal">
      <svg
        viewBox="0 0 150 150"
        className={known ? 'loader-ring' : 'loader-ring loader-ring-wait'}
      >
        <circle cx="75" cy="75" r={RADIUS} className="loader-ring-track" />
        <circle
          cx="75"
          cy="75"
          r={RADIUS}
          className="loader-ring-fill"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - (progress ?? 0.22))}
        />
      </svg>
      <img
        src="/assets/brand/mark-160.webp"
        alt=""
        width={152}
        height={160}
        className="loader-mark"
      />
    </span>
  );
}
