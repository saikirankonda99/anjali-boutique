"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useAuthStore, useCartStore } from "@/lib/store";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCart } from "@/lib/api";
import { useEffect, useState } from "react";

const NAV_LINKS = [
  { href: "/products", label: "Shop all" },
  { href: "/products?category=sarees", label: "Sarees" },
  { href: "/products?category=lehengas", label: "Lehengas" },
  { href: "/products?category=kurtas", label: "Kurtas" },
  { href: "/book", label: "Book tailoring" },
];

export default function Header() {
  const { user, logout } = useAuthStore();
  const { itemCount, setItemCount } = useCartStore();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  // The login state lives in the browser, so wait until the page has loaded
  // there before showing it. This keeps the server and browser output equal.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close the phone menu whenever the page changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const { data: cartData } = useQuery({
    queryKey: ["cart"],
    queryFn: getCart,
    enabled: !!user,
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (cartData) setItemCount(cartData.count);
  }, [cartData, setItemCount]);

  const handleLogout = () => {
    logout();
    setItemCount(0);
    queryClient.removeQueries({ queryKey: ["cart"] });
    setMenuOpen(false);
  };

  const signedIn = mounted && !!user;
  // The shop's own account also gets a link to its bookings and orders.
  const navLinks =
    signedIn && user?.role === "admin"
      ? [...NAV_LINKS, { href: "/admin/bookings", label: "Shop desk" }]
      : NAV_LINKS;
  const firstName = user?.name?.split(" ")[0] ?? "";

  return (
    <header className="sticky top-0 z-50 border-b border-thread bg-cotton">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-display text-[1.45rem] leading-none text-arakku sm:text-2xl">
          Anjali Boutique
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 text-[0.95rem] font-medium md:flex">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-arakku hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-3">
          {signedIn ? (
            <div className="hidden items-center gap-3 md:flex">
              <span className="text-sm text-muted">Hi, {firstName}</span>
              <button onClick={handleLogout} className="text-sm font-medium underline hover:text-arakku">
                Log out
              </button>
            </div>
          ) : (
            <Link href="/login" className="hidden text-sm font-medium underline hover:text-arakku md:block">
              Log in
            </Link>
          )}

          <Link
            href="/cart"
            aria-label={itemCount > 0 ? `Cart, ${itemCount} items` : "Cart"}
            className="relative flex h-11 w-11 items-center justify-center rounded-md hover:bg-thread/50"
          >
            <ShoppingBag size={22} />
            {mounted && itemCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-arakku px-1 text-xs font-semibold text-cotton">
                {itemCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-thread/50 md:hidden"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="phone-menu" aria-label="Main" className="border-t border-thread bg-cotton md:hidden">
          <ul className="mx-auto max-w-6xl px-4 py-2">
            {navLinks.map((link) => (
              <li key={link.href} className="border-b border-thread">
                <Link href={link.href} onClick={() => setMenuOpen(false)} className="block py-3.5 text-lg font-medium">
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="py-3.5">
              {signedIn ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted">Signed in as {firstName}</span>
                  <button onClick={handleLogout} className="font-medium underline">
                    Log out
                  </button>
                </div>
              ) : (
                <Link href="/login" onClick={() => setMenuOpen(false)} className="block text-lg font-medium">
                  Log in or create an account
                </Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
