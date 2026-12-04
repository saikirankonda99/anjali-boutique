import TempleBorder from "./TempleBorder";
import { categoryColors } from "@/lib/format";

// Shows the product photo when one exists. Until photos are added, shows a
// plain placeholder that says so, instead of pretending to be a picture.
export default function ProductImage({
  src,
  alt,
  categorySlug,
  compact = false,
}: {
  src?: string | null;
  alt: string;
  categorySlug?: string | null;
  compact?: boolean;
}) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
    );
  }

  const colors = categoryColors(categorySlug);

  return (
    <div
      className="flex h-full w-full flex-col justify-end"
      style={{ backgroundColor: colors.tint }}
      role="img"
      aria-label={`${alt} (photo coming soon)`}
    >
      {!compact && (
        <p className="flex flex-1 items-center justify-center px-3 text-center text-xs text-muted">
          Photo coming soon
        </p>
      )}
      <TempleBorder color={colors.body} size={compact ? 6 : 10} />
      <div style={{ backgroundColor: colors.body, height: compact ? 6 : 14 }} />
    </div>
  );
}
