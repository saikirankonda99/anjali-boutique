import Link from "next/link";
import TempleBorder from "./TempleBorder";
import { Mandala } from "./Motifs";
import { SHOP, SHOP_MAP_LINK, SHOP_WHATSAPP_LINK } from "@/lib/shop";

export default function Footer() {
  return (
    <footer className="leaf-night relative mt-24 overflow-hidden text-cotton">
      <TempleBorder color="#fbf4e6" size={14} className="rotate-180" />
      <div className="h-1 bg-gradient-to-r from-zari/40 via-zari to-zari/40" />
      <Mandala className="slow-spin pointer-events-none absolute -bottom-40 -right-32 h-[26rem] w-[26rem] opacity-15" color="#e2c15a" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-3xl"><span className="text-zari">Anjali</span> Boutique</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-cotton/80">
            Sarees, lehengas, kurtas and tailoring, with cash on delivery.
          </p>
        </div>
        <div>
          <p className="font-semibold">Visit the shop</p>
          <address className="mt-3 space-y-0.5 text-sm not-italic leading-relaxed text-cotton/85">
            {SHOP.addressLines.map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </address>
          <p className="mt-3 text-sm leading-relaxed text-cotton/85">
            {SHOP.hours.map((row) => (
              <span key={row.days} className="block">
                {row.days}, {row.time}
              </span>
            ))}
          </p>
          <ul className="mt-3 space-y-2 text-sm text-cotton/85">
            <li><a href={`tel:${SHOP.phoneLink}`} className="hover:underline">{SHOP.phoneDisplay}</a></li>
            <li>
              <a href={SHOP_WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="hover:underline">
                Message on WhatsApp
              </a>
            </li>
            <li><a href={`mailto:${SHOP.email}`} className="break-all hover:underline">{SHOP.email}</a></li>
            <li>
              <a href={SHOP_MAP_LINK} target="_blank" rel="noopener noreferrer" className="hover:underline">
                Open in Google Maps
              </a>
            </li>
          </ul>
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
      <div className="relative border-t border-cotton/15">
        <p className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-4 text-xs text-cotton/70">
          <span>© {new Date().getFullYear()} Anjali Boutique</span>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
        </p>
      </div>
    </footer>
  );
}
