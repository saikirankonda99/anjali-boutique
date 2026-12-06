import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import { SHOP } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Anjali Boutique collects when you shop or book tailoring, and what it is used for.",
};

const SECTIONS = [
  {
    title: "What we collect",
    points: [
      "When you create an account: your name, your email address and, if you give it, your phone number. Your password is stored in a scrambled form that we cannot read.",
      "When you continue with Google: your name and email address from Google, and an ID that tells us it is the same Google account next time. We never see your Google password, and we do not get access to your Gmail, contacts or files.",
      "When you order: the delivery name, phone number and address you type at checkout, and what you ordered.",
      "When you book tailoring: your name, phone number, the measurements you enter and any notes you add.",
      "When the shop takes your order by phone, on WhatsApp or at the counter: your name and, if you give them, your phone number and address.",
    ],
  },
  {
    title: "What we use it for",
    points: [
      "To prepare, stitch and deliver what you asked for.",
      "To call or message you about your own order or booking.",
      "To keep the shop's record of orders and of payments received.",
      "We do not sell your details, and we do not pass them to advertisers.",
    ],
  },
  {
    title: "Payments",
    points: [
      "You pay the shop directly, for example in cash on delivery. This website does not ask for or store card or bank details.",
    ],
  },
  {
    title: "Where it is kept",
    points: [
      "Your details are stored in the shop's database, hosted by Supabase. The website runs on Vercel and Google Cloud. These companies store and carry the data for us.",
      "Your browser remembers that you are logged in, and nothing else. This website does not use advertising or tracking cookies.",
      "Apart from you, only the shop's own account can see your orders and bookings.",
    ],
  },
  {
    title: "Seeing or deleting your details",
    points: [
      "Write to us or call us, and we will tell you what we hold about you, correct it, or delete your account and bookings. We may keep the record of a completed sale where the shop needs it for its accounts.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageBanner title="Privacy">
        What this website collects when you shop or book tailoring, and what it is used for.
      </PageBanner>
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="space-y-10">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="font-display text-3xl">{section.title}</h2>
              <ul className="mt-4 list-disc space-y-3 pl-5 text-lg leading-relaxed marker:text-zari">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
          <section>
            <h2 className="font-display text-3xl">Contact</h2>
            <address className="mt-4 text-lg not-italic leading-relaxed">
              <span className="block font-semibold">{SHOP.name}</span>
              {SHOP.addressLines.map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
              <a href={`mailto:${SHOP.email}`} className="mt-2 block break-all underline">{SHOP.email}</a>
              <a href={`tel:${SHOP.phoneLink}`} className="block underline">{SHOP.phoneDisplay}</a>
            </address>
          </section>
          <p className="text-muted">Last updated 5 December 2026.</p>
        </div>
      </div>
    </>
  );
}
