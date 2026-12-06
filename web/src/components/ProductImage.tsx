import TempleBorder from "./TempleBorder";
import { Paisley } from "./Motifs";
import { categoryColors, motifColor } from "@/lib/format";

// Shows the product photo when one exists. Until photos are added, shows a
// fold of silk in the category's colours, labelled so nobody takes it for a
// picture of the product.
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
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
      />
    );
  }

  const colors = categoryColors(categorySlug);

  return (
    <div
      className={`silk-fold relative flex h-full w-full flex-col justify-end overflow-hidden ${compact ? "" : "sheen"}`}
      style={{ ["--silk" as string]: colors.body, color: colors.text }}
      role="img"
      aria-label={`${alt} (photo coming soon)`}
    >
      {!compact && (
        <>
          <Paisley
            className="absolute left-1/2 top-[42%] h-[52%] w-auto -translate-x-1/2 -translate-y-1/2 opacity-55 transition-transform duration-700 ease-out group-hover:scale-110"
            color={motifColor(colors)}
          />
          <p className="relative mb-3 text-center text-xs font-medium tracking-wide opacity-85">
            Photo coming soon
          </p>
        </>
      )}
      <span className="relative block h-px opacity-80" style={{ backgroundColor: colors.border }} />
      <TempleBorder color={colors.border} size={compact ? 6 : 10} className="relative mt-0.5" />
      <div className="relative" style={{ backgroundColor: colors.border, height: compact ? 6 : 14 }} />
    </div>
  );
}
