import Link from "next/link";
import type { Product } from "@/lib/api";
import { formatINR } from "@/lib/format";
import ProductImage from "./ProductImage";

export default function ProductCard({ product }: { product: Product }) {
  const hasDiscount = product.discount_price !== null && product.discount_price !== undefined;
  const price = hasDiscount ? product.discount_price : product.price;
  const discountPct = hasDiscount
    ? Math.round(((Number(product.price) - Number(product.discount_price)) / Number(product.price)) * 100)
    : 0;
  const soldOut = product.stock_quantity <= 0;
  const lowStock = !soldOut && product.stock_quantity <= 5;

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-thread bg-white">
        <ProductImage
          src={product.images?.[0]}
          alt={product.name}
          categorySlug={product.category_slug}
        />
        {hasDiscount && discountPct > 0 && (
          <span className="absolute left-2 top-2 rounded-sm bg-rani px-2 py-1 text-xs font-semibold text-cotton">
            {discountPct}% off
          </span>
        )}
        {soldOut && (
          <span className="absolute right-2 top-2 rounded-sm bg-ink px-2 py-1 text-xs font-semibold text-cotton">
            Sold out
          </span>
        )}
      </div>
      <div className="pt-3">
        <p className="text-xs text-muted">{product.category_name}</p>
        <h3 className="mt-0.5 line-clamp-2 text-[0.95rem] font-medium leading-snug group-hover:text-arakku group-hover:underline">
          {product.name}
        </h3>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold">{formatINR(price)}</span>
          {hasDiscount && (
            <span className="text-sm text-muted line-through">{formatINR(product.price)}</span>
          )}
        </p>
        {lowStock && (
          <p className="mt-1 text-xs font-medium text-rani">Only {product.stock_quantity} left</p>
        )}
      </div>
    </Link>
  );
}
