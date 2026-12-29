import { FormEvent, type ReactNode, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import BeforeAfterSlideshow from "@/components/BeforeAfterSlideshow";
import HomeContactForm from "@/components/HomeContactForm";
import { useMobileContactJump } from "@/hooks/useMobileContactJump";
import { useLeadSubmission } from "@/hooks/useLeadSubmission";
import {
  ArrowRight,
  Bath,
  Check,
  ChevronRight,
  Hammer,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { toast } from "sonner";

const images = {
  hero: "/assets/media/regal-hero-kitchen_b10a6be8.jpg",
  kitchen: "/assets/media/regal-kitchen_3ee652a7.jpg",
  bathroom: "/assets/media/regal-bathroom_e7e5194b.jpg",
  consultation: "/assets/media/regal-consultation_d034ea60.jpg",
};
const mapsUrl = "https://www.google.com/maps/place/Regal+Remodelers/data=!4m2!3m1!1s0x0:0x4f800e435defd3f4";
const process = [
  ["01", "Tell us your vision", "Share what is not working and what you want the room to become."],
  ["02", "Meet in your home", "Walk the space, discuss priorities, and uncover the possibilities."],
  ["03", "Define the plan", "Align scope, selections, sequence, and expectations before work begins."],
  ["04", "Build with clarity", "Move through coordinated work, consistent updates, and final review."],
];
const advantages = [
  "Clear scope and expectations before construction",
  "Coordinated materials, trades, and project sequence",
  "Straightforward updates throughout the remodel",
  "Professional oversight through the final walkthrough",
  "Financing options for qualified homeowners",
  "Service throughout Baton Rouge and New Orleans",
];

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Mark({ compact = false }: { compact?: boolean }) {
  return (
    <a href="#top" className="group inline-flex items-center gap-3" aria-label="Regal Remodelers home">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden border border-[#cba968] bg-black p-0.5 transition-colors group-hover:border-[#ecd39a]">
        <img src="/assets/media/regal-construction-emblem-bw_70e236ef.png" alt="Regal Remodelers logo" className="size-full object-contain" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-display text-[1.55rem] font-semibold tracking-[.08em] text-white">REGAL</span>
          <span className="mt-1 block text-[.56rem] font-bold uppercase tracking-[.34em] text-[#d8b874]">Remodelers</span>
        </span>
      )}
    </a>
  );
}

function Label({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <div className={`mb-5 flex items-center gap-3 text-[.69rem] font-bold uppercase tracking-[.26em] ${light ? "text-[#d8b874]" : "text-[#9a743e]"}`}>
      <span className="h-px w-8 bg-current" />{children}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className="size-[17px] shrink-0" role="img" aria-label="Google">
      <path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.482h4.844a4.14 4.14 0 0 1-1.797 2.716v2.259h2.909c1.702-1.567 2.684-3.875 2.684-6.616Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.468-.806 5.956-2.179l-2.909-2.259c-.806.54-1.835.859-3.047.859-2.344 0-4.328-1.585-5.037-3.714H.956v2.332A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.963 10.707A5.42 5.42 0 0 1 3.681 9c0-.593.102-1.17.282-1.707V4.961H.956A9 9 0 0 0 0 9c0 1.452.347 2.827.956 4.039l3.007-2.332Z" />
      <path fill="#EA4335" d="M9 3.579c1.321 0 2.507.454 3.441 1.346l2.581-2.581C13.464.892 11.426 0 9 0A9 9 0 0 0 .956 4.961l3.007 2.332C4.672 5.164 6.656 3.579 9 3.579Z" />
    </svg>
  );
}

export default function Home() {
  const submitLeadToHighLevel = useLeadSubmission();
  const [submitting, setSubmitting] = useState(false);
  useMobileContactJump("contact-form");

  async function submitEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmitting(true);
    try {
      await submitLeadToHighLevel(form, "Homepage");
      form.reset();
      window.location.assign("/success");
    } catch (error) {
      toast.error("We could not send your request.", { description: error instanceof Error ? error.message : "Please call (225) 810-3388." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="top" className="min-h-screen overflow-hidden bg-[#f8f5ef] text-[#1c1c19]">
      <header className="relative z-50 bg-[#11110f] text-white">
        <div className="container flex h-[84px] items-center justify-between gap-3">
          <Mark />
          <a href="tel:+12258103388" className="ml-auto flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold transition-colors hover:text-[#d8b874] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d8b874] sm:gap-2 sm:text-base" aria-label="Call Regal Remodelers at (225) 810-3388">
            <Phone size={16} className="shrink-0" />
            <span>(225) 810-3388</span>
          </a>
        </div>
      </header>

      <main>
        <section className="relative isolate min-h-[720px] overflow-hidden bg-[#151512] text-white lg:min-h-[770px]">
          <img src={images.hero} alt="Warm, newly remodeled kitchen with custom cabinetry and brass fixtures" className="absolute inset-0 -z-20 size-full object-cover" fetchPriority="high" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,10,8,.91)_0%,rgba(10,10,8,.66)_42%,rgba(10,10,8,.12)_76%)]" />
          <div className="container flex min-h-[720px] items-center py-20 lg:min-h-[770px]">
            <Reveal className="max-w-[760px]">
              <div className="mb-6 flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[.16em] text-[#ead39e]">
                <span className="flex items-center gap-2">
                  <span className="flex gap-0.5" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => <Star key={star} className="fill-[#fbbc04] text-[#fbbc04]" size={14} />)}
                  </span>
                  <GoogleMark />
                  <span>4.7 on Google</span>
                </span>
                <span className="h-4 w-px bg-white/35" />
                <span>Baton Rouge & New Orleans</span>
              </div>
              <h1 className="font-display text-[clamp(2.75rem,5.5vw,5.6rem)] font-medium leading-[.98] tracking-[-.035em]">
                Home Remodeling<br />Done <em className="font-normal text-[#d8b874]">On Time</em> and On Budget
              </h1>
              <p className="mt-7 max-w-xl text-base leading-7 text-white/80 sm:text-lg">
                Kitchen, bathroom, whole-home remodeling, and room additions—with a clear plan, careful workmanship, and no budget surprises.
              </p>
              <div className="mt-9"><a href="#contact-form" className="btn-gold btn-large">Get A Free Estimate <ArrowRight size={17} /></a></div>
              <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/20 pt-6 text-xs font-semibold text-white/75">
                {["Free in-home estimate", "Licensed & Insured", "100% financing available", "Full warranty"].map((item) => <span key={item} className="flex items-center gap-2"><Check className="text-[#d8b874]" size={15} />{item}</span>)}
              </div>
            </Reveal>
          </div>
        </section>

        <BeforeAfterSlideshow contactForm={
          <div id="contact-form" className="min-w-0 scroll-mt-0 rounded-sm bg-[#efe8dc] p-6 text-[#1c1c19] sm:p-8">
            <HomeContactForm onSubmit={submitEstimate} submitting={submitting} idPrefix="home-slider" compact tone="light" />
          </div>
        } />

        <section id="reviews" className="section-space scroll-mt-8 overflow-hidden bg-white" aria-labelledby="reviews-heading">
          <div className="container">
            <Reveal className="max-w-3xl"><Label>Google Reviews</Label><h2 id="reviews-heading" className="heading">What our <em>homeowners say.</em></h2></Reveal>
            <div className="mt-10 rounded-sm bg-white p-3 shadow-[0_24px_60px_rgba(48,39,25,.08)] sm:p-6">
              {/* Elfsight Google Reviews | Untitled widget */}
              <div className="elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4" data-elfsight-app-lazy />
            </div>
            <div className="mt-10 grid items-stretch gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
              <div className="flex min-w-0 flex-col">
                <h3 className="mb-5 font-display text-2xl font-medium leading-tight text-[#1c1c19] sm:text-3xl">Locally owned in Baton Rouge for over 45 years</h3>
                <div className="relative min-h-[320px] min-w-0 flex-1 overflow-hidden rounded-sm border border-[#d7cbbc] bg-white sm:min-h-[450px]">
                  <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d5041.703253970992!2d-91.0527388!3d30.384958399999995!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8626bbececb7614f%3A0x4f800e435defd3f4!2sRegal%20Remodelers!5e1!3m2!1sen!2sus!4v1792007719139!5m2!1sen!2sus"
                    title="Regal Remodelers location in Baton Rouge"
                    width="600"
                    height="450"
                    className="absolute inset-0 block size-full"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              </div>
              <div id="map-contact-form" className="min-w-0 scroll-mt-0 rounded-sm bg-white p-6 text-[#1c1c19] sm:p-8">
                <HomeContactForm onSubmit={submitEstimate} submitting={submitting} idPrefix="home-map" compact tone="light" />
              </div>
            </div>
          </div>
        </section>

        <section id="services" className="section-space bg-[#f8f5ef]">
          <div className="container">
            <Reveal className="grid items-end gap-8 lg:grid-cols-[1fr_.9fr]">
              <div><Label>How can we serve you?</Label><h2 className="heading max-w-3xl">Beautiful spaces, built around <em>your life.</em></h2></div>
              <p className="max-w-xl text-base leading-7 text-[#666158] lg:justify-self-end">From layout and material planning to coordinated construction and final details, we bring every decision into one professionally managed process.</p>
            </Reveal>
            <div className="mt-14 grid gap-6 lg:grid-cols-2">
              {[
                { title: "Kitchen Remodeling", n: "01", image: images.kitchen, icon: Hammer, text: "Turn the heart of your home into a purposeful, polished gathering space.", items: ["Complete renovations", "Custom cabinetry", "Countertops & flooring", "Lighting & layout"] },
                { title: "Bathroom Remodeling", n: "02", image: images.bathroom, icon: Bath, text: "Create a calmer daily routine with comfort, storage, and lasting finishes.", items: ["Full bathroom remodels", "Walk-in showers", "Tub-to-shower conversions", "Vanities & tile"] },
              ].map((service) => (
                <Reveal key={service.title} className="group overflow-hidden bg-white shadow-[0_22px_55px_rgba(35,28,18,.08)]">
                  <span id={service.n === "01" ? "kitchen-remodeling" : "bathroom-remodeling"} className="block scroll-mt-8" />
                  <div className="relative h-[360px] overflow-hidden"><img src={service.image} alt={`Completed ${service.title.toLowerCase()} project`} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.035]" /><span className="absolute left-6 top-6 bg-[#11110f] px-4 py-2 text-xs font-bold tracking-[.2em] text-[#d8b874]">{service.n}</span></div>
                  <div className="p-7 sm:p-10">
                    <service.icon className="mb-5 text-[#9a743e]" size={30} strokeWidth={1.5} />
                    <h3 className="font-display text-4xl">{service.title}</h3><p className="mt-4 max-w-md leading-7 text-[#69645b]">{service.text}</p>
                    <div className="mt-7 grid gap-3 sm:grid-cols-2">{service.items.map((item) => <span key={item} className="flex items-center gap-2 text-sm font-semibold"><Check className="text-[#9a743e]" size={15} />{item}</span>)}</div>
                    <a href={service.n === "01" ? "/kitchens" : "/bathrooms"} className="mt-8 inline-flex items-center gap-2 border-b border-[#b38b4f] pb-1 text-xs font-black uppercase tracking-[.16em] text-[#8b6736]">{service.n === "01" ? "Explore kitchen remodeling" : "Explore bathroom remodeling"} <ArrowRight size={15} /></a>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="why-regal" className="section-space bg-[#171714] text-white">
          <div className="container grid gap-14 lg:grid-cols-[.92fr_1.08fr] lg:items-center">
            <Reveal className="relative">
              <img src={images.consultation} alt="Remodeling project manager reviewing plans with homeowners" className="aspect-[4/4.25] w-full object-cover" />
            </Reveal>
            <Reveal>
              <Label light>The Regal standard</Label><h2 className="heading text-white">A beautiful remodel should not come with an <em>ugly process.</em></h2>
              <p className="mt-6 max-w-xl text-base leading-7 text-white/65">The finished room matters. So does every step before it. Regal connects design, materials, trades, and communication into one clear path forward.</p>
              <div className="mt-9 grid gap-4 sm:grid-cols-2">{advantages.map((item) => <div key={item} className="flex gap-3 border-t border-white/14 pt-4 text-sm leading-6 text-white/82"><ShieldCheck className="mt-0.5 shrink-0 text-[#d8b874]" size={20} />{item}</div>)}</div>
              <a href="#contact-form" className="btn-gold btn-large mt-10">Start With a Clear Plan <ArrowRight size={17} /></a>
            </Reveal>
          </div>
        </section>

        <section id="process" className="section-space bg-[#efe8dc]">
          <div className="container">
            <Reveal className="mx-auto max-w-3xl text-center"><Label>How it works</Label><h2 className="heading">A clear path from idea to <em>finished space.</em></h2><p className="mt-6 leading-7 text-[#69645b]">No pressure—just a practical first conversation about your home, your priorities, and the best next step.</p></Reveal>
            <div className="relative mt-14 grid gap-px bg-[#cfc2af] md:grid-cols-2 xl:grid-cols-4">
              {process.map(([number,title,text]) => <Reveal key={number} className="group bg-[#f8f5ef] p-7 sm:p-9"><span className="font-display text-5xl text-[#bf9a60]">{number}</span><h3 className="mt-8 font-display text-2xl">{title}</h3><p className="mt-3 text-sm leading-6 text-[#69645b]">{text}</p><ChevronRight className="mt-7 text-[#9a743e] transition-transform group-hover:translate-x-2" /></Reveal>)}
            </div>
          </div>
        </section>

        <section id="service-area" className="section-space bg-white">
          <div className="container grid gap-12 lg:grid-cols-[.95fr_1.05fr] lg:items-center">
            <Reveal className="relative order-2 lg:order-1"><img src={images.kitchen} alt="Completed light-filled kitchen renovation" className="aspect-[4/3] w-full object-cover" /><div className="absolute inset-x-6 bottom-6 bg-white/95 p-5 shadow-xl backdrop-blur"><span className="flex items-center gap-2 text-sm font-bold"><MapPin className="text-[#9a743e]"/>11636 Industriplex Blvd, Baton Rouge, LA 70809</span></div></Reveal>
            <Reveal className="order-1 lg:order-2"><Label>Proudly local</Label><h2 className="heading">Serving Baton Rouge, New Orleans & <em>surrounding areas.</em></h2><p className="mt-6 max-w-xl leading-7 text-[#69645b]">From Baton Rouge to Laplace, New Orleans, Denham Springs, Gonzales, Prairieville, and nearby communities, Regal Remodelers helps Louisiana homeowners create spaces that fit the way they live.</p><div className="mt-8 flex flex-wrap gap-3">{["Baton Rouge","New Orleans","Laplace","Denham Springs","Gonzales","Prairieville"].map(city=><span key={city} className="border border-[#d7cbbc] px-4 py-2 text-xs font-bold uppercase tracking-[.12em]">{city}</span>)}</div><div className="mt-9 flex flex-wrap gap-3"><a href="tel:+12258103388" className="btn-dark"><Phone size={16}/> Call Now</a><a href={mapsUrl} target="_blank" rel="noreferrer" className="btn-ghost">View on Google Maps <ArrowRight size={16}/></a></div></Reveal>
          </div>
        </section>

        <section id="estimate" className="bg-[#d8b874]">
          <div className="container grid lg:grid-cols-[.88fr_1.12fr]">
            <div className="py-16 pr-0 sm:py-20 lg:pr-16">
              <Label>Free in-home estimate</Label><h2 className="heading">Let's plan a remodel you will be <em>proud of.</em></h2><p className="mt-6 max-w-lg leading-7 text-[#3d382f]">Tell us a little about your project. Start with a clear conversation—no pressure and no obligation.</p>
              <div className="mt-8 space-y-4">{["Save $3,000 on qualifying complete kitchens","Save $2,000 on qualifying complete bathrooms","100% financing available for qualified homeowners*"].map(item=><span key={item} className="flex items-center gap-3 text-sm font-bold"><Check size={18}/>{item}</span>)}</div>
              <div className="mt-10 flex items-center gap-4 border-t border-black/20 pt-7"><span className="grid size-11 place-items-center bg-[#11110f] text-[#d8b874]"><Phone size={19}/></span><div><p className="text-[.65rem] font-bold uppercase tracking-[.18em]">Prefer to talk?</p><a href="tel:+12258103388" className="mt-1 block font-display text-2xl">(225) 810-3388</a></div></div>
            </div>
            <div id="estimate-contact-form" className="scroll-mt-0 bg-[#11110f] p-7 text-white sm:p-12 lg:p-14">
              <HomeContactForm onSubmit={submitEstimate} submitting={submitting} idPrefix="home-estimate" />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0e0e0c] py-14 text-white">
        <div className="container grid gap-12 border-b border-white/12 pb-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2"><Mark /><p className="mt-6 max-w-md text-sm leading-7 text-white/55">Professionally managed kitchen and bathroom remodeling for Baton Rouge and New Orleans homeowners who value clear communication, thoughtful planning, and careful workmanship.</p></div>
          <div><p className="footer-title">Explore</p><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><a href="/kitchens">Kitchen remodeling</a><a href="/bathrooms">Bathroom remodeling</a><a href="/sunrooms">Sunrooms</a><a href="/room-additions">Room additions</a><a href="/flooring">Flooring</a><a href="/gallery">Project gallery</a><a href="/financing">Financing</a><a href="/privacy-policy">Privacy Policy</a><a href="#why-regal">Why Regal</a><a href="#process">Our process</a></div></div>
          <div><p className="footer-title">Contact</p><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><a href="tel:+12258103388">(225) 810-3388</a><a href={mapsUrl} target="_blank" rel="noreferrer">11636 Industriplex Blvd<br/>Baton Rouge, LA 70809</a><a href="#contact-form">Request an estimate</a></div></div>
        </div>
        <div className="container flex flex-col gap-4 pt-7 text-[.66rem] uppercase tracking-[.14em] text-white/35 sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} Regal Remodelers. All rights reserved.</span><span>*Financing subject to credit approval and lender terms.</span></div>
      </footer>
    </div>
  );
}
