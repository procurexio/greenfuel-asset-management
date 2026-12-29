// src/components/Brand.jsx

/** The mark from the company logo, cropped from the original file, with the product name. */
export default function Brand({ compact = false }) {
  return (
    <span className="flex items-center gap-3">
      <span role="img" aria-label="Greenfuel" className="h-8 w-[19px] shrink-0 bg-left bg-no-repeat"
        style={{ backgroundImage: "url(/greenfuel-logo.png)", backgroundSize: "auto 100%" }} />
      {!compact && (
        <span className="leading-tight">
          <span className="block font-semibold tracking-tight">Greenfuel</span>
          <span className="block text-xs text-muted">Asset Management</span>
        </span>
      )}
    </span>
  );
}
