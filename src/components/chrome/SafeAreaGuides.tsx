const CORNERS = [
  'top-0 left-0 border-t border-l',
  'top-0 right-0 border-t border-r',
  'bottom-0 left-0 border-b border-l',
  'bottom-0 right-0 border-b border-r',
];

/** Gold corner marks behind the page, showing only where a section leaves ground bare. */
export function SafeAreaGuides() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-3 top-24 bottom-3 z-0 opacity-35"
    >
      {CORNERS.map((corner) => (
        <span key={corner} className={`absolute h-7 w-7 border-safelight ${corner}`} />
      ))}
    </div>
  );
}
