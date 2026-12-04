"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProducts, addToCart } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Minus, Plus } from "lucide-react";
import ProductImage from "@/components/ProductImage";
import { formatINR } from "@/lib/format";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [notice, setNotice] = useState("");

  const { data: productsData, isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: getProducts,
  });

  const product = productsData?.products.find((p) => p.id === id);

  const addMutation = useMutation({
    mutationFn: () => addToCart(id, quantity, selectedSize || undefined, selectedColor || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      setAdded(true);
      setTimeout(() => setAdded(false), 2500);
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
      setNotice(typeof detail === "string" ? detail : "Could not add this to your cart. Please try again.");
    },
  });

  if (isLoading) return <div className="py-20 text-center text-muted">Loading</div>;

  if (!product) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">This piece is no longer listed</h1>
        <Link href="/products" className="btn btn-primary mt-6">Back to the collection</Link>
      </div>
    );
  }

  const hasDiscount = product.discount_price !== null && product.discount_price !== undefined;
  const price = hasDiscount ? product.discount_price : product.price;
  const saving = hasDiscount ? Number(product.price) - Number(product.discount_price) : 0;
  const sizes = product.sizes ?? [];
  const colors = product.colors ?? [];
  const soldOut = product.stock_quantity <= 0;

  const handleAddToCart = () => {
    setNotice("");
    if (!user) { router.push("/login"); return; }
    if (sizes.length > 0 && !selectedSize) { setNotice("Choose a size first."); return; }
    if (colors.length > 0 && !selectedColor) { setNotice("Choose a colour first."); return; }
    addMutation.mutate();
  };

  const option = (active: boolean) =>
    `min-h-11 min-w-11 rounded-md border-[1.5px] px-4 py-2 text-sm font-medium ${
      active ? "border-arakku bg-arakku text-cotton" : "border-thread bg-white hover:border-ink"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-arakku hover:underline">
        <ArrowLeft size={16} /> Back to the collection
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
        <div className="relative aspect-[4/5] overflow-hidden rounded-md border border-thread bg-white">
          <ProductImage src={product.images?.[0]} alt={product.name} categorySlug={product.category_slug} />
        </div>

        <div>
          <p className="text-sm text-muted">{product.category_name}</p>
          <h1 className="mt-1 font-display text-3xl leading-tight sm:text-4xl">{product.name}</h1>

          <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-3xl font-semibold">{formatINR(price)}</span>
            {hasDiscount && saving > 0 && (
              <>
                <span className="text-lg text-muted line-through">{formatINR(product.price)}</span>
                <span className="text-sm font-semibold text-rani">You save {formatINR(saving)}</span>
              </>
            )}
          </p>

          {product.description && (
            <p className="mt-5 max-w-prose leading-relaxed text-muted">{product.description}</p>
          )}

          {sizes.length > 0 && (
            <fieldset className="mt-7">
              <legend className="field-label">Size{selectedSize ? `: ${selectedSize}` : ""}</legend>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => (
                  <button key={size} type="button" aria-pressed={selectedSize === size}
                    onClick={() => { setSelectedSize(size); setNotice(""); }} className={option(selectedSize === size)}>
                    {size}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {colors.length > 0 && (
            <fieldset className="mt-6">
              <legend className="field-label">Colour{selectedColor ? `: ${selectedColor}` : ""}</legend>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button key={color} type="button" aria-pressed={selectedColor === color}
                    onClick={() => { setSelectedColor(color); setNotice(""); }} className={option(selectedColor === color)}>
                    {color}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {!soldOut && (
            <div className="mt-6">
              <p className="field-label">Quantity</p>
              <div className="inline-flex items-center rounded-md border-[1.5px] border-thread bg-white">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="flex h-11 w-11 items-center justify-center hover:bg-thread/50"><Minus size={16} /></button>
                <span className="w-10 text-center font-semibold" aria-live="polite">{quantity}</span>
                <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                  className="flex h-11 w-11 items-center justify-center hover:bg-thread/50"><Plus size={16} /></button>
              </div>
              {product.stock_quantity <= 5 && (
                <p className="mt-2 text-sm font-medium text-rani">Only {product.stock_quantity} left</p>
              )}
            </div>
          )}

          {notice && (
            <p role="alert" className="mt-5 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
              {notice}
            </p>
          )}

          <button onClick={handleAddToCart} disabled={addMutation.isPending || soldOut}
            className={`btn mt-6 w-full py-3.5 text-lg ${added ? "bg-leaf text-cotton" : "btn-primary"}`}>
            {added ? <><Check size={20} /> Added to cart</> : addMutation.isPending ? "Adding" : soldOut ? "Sold out" : "Add to cart"}
          </button>

          {added && (
            <Link href="/cart" className="mt-3 block text-center font-medium underline hover:text-arakku">
              View cart
            </Link>
          )}
          {!user && !soldOut && (
            <p className="mt-3 text-center text-sm text-muted">
              <Link href="/login" className="font-medium text-ink underline">Log in</Link> to add this to your cart.
            </p>
          )}

          <p className="mt-6 border-t border-thread pt-4 text-sm text-muted">
            Cash on delivery. Product code {product.sku}
          </p>
        </div>
      </div>
    </div>
  );
}
