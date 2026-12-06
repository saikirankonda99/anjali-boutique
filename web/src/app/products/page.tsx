"use client";

import { useQuery } from "@tanstack/react-query";
import { getProducts, getCategories } from "@/lib/api";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ProductCard from "@/components/ProductCard";
import PageBanner from "@/components/PageBanner";

function ProductsContent() {
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get("category");

  const { data: productsData, isLoading, isError } = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const allProducts = productsData?.products ?? [];
  const categories = categoriesData?.categories ?? [];

  const filtered = selectedCategory
    ? allProducts.filter((p) => p.category_slug === selectedCategory)
    : allProducts;

  const activeCategory = categories.find((c) => c.slug === selectedCategory);
  const title = activeCategory?.name ?? "The collection";

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border-[1.5px] px-5 py-2 text-sm font-semibold transition-colors ${
      active
        ? "border-arakku bg-arakku text-cotton shadow-md"
        : "border-thread bg-white hover:border-arakku hover:text-arakku"
    }`;

  return (
    <>
    <PageBanner title={title}>
      {!isLoading && !isError && (
        <p>
          {filtered.length} {filtered.length === 1 ? "piece" : "pieces"} to choose from
        </p>
      )}
    </PageBanner>
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-2">

      {/* Category filter: scrolls sideways on phones */}
      <nav aria-label="Categories" className="-mx-4 mt-6 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-2">
          <li className="flex">
            <Link href="/products" aria-current={!selectedCategory ? "page" : undefined} className={chip(!selectedCategory)}>
              All
            </Link>
          </li>
          {categories.map((cat) => (
            <li key={cat.id} className="flex">
              <Link
                href={`/products?category=${cat.slug}`}
                aria-current={selectedCategory === cat.slug ? "page" : undefined}
                className={chip(selectedCategory === cat.slug)}
              >
                {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-md bg-thread/60" />
            ))}
          </div>
        ) : isError ? (
          <p className="rounded-md border border-thread bg-white p-5 text-muted">
            The collection could not be loaded. Check your connection and refresh the page.
          </p>
        ) : filtered.length === 0 ? (
          <div className="rounded-md border border-thread bg-white p-8 text-center">
            <p className="text-lg font-semibold">Nothing in this category yet</p>
            <Link href="/products" className="mt-2 inline-block font-medium underline hover:text-arakku">
              See the whole collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
    </>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-muted">Loading the collection</div>}>
      <ProductsContent />
    </Suspense>
  );
}
