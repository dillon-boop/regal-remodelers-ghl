import { FormEvent, type ReactNode, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import BathroomBeforeAfterSlideshow from "@/components/BathroomBeforeAfterSlideshow";
import BathroomContactForm from "@/components/BathroomContactForm";
import { useMobileContactJump } from "@/hooks/useMobileContactJump";
import { useLeadSubmission } from "@/hooks/useLeadSubmission";
import {
  ArrowRight,
  Bath,
  Check,
  ChevronDown,
  ChevronRight,
  Droplets,
  Hammer,
  Lightbulb,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { toast } from "sonner";

const heroImage = "/assets/media/regal-bathroom_e7e5194b.jpg";
const featureImage = "/assets/media/Bath-A-afterpng_c9a597cb_c0822093.webp";

const inclusions = [
  [Bath, "Layout & comfort", "Improve movement, privacy, storage, and the way your bathroom supports everyday routines."],
  [Droplets, "Showers & tubs", "Create a custom shower, tub surround, or practical tub-to-shower conversion around your needs."],
  [Sparkles, "Tile & surfaces", "Coordinate durable tile, flooring, countertops, grout, and finish details for a cohesive result."],
  [Hammer, "Vanities & storage", "Add functional cabinetry, countertop space, mirrors, and storage selected for the room."],
  [Lightbulb, "Lighting & ventilation", "Plan task lighting, ambient fixtures, electrical needs, and ventilation for daily comfort."],
  [ShieldCheck, "Project coordination", "Keep selections, trades, waterproofing, schedule, and communication moving together."],
] as const;

const steps = [
  ["01", "In-home consultation", "Walk the bathroom, discuss what is not working, and define comfort, storage, and style priorities."],
  ["02", "Design direction", "Align the layout, shower or tub, vanity, tile, fixtures, lighting, and finish selections."],
  ["03", "Clear scope", "Review the project details, waterproofing needs, expectations, and sequence before construction begins."],
  ["04", "Coordinated build", "Move through demolition, trade work, installation, finish details, and final review with clear updates."],
] as const;

const faqs = [
  ["What is included in a complete bathroom remodel?", "The exact scope depends on your home, but complete projects can include layout updates, showers or tubs, vanities, countertops, tile, flooring, lighting, plumbing fixtures, ventilation, waterproofing, finish work, and project management."],
  ["Can Regal convert a tub into a walk-in shower?", "Yes. A tub-to-shower conversion can improve accessibility, simplify cleaning, and create a more open bathroom. The in-home consultation helps determine the best configuration for your space."],
  ["Can Regal help with bathroom design and selections?", "Yes. The planning process coordinates tile, fixtures, vanity, countertops, lighting, hardware, colors, and practical details before construction moves forward."],
  ["Do you serve Baton Rouge and New Orleans?", "Yes. Regal Remodelers serves homeowners in Baton Rouge, New Orleans, and surrounding communities. Call (225) 810-3388 to confirm availability for your address."],
] as const;

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: .5, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Mark() {
  return (
    <a href="/" className="group inline-flex items-center gap-3" aria-label="Regal Remodelers home">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden border border-[#cba968] bg-black p-0.5 group-hover:border-[#ecd39a]">
        <img src="/assets/media/regal-construction-emblem-bw_70e236ef.png" alt="Regal Remodelers logo" className="size-full object-contain" />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[1.55rem] font-semibold tracking-[.08em] text-white">REGAL</span>
        <span className="mt-1 block text-[.56rem] font-bold uppercase tracking-[.34em] text-[#d8b874]">Remodelers</span>
      </span>
    </a>
  );
}

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <div className={`mb-5 flex items-center gap-3 text-[.69rem] font-bold uppercase tracking-[.26em] ${light ? "text-[#d8b874]" : "text-[#9a743e]"}`}><span className="h-px w-8 bg-current" />{children}</div>;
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

export default function Bathrooms() {
  const submitLeadToHighLevel = useLeadSubmission();
  const [submitting, setSubmitting] = useState(false);
  useMobileContactJump("contact-form");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function submitEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmitting(true);
    try {
      await submitLeadToHighLevel(form, "Bathroom Page");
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
          <img src={heroImage} alt="Warm, newly remodeled bathroom with custom tile and modern fixtures" className="absolute inset-0 -z-20 size-full object-cover object-[62%_center]" fetchPriority="high" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,8,7,.94)_0%,rgba(8,8,7,.73)_45%,rgba(8,8,7,.15)_78%)]" />
          <div className="container flex min-h-[720px] items-center py-20 lg:min-h-[770px]">
            <Reveal className="max-w-[760px]">
              <div className="mb-6 flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[.16em] text-[#ead39e]">
                <span className="flex items-center gap-2"><span className="flex gap-0.5" aria-hidden="true">{[1, 2, 3, 4, 5].map((star) => <Star key={star} className="fill-[#fbbc04] text-[#fbbc04]" size={14} />)}</span><GoogleMark /><span>4.7 on Google</span></span>
                <span className="h-4 w-px bg-white/35" />
                <span>Baton Rouge & New Orleans</span>
              </div>
              <h1 className="font-display text-[clamp(2.75rem,5.5vw,5.6rem)] font-medium leading-[.98] tracking-[-.035em]">Bathroom Remodeling with <em className="font-normal text-[#d8b874]">Zero Surprise Costs or Delays</em></h1>
              <p className="mt-7 max-w-[590px] text-base leading-8 text-white/78 sm:text-lg">Built to perfection by certified craftsmen, delivered on schedule, and backed by a full warranty.</p>
              <div className="mt-9"><a href="#contact-form" className="btn-gold btn-large">Get A Free Estimate <ArrowRight size={17} /></a></div>
              <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/20 pt-6 text-xs font-semibold text-white/75">{["Free in-home estimate", "Licensed & Insured", "100% financing available", "Full warranty"].map((item) => <span key={item} className="flex items-center gap-2"><Check className="shrink-0 text-[#d8b874]" size={15} />{item}</span>)}</div>
            </Reveal>
          </div>
        </section>

        <section id="bathroom-results" className="section-space scroll-mt-8 bg-[#efe8dc]">
          <div className="container">
            <Reveal className="max-w-3xl"><Eyebrow>Bathroom Remodels</Eyebrow><h2 className="heading">See Recent <em>Transformations</em></h2></Reveal>
            <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
              <BathroomBeforeAfterSlideshow className="min-w-0" />
              <div id="contact-form" className="min-w-0 scroll-mt-0 rounded-sm bg-[#efe8dc] p-6 text-[#1c1c19] sm:p-8">
                <BathroomContactForm onSubmit={submitEstimate} submitting={submitting} idPrefix="bathroom-slider" compact tone="light" />
              </div>
            </div>
          </div>
        </section>

        <section id="bathroom-reviews" className="section-space scroll-mt-8 overflow-hidden bg-white" aria-labelledby="bathroom-reviews-heading">
          <div className="container">
            <Reveal className="max-w-3xl"><Eyebrow>Google Reviews</Eyebrow><h2 id="bathroom-reviews-heading" className="heading">What our <em>homeowners say.</em></h2></Reveal>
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
                <BathroomContactForm onSubmit={submitEstimate} submitting={submitting} idPrefix="bathroom-map" compact tone="light" />
              </div>
            </div>
          </div>
        </section>

        <section id="included" className="section-space scroll-mt-8 bg-[#f8f5ef]">
          <div className="container">
            <Reveal className="grid items-end gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-20"><div><Eyebrow>Complete bathroom remodeling</Eyebrow><h2 className="heading">Everything needed for a bathroom that <em>feels effortless.</em></h2></div><p className="max-w-2xl border-l border-[#b38b4f]/60 pl-6 leading-8 text-[#666158]">Regal coordinates the key decisions and construction details into one clear project—from layout and waterproofing to fixtures, surfaces, and final details.</p></Reveal>
            <div className="mt-14 grid gap-px bg-[#d7cdbc] sm:grid-cols-2 lg:grid-cols-3">{inclusions.map(([Icon, title, copy]) => <Reveal key={title} className="group bg-white p-7 sm:p-9"><Icon className="text-[#9a743e]" size={28} strokeWidth={1.5} /><h3 className="mt-7 font-display text-3xl">{title}</h3><p className="mt-3 text-sm leading-7 text-[#69645b]">{copy}</p><span className="mt-8 block h-px w-10 bg-[#d8b874] transition-[width] duration-300 group-hover:w-20" /></Reveal>)}</div>
          </div>
        </section>

        <section className="bg-[#171714] text-white">
          <div className="container grid lg:grid-cols-2">
            <div className="relative min-h-[520px] lg:min-h-[700px]"><img src={featureImage} alt="Bright completed bathroom remodel with custom tile and glass shower" className="absolute inset-0 size-full object-cover" /><div className="absolute inset-x-6 bottom-6 bg-[#11110f]/90 p-6 backdrop-blur sm:inset-x-10 sm:bottom-10"><div className="flex gap-1 text-[#fbbc04]">{[1,2,3,4,5].map((item) => <Star key={item} size={15} className="fill-current" />)}</div><p className="mt-3 font-display text-2xl">Designed for daily comfort. Built for lasting confidence.</p></div></div>
            <Reveal className="flex flex-col justify-center px-6 py-16 sm:px-12 sm:py-20 lg:px-20"><Eyebrow light>Why homeowners choose Regal</Eyebrow><h2 className="heading text-white">A better bathroom begins with a <em>better-managed project.</em></h2><p className="mt-6 max-w-xl leading-8 text-white/65">A bathroom remodel involves many connected decisions. Regal brings layout, waterproofing, selections, trades, scheduling, and communication into one professionally coordinated plan.</p><div className="mt-9 grid gap-4">{["Clearly defined project scope", "Selections aligned before construction", "Coordinated trade and installation sequence", "Consistent communication throughout the build"].map((item) => <div key={item} className="flex items-center gap-3 border-t border-white/15 pt-4 text-sm text-white/82"><Check className="shrink-0 text-[#d8b874]" size={18} />{item}</div>)}</div><a href="#contact-form" className="btn-gold btn-large mt-10 self-start">Start With a Clear Plan <ArrowRight size={17} /></a></Reveal>
          </div>
        </section>

        <section id="process" className="section-space scroll-mt-8 bg-[#efe8dc]">
          <div className="container"><Reveal className="mx-auto max-w-3xl text-center"><Eyebrow>From first conversation to final details</Eyebrow><h2 className="heading">A clear bathroom remodeling <em>process.</em></h2><p className="mt-6 leading-8 text-[#69645b]">Good planning reduces surprises, keeps decisions organized, and gives every trade a clearer path forward.</p></Reveal><div className="mt-14 grid gap-px bg-[#cfc2af] md:grid-cols-2 xl:grid-cols-4">{steps.map(([number, title, copy]) => <Reveal key={number} className="group bg-[#f8f5ef] p-7 sm:p-9"><span className="font-display text-5xl text-[#bf9a60]">{number}</span><h3 className="mt-8 font-display text-2xl">{title}</h3><p className="mt-3 text-sm leading-7 text-[#69645b]">{copy}</p><ChevronRight className="mt-7 text-[#9a743e] transition-transform group-hover:translate-x-2" /></Reveal>)}</div></div>
        </section>

        <section id="faqs" className="section-space scroll-mt-8 bg-[#f8f5ef]">
          <div className="container grid gap-12 lg:grid-cols-[.72fr_1.28fr] lg:gap-24"><Reveal><Eyebrow>Bathroom remodeling FAQs</Eyebrow><h2 className="heading">Helpful answers before you <em>begin.</em></h2><p className="mt-6 leading-8 text-[#69645b]">Still have questions? A free in-home consultation is the simplest way to discuss your bathroom, priorities, and potential scope.</p><a href="tel:+12258103388" className="btn-dark btn-large mt-8"><Phone size={16} /> Call (225) 810-3388</a></Reveal><div className="divide-y divide-[#cec4b6] border-y border-[#cec4b6]">{faqs.map(([question, answer], index) => <details key={question} className="group" open={index === 0}><summary className="flex list-none items-center justify-between gap-5 py-6 font-display text-2xl font-medium marker:hidden"><span>{question}</span><ChevronDown className="shrink-0 text-[#9a743e] transition-transform group-open:rotate-180" size={20} /></summary><p className="max-w-2xl pb-7 pr-8 text-sm leading-7 text-[#69645b]">{answer}</p></details>)}</div></div>
        </section>

        <section id="estimate" className="scroll-mt-8 bg-[#d8b874]">
          <div className="container grid lg:grid-cols-[.88fr_1.12fr]">
            <div className="py-16 pr-0 sm:py-20 lg:pr-16"><Eyebrow>Free bathroom consultation</Eyebrow><h2 className="heading">Let’s plan a bathroom you will be <em>proud of.</em></h2><p className="mt-6 max-w-lg leading-7 text-[#3d382f]">Tell us what you want to change. Start with a practical conversation about your layout, comfort, style, and the best next step.</p><div className="mt-8 space-y-4">{["Save $2,000 on a qualifying complete bathroom remodel", "100% financing available for qualified homeowners*", "Design and material guidance included"].map((item) => <span key={item} className="flex items-center gap-3 text-sm font-bold"><Check size={18} />{item}</span>)}</div><div className="mt-10 flex items-center gap-4 border-t border-black/20 pt-7"><span className="grid size-11 place-items-center bg-[#11110f] text-[#d8b874]"><Phone size={19} /></span><div><p className="text-[.65rem] font-bold uppercase tracking-[.18em]">Prefer to talk?</p><a href="tel:+12258103388" className="mt-1 block font-display text-2xl">(225) 810-3388</a></div></div></div>
            <div id="estimate-contact-form" className="scroll-mt-0 bg-[#11110f] p-7 text-white sm:p-12 lg:p-14">
              <BathroomContactForm onSubmit={submitEstimate} submitting={submitting} idPrefix="bathroom-estimate" />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0e0e0c] py-14 text-white"><div className="container grid gap-12 border-b border-white/12 pb-12 md:grid-cols-2 lg:grid-cols-4"><div className="lg:col-span-2"><Mark /><p className="mt-6 max-w-md text-sm leading-7 text-white/55">Professionally managed bathroom remodeling for Baton Rouge and New Orleans homeowners who value clear communication, thoughtful planning, and careful workmanship.</p></div><div><p className="footer-title">Bathroom Remodeling</p><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><a href="#included">What’s included</a><a href="#process">Our process</a><a href="#bathroom-results">Transformations</a><a href="#faqs">FAQs</a><a href="/sunrooms">Sunrooms</a><a href="/room-additions">Room additions</a><a href="/flooring">Flooring</a><a href="/gallery">Project gallery</a><a href="/financing">Financing</a><a href="/privacy-policy">Privacy Policy</a></div></div><div><p className="footer-title">Contact</p><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><a href="tel:+12258103388">(225) 810-3388</a><span>11636 Industriplex Blvd<br />Baton Rouge, LA 70809</span><a href="#contact-form">Request an estimate</a></div></div></div><div className="container flex flex-col gap-4 pt-7 text-[.66rem] uppercase tracking-[.14em] text-white/35 sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} Regal Remodelers. All rights reserved.</span><span>*Financing subject to credit approval and lender terms.</span></div></footer>
    </div>
  );
}
