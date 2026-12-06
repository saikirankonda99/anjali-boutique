import TempleBorder from "./TempleBorder";
import { Mandala } from "./Motifs";

// The dark silk band at the top of inner pages, carrying the page title.
export default function PageBanner({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="silk-night relative overflow-hidden text-cotton">
      <Mandala className="slow-spin pointer-events-none absolute -right-24 -top-28 h-80 w-80 opacity-25 sm:h-[26rem] sm:w-[26rem]" color="#e2c15a" />
      <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-12 sm:pb-12 sm:pt-16">
        <h1 className="font-display text-4xl leading-tight sm:text-6xl">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-lg leading-relaxed text-cotton/85">{children}</div>}
      </div>
      <div className="h-px bg-zari/80" />
      <TempleBorder color="#fbf4e6" size={12} className="-mb-px" />
    </section>
  );
}
