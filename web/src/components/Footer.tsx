import Link from "next/link";
import TempleBorder from "./TempleBorder";

export default function Footer() {
  return (
    <footer className="mt-20 bg-leaf text-cotton">
      <div className="bg-cotton">
        <TempleBorder color="var(--color-leaf)" />
      </div>
      <div className="h-1 bg-zari" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-3">
        <div>
          <p className="font-display text-2xl">Anjali Boutique</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-cotton/80">
            Sarees, lehengas, kurtas and tailoring from a family shop with 27 years at the
            sewing machine.
          </p>
        </div>
        <nav aria-label="Shop">
          <p className="font-semibold">Shop</p>
          <ul className="mt-3 space-y-2 text-sm text-cotton/85">
            <li><Link href="/products" className="hover:underline">All products</Link></li>
            <li><Link href="/products?category=sarees" className="hover:underline">Sarees</Link></li>
            <li><Link href="/products?category=lehengas" className="hover:underline">Lehengas</Link></li>
            <li><Link href="/products?category=kurtas" className="hover:underline">Kurtas</Link></li>
            <li><Link href="/book" className="hover:underline">Book tailoring</Link></li>
            <li><Link href="/book/status" className="hover:underline">Check a booking</Link></li>
          </ul>
        </nav>
        <nav aria-label="Your account">
          <p className="font-semibold">Your account</p>
          <ul className="mt-3 space-y-2 text-sm text-cotton/85">
            <li><Link href="/cart" className="hover:underline">Cart</Link></li>
            <li><Link href="/login" className="hover:underline">Log in</Link></li>
            <li><Link href="/register" className="hover:underline">Create an account</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-cotton/15">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-cotton/70">
          © {new Date().getFullYear()} Anjali Boutique
        </p>
      </div>
    </footer>
  );
}
