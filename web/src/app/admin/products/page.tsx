"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  adjustStock,
  apiErrorMessage,
  createProduct,
  deleteProduct,
  getAdminProducts,
  getCategories,
  updateProduct,
  type Category,
  type ShopProduct,
} from "@/lib/api";
import { formatINR } from "@/lib/format";
import { useAuthStore } from "@/lib/store";
import ShopDeskTabs from "@/components/ShopDeskTabs";
import { DeleteControl } from "@/components/ShopDeskTools";

// "S, M, L" in a text box becomes ["S", "M", "L"].
function splitList(text: string): string[] {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function ErrorNote({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
      {message}
    </p>
  );
}

// The form used both to add a product and to edit one.
function ProductForm({
  product,
  categories,
  onDone,
}: {
  product?: ShopProduct;
  categories: Category[];
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const isNew = !product;
  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(product?.category_id ? String(product.category_id) : "");
  const [price, setPrice] = useState(product ? String(Number(product.price)) : "");
  const [salePrice, setSalePrice] = useState(
    product?.discount_price != null ? String(Number(product.discount_price)) : ""
  );
  const [sizes, setSizes] = useState((product?.sizes ?? []).join(", "));
  const [colors, setColors] = useState((product?.colors ?? []).join(", "));
  const [description, setDescription] = useState(product?.description ?? "");
  const [sku, setSku] = useState("");
  const [stock, setStock] = useState("0");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      const details = {
        name,
        description: description.trim() || null,
        price: Number(price),
        discount_price: salePrice.trim() ? Number(salePrice) : null,
        category_id: categoryId ? Number(categoryId) : null,
        sizes: splitList(sizes),
        colors: splitList(colors),
      };
      return isNew
        ? createProduct({ ...details, sku: sku.trim() || undefined, stock_quantity: Math.max(0, parseInt(stock, 10) || 0) })
        : updateProduct(product.id, details);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onDone();
    },
    onError: (err: unknown) => setError(apiErrorMessage(err, "The product was not saved. Try again.")),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (salePrice.trim() && Number(salePrice) >= Number(price)) {
      setError("The sale price must be lower than the price.");
      return;
    }
    mutation.mutate();
  };

  const id = product?.id ?? "new";

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor={`name-${id}`} className="field-label">Name</label>
        <input id={`name-${id}`} value={name} onChange={(e) => setName(e.target.value)} required maxLength={255} className="field" />
      </div>
      <div>
        <label htmlFor={`category-${id}`} className="field-label">Category</label>
        <select id={`category-${id}`} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required className="field">
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor={`price-${id}`} className="field-label">Price (₹)</label>
          <input id={`price-${id}`} type="number" inputMode="decimal" min={1} step="any" value={price}
            onChange={(e) => setPrice(e.target.value)} required className="field" />
        </div>
        <div>
          <label htmlFor={`sale-${id}`} className="field-label">Sale price (₹)</label>
          <input id={`sale-${id}`} type="number" inputMode="decimal" min={1} step="any" value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)} aria-describedby={`sale-hint-${id}`} className="field" />
        </div>
        <p id={`sale-hint-${id}`} className="col-span-2 -mt-2 text-sm text-muted">
          Leave the sale price empty when the product is not on sale.
        </p>
      </div>
      <div>
        <label htmlFor={`sizes-${id}`} className="field-label">Sizes</label>
        <input id={`sizes-${id}`} value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder="S, M, L, XL" className="field" />
        <p className="mt-1 text-sm text-muted">Separate with commas. For sarees, write Free Size.</p>
      </div>
      <div>
        <label htmlFor={`colors-${id}`} className="field-label">Colours</label>
        <input id={`colors-${id}`} value={colors} onChange={(e) => setColors(e.target.value)} placeholder="Maroon, Royal Blue" className="field" />
        <p className="mt-1 text-sm text-muted">Separate with commas.</p>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`description-${id}`} className="field-label">
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id={`description-${id}`} value={description} onChange={(e) => setDescription(e.target.value)}
          rows={3} maxLength={2000} className="field resize-none" />
      </div>
      {isNew && (
        <>
          <div>
            <label htmlFor="stock-new" className="field-label">How many in stock</label>
            <input id="stock-new" type="number" inputMode="numeric" min={0} step={1} value={stock}
              onChange={(e) => setStock(e.target.value)} required className="field" />
          </div>
          <div>
            <label htmlFor="sku-new" className="field-label">
              Product code <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="sku-new" value={sku} onChange={(e) => setSku(e.target.value)} maxLength={50} placeholder="SAR002" className="field" />
            <p className="mt-1 text-sm text-muted">Left empty, a code is made for you.</p>
          </div>
        </>
      )}
      <div className="space-y-3 sm:col-span-2">
        <ErrorNote message={error} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={mutation.isPending} className="btn btn-primary">
            {mutation.isPending ? "Saving" : isNew ? "Add product" : "Save changes"}
          </button>
          <button type="button" onClick={onDone} className="btn btn-outline">Cancel</button>
        </div>
      </div>
    </form>
  );
}

function StockForm({ product, onDone }: { product: ShopProduct; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      const count = Math.abs(parseInt(amount, 10) || 0);
      return adjustStock(product.id, direction === "add" ? count : -count, notes.trim());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onDone();
    },
    onError: (err: unknown) => setError(apiErrorMessage(err, "The stock was not changed. Try again.")),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const count = parseInt(amount, 10) || 0;
    if (count < 1) {
      setError("Enter how many pieces.");
      return;
    }
    if (direction === "remove" && count > product.stock_quantity) {
      setError(`Only ${product.stock_quantity} in stock, so you cannot remove ${count}.`);
      return;
    }
    mutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p>
        In stock now: <span className="font-semibold">{product.stock_quantity}</span>
      </p>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Add or remove</legend>
        {(["add", "remove"] as const).map((choice) => (
          <label key={choice}
            className={`cursor-pointer rounded-md border-[1.5px] px-4 py-2 font-medium ${
              direction === choice ? "border-leaf bg-leaf/5" : "border-thread bg-white"
            }`}>
            <input type="radio" name={`direction-${product.id}`} value={choice} checked={direction === choice}
              onChange={() => setDirection(choice)} className="mr-2 accent-leaf" />
            {choice === "add" ? "Add stock" : "Remove stock"}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`amount-${product.id}`} className="field-label">How many pieces</label>
          <input id={`amount-${product.id}`} type="number" inputMode="numeric" min={1} step={1} value={amount}
            onChange={(e) => setAmount(e.target.value)} required className="field" />
        </div>
        <div>
          <label htmlFor={`reason-${product.id}`} className="field-label">
            Reason <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id={`reason-${product.id}`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200}
            placeholder="New batch, sold in the shop, damaged" className="field" />
        </div>
      </div>
      <ErrorNote message={error} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={mutation.isPending} className="btn btn-primary">
          {mutation.isPending ? "Saving" : "Save stock"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-outline">Cancel</button>
      </div>
    </form>
  );
}

function ProductRow({ product, categories }: { product: ShopProduct; categories: Category[] }) {
  const queryClient = useQueryClient();
  const [panel, setPanel] = useState<"" | "edit" | "stock">("");
  const [error, setError] = useState("");

  const visibility = useMutation({
    mutationFn: () => updateProduct(product.id, { is_active: !product.is_active }),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err: unknown) => setError(apiErrorMessage(err, "The change was not saved. Try again.")),
  });

  const removal = useMutation({
    mutationFn: () => deleteProduct(product.id),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err: unknown) => setError(apiErrorMessage(err, "The product was not deleted. Try again.")),
  });

  const onSale = product.discount_price != null;
  const soldOut = product.stock_quantity <= 0;

  return (
    <li className={`panel p-5 ${product.is_active ? "" : "bg-thread/30"}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {[product.category_name ?? "No category", product.sku].filter(Boolean).join(", ")}
          </p>
          <h2 className="mt-0.5 text-lg font-semibold leading-snug">{product.name}</h2>
        </div>
        <span className={`rounded-sm px-2.5 py-1 text-sm font-semibold ${product.is_active ? "bg-leaf text-cotton" : "bg-thread text-ink"}`}>
          {product.is_active ? "In the shop" : "Hidden"}
        </span>
      </div>

      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
        <div>
          <dt className="text-sm text-muted">Price</dt>
          <dd className="font-semibold">
            {formatINR(onSale ? product.discount_price : product.price)}
            {onSale && <span className="ml-2 font-normal text-muted line-through">{formatINR(product.price)}</span>}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">In stock</dt>
          <dd className={`font-semibold ${soldOut ? "text-rani" : ""}`}>
            {soldOut ? "Sold out" : product.stock_quantity}
          </dd>
        </div>
        {(product.sizes?.length ?? 0) > 0 && (
          <div>
            <dt className="text-sm text-muted">Sizes</dt>
            <dd>{product.sizes!.join(", ")}</dd>
          </div>
        )}
        {(product.colors?.length ?? 0) > 0 && (
          <div>
            <dt className="text-sm text-muted">Colours</dt>
            <dd>{product.colors!.join(", ")}</dd>
          </div>
        )}
      </dl>

      {panel === "" && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setPanel("edit")} className="btn btn-outline">Edit details</button>
          <button type="button" onClick={() => setPanel("stock")} className="btn btn-outline">Change stock</button>
          <button type="button" disabled={visibility.isPending} onClick={() => visibility.mutate()} className="btn btn-outline">
            {product.is_active ? "Hide from the shop" : "Show in the shop"}
          </button>
        </div>
      )}

      {panel !== "" && (
        <div className="mt-4 border-t border-thread pt-4">
          {panel === "edit" ? (
            <ProductForm product={product} categories={categories} onDone={() => setPanel("")} />
          ) : (
            <StockForm product={product} onDone={() => setPanel("")} />
          )}
        </div>
      )}

      {panel === "" && (
        <div className="mt-4 border-t border-thread pt-4">
          <DeleteControl
            label="Delete this product"
            question={`Delete "${product.name}"?`}
            detail="It is removed for good and cannot be brought back. A product that customers have already ordered cannot be deleted; hide it from the shop instead."
            confirmLabel="Delete the product"
            busy={removal.isPending}
            onDelete={() => removal.mutate()}
          />
        </div>
      )}

      {error && <div className="mt-3"><ErrorNote message={error} /></div>}
    </li>
  );
}

export default function AdminProductsPage() {
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAdmin = mounted && user?.role === "admin";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-products"],
    queryFn: getAdminProducts,
    enabled: isAdmin,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    enabled: isAdmin,
  });

  if (!mounted) return <div className="py-20 text-center text-muted">Loading</div>;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">This page is for the shop</h1>
        <p className="mt-2 text-muted">Log in with the shop&apos;s account to manage products.</p>
        <Link href="/login" className="btn btn-primary mt-6">Log in</Link>
      </div>
    );
  }

  const products = data?.products ?? [];
  const categories = categoriesData?.categories ?? [];
  const hidden = products.filter((product) => !product.is_active).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <ShopDeskTabs current="products" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Products</h1>
          {!isLoading && !isError && (
            <p className="mt-2 text-muted">
              {products.length - hidden} in the shop{hidden > 0 ? `, ${hidden} hidden` : ""}
            </p>
          )}
        </div>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="btn btn-primary">
            Add a product
          </button>
        )}
      </div>

      {adding && (
        <section className="panel mt-6 p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">New product</h2>
          <ProductForm categories={categories} onDone={() => setAdding(false)} />
        </section>
      )}

      <div className="mt-6">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-md bg-thread/60" />
            ))}
          </div>
        ) : isError ? (
          <p className="rounded-md border border-thread bg-white p-5 text-muted">
            The products could not be loaded. Log out, log in again, then reopen this page.
          </p>
        ) : products.length === 0 ? (
          <p className="rounded-md border border-thread bg-white p-8 text-center text-muted">
            No products yet. Add the first one with the button above.
          </p>
        ) : (
          <ul className="space-y-4">
            {products.map((product) => (
              <ProductRow key={product.id} product={product} categories={categories} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
