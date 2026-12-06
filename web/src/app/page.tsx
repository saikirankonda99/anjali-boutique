"use client";

import { useQuery } from "@tanstack/react-query";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import { SHOP, SHOP_MAP_LINK, SHOP_WHATSAPP_LINK } from "@/lib/shop";
import { getProducts, getCategories } from "@/lib/api";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import TempleBorder from "@/components/TempleBorder";
import SilkCanvas from "@/components/SilkCanvas";
import DressFormCanvas from "@/components/DressFormCanvas";
import {
  Bangles,
  Jhumka,
  MaggamFrame,
  MeasuringTape,
  PinCushion,
  Scissors,
  SewingMachine,
  SpinningButton,
  Spool,
  StitchLine,
} from "@/components/BoutiqueObjects";
import Reveal from "@/components/Reveal";
import Tilt from "@/components/Tilt";
import { Mandala, Paisley, Spark, Toranam } from "@/components/Motifs";
import { categoryColors, motifColor } from "@/lib/format";
import { TAILORING_SERVICES } from "@/lib/tailoring";


export default function HomePage() {
  const { data: productsData, isLoading, isError } = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const products = productsData?.products ?? [];
  const categories = categoriesData?.categories ?? [];

  // Words for the moving gold band under the hero.
  const bandWords = [
    ...TAILORING_SERVICES.map((service) => service.name),
    "Sarees",
    "Lehengas",
    "Kurtas",
    "Cash on delivery",
  ];

  return (
    <div>
      {/* Hero: a dark room with a length of silk moving in it */}
      <section className="silk-night relative -mt-[4.25rem] overflow-hidden text-cotton">
        <div className="absolute inset-0">
          <SilkCanvas />
        </div>
        {/* Darkens the side the words sit on, so they stay easy to read */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2b0a12]/90 via-[#2b0a12]/60 to-[#2b0a12]/10 md:bg-gradient-to-r md:from-[#2b0a12]/92 md:via-[#2b0a12]/50 md:to-transparent" />
        <Mandala className="slow-spin pointer-events-none absolute -left-40 -top-40 h-[30rem] w-[30rem] opacity-[0.13]" color="#e2c15a" />
        {/* Mango leaves over the doorway */}
        <Toranam className="pointer-events-none absolute inset-x-0 top-[4.25rem] opacity-95" />

        {/* Earrings hanging from the string of leaves, and objects adrift in the room */}
        <Jhumka className="left-[7%] top-[6.9rem] hidden sm:block" seconds={3.9} />
        <Jhumka className="right-[6%] top-[6.9rem]" size={40} seconds={3.3} />
        <Bangles className="right-[4%] top-[42%] hidden lg:block" size={104} />
        <SpinningButton className="left-[46%] top-[22%] hidden md:block" />
        <Spool className="bottom-[16%] left-[40%] hidden md:block" size={66} />
        <Scissors className="left-[53%] top-[31%] hidden opacity-90 xl:block" size={78} />
        <MaggamFrame className="right-[2%] top-[62%] hidden xl:block" size={112} />
        <MeasuringTape className="left-[17%] top-[17%] hidden lg:block" size={84} />
        <PinCushion className="left-[38%] top-[14%] hidden lg:block" size={58} />

        <div className="relative mx-auto grid min-h-[92svh] max-w-6xl items-center gap-4 px-4 pb-24 pt-44 sm:pt-48 lg:grid-cols-2">
          <div>
            <p className="rise-1 flex items-center gap-3 text-base font-medium text-turmeric">
              <span className="h-px w-10 bg-turmeric" />
              Welcome
            </p>
            <h1 className="rise-2 mt-4 font-display text-[3.6rem] leading-[0.95] sm:text-8xl xl:text-[8.5rem]">
              <span className="text-zari">Anjali</span>
              <br />
              <span className="text-3d">Boutique</span>
            </h1>
            <p className="rise-3 mt-7 max-w-md text-xl leading-relaxed text-cotton/90">
              Sarees, lehengas and kurtas chosen by a tailor, and stitching done by hand.
            </p>
            <div className="rise-4 mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/products" className="btn btn-gold px-7 py-3.5 text-lg">
                Shop the collection
              </Link>
              <Link href="/book" className="btn btn-glass px-7 py-3.5 text-lg">
                Book tailoring
              </Link>
            </div>
          </div>

          {/* The centrepiece: a dress form in 3D that turns, and that you can spin */}
          <div className="rise-3 relative mx-auto h-[26rem] w-full max-w-md sm:h-[32rem] lg:h-[min(40rem,68svh)] lg:max-w-none">
            <div className="floor-glow absolute inset-x-[12%] bottom-[2%] h-[14%] rounded-[50%]" />
            <DressFormCanvas />
            <p className="absolute inset-x-0 -bottom-5 text-center text-sm text-cotton/70">Drag to turn</p>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0">
          <div className="h-px bg-zari/80" />
          <TempleBorder color="var(--color-leaf)" size={16} className="-mb-px" />
        </div>
      </section>

      {/* A band of gold words that never stops moving */}
      <div className="marquee leaf-night overflow-hidden border-b border-zari/50 py-4 text-turmeric" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 items-center">
              {bandWords.map((word) => (
                <li key={word} className="flex items-center font-display text-xl tracking-wide sm:text-2xl">
                  <span className="px-6">{word}</span>
                  <Spark className="h-3.5 w-3.5 text-zari" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      {/* Categories: folded silk you can turn in the light */}
      {categories.length > 0 && (
        <section className="relative mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
          <Spool className="-top-2 right-4 sm:right-10" size={58} color="#a8124a" />
          <SpinningButton className="right-28 top-24 hidden sm:block" size={40} color="#0f4a3c" />
          <MeasuringTape className="right-[34%] top-6 hidden md:block" size={84} />
          <Reveal>
            <h2 className="font-display text-4xl sm:text-5xl">Step inside</h2>
            <p className="mt-3 max-w-xl text-lg text-muted">Choose a rack to browse.</p>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat, index) => {
              const colors = categoryColors(cat.slug);
              return (
                <Reveal
                  key={cat.id}
                  delay={index * 90}
                  className={index === categories.length - 1 && categories.length % 2 === 1 ? "col-span-2 sm:col-span-1" : ""}
                >
                  <Tilt className="rounded-xl" delay={index * -1.3}>
                    <Link
                      href={`/products?category=${cat.slug}`}
                      className={`silk-fold sheen group relative flex flex-col justify-between overflow-hidden rounded-xl ${
                        index === categories.length - 1 && categories.length % 2 === 1 ? "aspect-[2/1] sm:aspect-[3/4]" : "aspect-[3/4]"
                      }`}
                      style={{ ["--silk" as string]: colors.body, ["--sheen-delay" as string]: `${index * 1.1}s`, color: colors.text }}
                    >
                      <Paisley className="float-soft absolute -right-4 top-10 h-36 w-28 opacity-50 transition-opacity duration-300 group-hover:opacity-80" color={motifColor(colors)} />
                      <span className="relative px-4 pt-5 font-display text-2xl leading-tight sm:text-[1.7rem]">
                        {cat.name}
                      </span>
                      <span className="relative">
                        <span className="mb-3 ml-4 inline-block border-b pb-0.5 text-sm font-semibold opacity-90" style={{ borderColor: colors.border }}>
                          Browse
                        </span>
                        <span className="block h-px opacity-80" style={{ backgroundColor: colors.border }} />
                        <TempleBorder color={colors.border} size={11} className="mt-1" />
                        <span className="block h-4" style={{ backgroundColor: colors.border }} />
                      </span>
                    </Link>
                  </Tilt>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      <StitchLine className="mx-auto mt-16 max-w-6xl sm:mt-24" />

      {/* Newest products */}
      <section className="relative mx-auto max-w-6xl px-4 pt-10 sm:pt-14">
        <Bangles className="-top-6 right-[38%] hidden md:block" size={74} />
        <Reveal className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl">New in the shop</h2>
            <p className="mt-3 text-lg text-muted">The latest pieces to arrive.</p>
          </div>
          <Link href="/products" className="shrink-0 border-b-2 border-zari pb-0.5 font-semibold hover:text-arakku">
            View all
          </Link>
        </Reveal>

        {isLoading ? (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-thread/70" />
            ))}
          </div>
        ) : isError ? (
          <p className="mt-8 rounded-md border border-thread bg-white p-5 text-muted">
            The collection could not be loaded. Check your connection and refresh the page.
          </p>
        ) : products.length === 0 ? (
          <p className="mt-8 rounded-md border border-thread bg-white p-5 text-muted">
            New pieces are being added. Please check back soon.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {products.slice(0, 4).map((product, index) => (
              <Reveal key={product.id} delay={index * 90}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Tailoring: the workroom, in deep green and gold */}
      <section className="leaf-night relative mt-20 overflow-hidden text-cotton sm:mt-28">
        <TempleBorder color="#fbf4e6" size={14} className="rotate-180" />
        <Mandala className="slow-spin pointer-events-none absolute -right-32 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 opacity-20" color="#e2c15a" />
        <Scissors className="right-[6%] top-10 opacity-90" size={92} />
        <SewingMachine className="bottom-6 left-[3%] hidden opacity-95 lg:block" size={170} />
        <MaggamFrame className="right-[4%] bottom-10 hidden sm:block" size={104} />
        <PinCushion className="left-[40%] bottom-8 hidden md:block" size={60} />
        <Jhumka className="left-[46%] top-3 hidden md:block" size={38} />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:py-24 md:grid-cols-5 lg:pb-64">
          <Reveal className="md:col-span-2">
            <h2 className="font-display text-4xl leading-tight sm:text-6xl">
              Made to your measure
            </h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-cotton/85">
              Send your measurements and details from your phone, then bring your fabric to the shop.
              Nothing to explain twice.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/book" className="btn btn-gold px-7 py-3.5 text-lg">Book tailoring</Link>
              <Link href="/book/status" className="btn btn-glass px-7 py-3.5 text-lg">Check a booking</Link>
            </div>
          </Reveal>
          <ul className="grid gap-4 self-center sm:grid-cols-2 md:col-span-3">
            {TAILORING_SERVICES.map((service, index) => (
              <li key={service.id} className={index === TAILORING_SERVICES.length - 1 && TAILORING_SERVICES.length % 2 === 1 ? "sm:col-span-2" : ""}>
                <Reveal delay={index * 80}>
                  <Link
                    href="/book"
                    className="lift block rounded-xl border border-zari/35 bg-cotton/[0.06] p-5 backdrop-blur-sm hover:border-zari hover:bg-cotton/[0.1]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Spark className="h-3 w-3 shrink-0 text-zari" />
                      <span className="font-display text-xl">{service.name}</span>
                    </span>
                    <span className="mt-1.5 block text-cotton/75">{service.detail}</span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
        <TempleBorder color="#fbf4e6" size={14} />
      </section>

      {/* How ordering works */}
      <section className="relative mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
        <SpinningButton className="right-6 top-14 sm:right-16" size={46} color="#c9a227" />
        <Spool className="right-28 top-10 hidden sm:block" size={50} color="#0f4a3c" />
        <Reveal>
          <h2 className="font-display text-4xl sm:text-5xl">Easy to buy</h2>
        </Reveal>
        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { title: "Cash on delivery", detail: "Pay when your order reaches you.", color: "var(--color-arakku)" },
            { title: "Free delivery", detail: "No delivery charge is added at checkout.", color: "var(--color-leaf)" },
            { title: "Chosen by tailors", detail: "Every piece is picked by people who stitch for a living.", color: "var(--color-rani)" },
          ].map((point, index) => (
            <Reveal key={point.title} delay={index * 90}>
              <div className="lift h-full overflow-hidden rounded-xl border border-thread bg-white">
                <div className="h-1.5" style={{ backgroundColor: point.color }} />
                <div className="p-6">
                  <dt className="font-display text-2xl">{point.title}</dt>
                  <dd className="mt-2 text-muted">{point.detail}</dd>
                </div>
              </div>
            </Reveal>
          ))}
        </dl>
      </section>

      {/* Where the shop is */}
      <section id="visit" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-16 sm:pt-24">
        <Reveal>
          <div className="overflow-hidden rounded-2xl border border-thread bg-white">
            <div className="h-1.5 bg-gradient-to-r from-arakku via-zari to-leaf" />
            <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[1.2fr_1fr] md:items-center">
              <div>
                <h2 className="font-display text-4xl sm:text-5xl">Visit the shop</h2>
                <p className="mt-3 max-w-md text-lg text-muted">
                  Come in to be measured, to try something on, or to collect your stitching.
                </p>
                <address className="mt-6 text-lg not-italic leading-relaxed">
                  <span className="block font-semibold">{SHOP.name}</span>
                  {SHOP.addressLines.map((line) => (
                    <span key={line} className="block">{line}</span>
                  ))}
                </address>
                <dl className="mt-5 text-lg leading-relaxed">
                  <dt className="font-semibold">Open</dt>
                  {SHOP.hours.map((row) => (
                    <dd key={row.days}>
                      {row.days}, {row.time}
                    </dd>
                  ))}
                </dl>
              </div>
              <div className="flex flex-col gap-3">
                <a href={`tel:${SHOP.phoneLink}`} className="btn btn-primary py-3.5 text-lg">
                  <Phone size={20} aria-hidden="true" /> Call {SHOP.phoneDisplay}
                </a>
                <a href={SHOP_WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="btn bg-leaf py-3.5 text-lg text-cotton hover:bg-leaf-deep">
                  <MessageCircle size={20} aria-hidden="true" /> Message on WhatsApp
                </a>
                <a href={SHOP_MAP_LINK} target="_blank" rel="noopener noreferrer" className="btn btn-outline py-3.5 text-lg">
                  <MapPin size={20} aria-hidden="true" /> Open in Google Maps
                </a>
                <a href={`mailto:${SHOP.email}`} className="break-all text-center text-muted underline-offset-2 hover:underline">
                  {SHOP.email}
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
