import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Phone, Star } from "lucide-react";

export function RegalMark() {
  return <a href="/" className="group inline-flex items-center gap-3" aria-label="Regal Remodelers home">
    <span className="grid size-11 shrink-0 place-items-center overflow-hidden border border-[#cba968] bg-black p-0.5 transition-colors group-hover:border-[#ecd39a]"><img src="/assets/media/regal-construction-emblem-bw_70e236ef.png" alt="Regal Remodelers logo" className="size-full object-contain" /></span>
    <span className="leading-none"><span className="block font-display text-[1.55rem] font-semibold tracking-[.08em] text-white">REGAL</span><span className="mt-1 block text-[.56rem] font-bold uppercase tracking-[.34em] text-[#d8b874]">Remodelers</span></span>
  </a>;
}

export function MarketingHeader() {
  return <header className="relative z-40 bg-[#11110f] text-white"><div className="container flex h-[84px] items-center justify-between gap-3"><RegalMark /><a href="tel:+12258103388" className="ml-auto flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold hover:text-[#d8b874] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d8b874] sm:gap-2 sm:text-base" aria-label="Call Regal Remodelers at (225) 810-3388"><Phone size={16} className="shrink-0" /><span>(225) 810-3388</span></a></div></header>;
}

export function MarketingFooter({ inquiryHref = "#contact-form" }: { inquiryHref?: string } = {}) {
  return <footer className="bg-[#0e0e0c] py-14 text-white"><div className="container grid gap-12 border-b border-white/12 pb-12 md:grid-cols-2 lg:grid-cols-4">
    <div className="lg:col-span-2"><RegalMark /><p className="mt-6 max-w-md text-sm leading-7 text-white/55">Kitchen, bathroom, whole-home remodeling, and room additions for Baton Rouge and New Orleans homeowners.</p></div>
    <div><p className="footer-title">Explore</p><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><a href="/">Home</a><a href="/kitchens">Kitchen remodeling</a><a href="/bathrooms">Bathroom remodeling</a><a href="/sunrooms">Sunrooms</a><a href="/room-additions">Room additions</a><a href="/flooring">Flooring</a><a href="/gallery">Project gallery</a><a href="/financing">Financing</a><a href="/privacy-policy">Privacy Policy</a></div></div>
    <div><p className="footer-title">Contact</p><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><a href="tel:+12258103388">(225) 810-3388</a><span>11636 Industriplex Blvd<br />Baton Rouge, LA 70809</span><a href={inquiryHref}>Get Started</a></div></div>
  </div><div className="container flex flex-col gap-4 pt-7 text-[.66rem] uppercase tracking-[.14em] text-white/40 sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} Regal Remodelers. All rights reserved.</span><span>Financing subject to credit approval and lender terms.</span></div></footer>;
}

export function SectionEyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <div className={`mb-5 flex items-center gap-3 text-[.69rem] font-bold uppercase tracking-[.26em] ${light ? "text-[#d8b874]" : "text-[#866232]"}`}><span className="h-px w-8 bg-current" />{children}</div>;
}

export function PageReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={reduced ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, amount: .1 }} transition={{ duration: .25, ease: [.23, 1, .32, 1] }}>{children}</motion.div>;
}

export function GoogleRating() {
  return <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[.16em] text-[#ead39e]"><span className="flex items-center gap-2"><span className="flex gap-0.5" aria-hidden="true">{[1, 2, 3, 4, 5].map(star => <Star key={star} size={14} className="fill-[#fbbc04] text-[#fbbc04]" />)}</span><svg viewBox="0 0 18 18" className="size-[17px] shrink-0" role="img" aria-label="Google"><path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.482h4.844a4.14 4.14 0 0 1-1.797 2.716v2.259h2.909c1.702-1.567 2.684-3.875 2.684-6.616Z" /><path fill="#34A853" d="M9 18c2.43 0 4.468-.806 5.956-2.179l-2.909-2.259c-.806.54-1.835.859-3.047.859-2.344 0-4.328-1.585-5.037-3.714H.956v2.332A9 9 0 0 0 9 18Z" /><path fill="#FBBC05" d="M3.963 10.707A5.42 5.42 0 0 1 3.681 9c0-.593.102-1.17.282-1.707V4.961H.956A9 9 0 0 0 0 9c0 1.452.347 2.827.956 4.039l3.007-2.332Z" /><path fill="#EA4335" d="M9 3.579c1.321 0 2.507.454 3.441 1.346l2.581-2.581C13.464.892 11.426 0 9 0A9 9 0 0 0 .956 4.961l3.007 2.332C4.672 5.164 6.656 3.579 9 3.579Z" /></svg><span>4.7 on Google</span></span><span className="h-4 w-px bg-white/35" /><span>Baton Rouge &amp; New Orleans</span></div>;
}
