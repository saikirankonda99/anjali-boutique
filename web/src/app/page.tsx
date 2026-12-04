"use client";

import { useQuery } from "@tanstack/react-query";
import { getProducts, getCategories } from "@/lib/api";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import TempleBorder from "@/components/TempleBorder";
import { categoryColors } from "@/lib/format";

// Work done in person at the shop. Edit this list to match what you offer.
const TAILORING = [
  { name: "New stitching", detail: "Made to your measurements" },
  { name: "Alterations", detail: "Fitting and length changes" },
  { name: "Maggam work", detail: "Hand embroidery" },
  { name: "Saree pico", detail: "Edge finishing for sarees" },
];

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

  return (
    <div>
      {/* Hero: a maroon field finished with a green temple border, like a silk saree */}
      <section className="bg-arakku text-cotton">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:pb-20 sm:pt-20">
          <h1 className="max-w-3xl font-display text-[2.6rem] leading-[1.05] sm:text-6xl md:text-7xl">
            Sarees, lehengas and kurtas from a tailor&apos;s shop
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-cotton/90">
            Anjali Boutique has been stitching, altering and finishing clothes for 27 years.
            The collection is now online, with cash on delivery.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/products" className="btn bg-turmeric text-ink hover:bg-cotton">
              Shop the collection
            </Link>
            <Link
              href="/products?category=sarees"
              className="btn border-[1.5px] border-cotton/70 text-cotton hover:bg-cotton hover:text-arakku"
            >
              See sarees
            </Link>
          </div>
        </div>
        <div className="h-px bg-zari" />
        <div className="pt-2">
          <TempleBorder color="var(--color-leaf)" size={16} />
        </div>
        <div className="bg-leaf pb-2 pt-3">
          <div className="h-0.5 bg-zari" />
          <div className="mt-1 h-px bg-zari" />
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14">
          <h2 className="font-display text-3xl">Shop by category</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => {
              const colors = categoryColors(cat.slug);
              return (
                <Link
                  key={cat.id}
                  href={`/products?category=${cat.slug}`}
                  className="group flex min-h-32 flex-col justify-between overflow-hidden rounded-md"
                  style={{ backgroundColor: colors.body, color: colors.text }}
                >
                  <span className="px-4 pt-4 font-display text-xl leading-tight group-hover:underline">
                    {cat.name}
                  </span>
                  <span>
                    <TempleBorder color={colors.border} size={10} />
                    <span className="block h-3" style={{ backgroundColor: colors.border }} />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Newest products */}
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl">New in the shop</h2>
          <Link href="/products" className="shrink-0 font-medium underline hover:text-arakku">
            View all
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-md bg-thread/60" />
            ))}
          </div>
        ) : isError ? (
          <p className="mt-6 rounded-md border border-thread bg-white p-5 text-muted">
            The collection could not be loaded. Check your connection and refresh the page.
          </p>
        ) : products.length === 0 ? (
          <p className="mt-6 rounded-md border border-thread bg-white p-5 text-muted">
            New pieces are being added. Please check back soon.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Tailoring at the shop */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="grid gap-8 border-t-2 border-ink pt-8 md:grid-cols-3">
          <div>
            <h2 className="font-display text-3xl">Tailoring at the shop</h2>
            <p className="mt-3 leading-relaxed text-muted">
              The shop has done this work by hand for 27 years. For now, tailoring orders are
              taken in person.
            </p>
          </div>
          <ul className="grid gap-x-8 sm:grid-cols-2 md:col-span-2">
            {TAILORING.map((service) => (
              <li key={service.name} className="border-b border-thread py-4">
                <p className="text-lg font-semibold">{service.name}</p>
                <p className="text-muted">{service.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How ordering works */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <dl className="grid gap-6 rounded-md bg-thread/40 p-6 sm:grid-cols-3 sm:p-8">
          <div>
            <dt className="font-semibold">Cash on delivery</dt>
            <dd className="mt-1 text-muted">Pay when your order reaches you.</dd>
          </div>
          <div>
            <dt className="font-semibold">Free delivery</dt>
            <dd className="mt-1 text-muted">No delivery charge is added at checkout.</dd>
          </div>
          <div>
            <dt className="font-semibold">A tailor&apos;s eye</dt>
            <dd className="mt-1 text-muted">Chosen by a shop that has fitted clothes for 27 years.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
