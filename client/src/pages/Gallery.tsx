import { ArrowRight, Check, Phone } from "lucide-react";
import HomeContactForm from "@/components/HomeContactForm";
import ProjectGallery from "@/components/ProjectGallery";
import { GoogleRating, MarketingFooter, MarketingHeader, PageReveal, SectionEyebrow } from "@/components/MarketingLayout";
import { useMarketingInquiry } from "@/hooks/useMarketingInquiry";

export default function Gallery() {
  const { submitting, submitInquiry } = useMarketingInquiry("Gallery Page", "Remodeling Project Gallery | Regal Remodelers", "Explore real kitchen and bathroom before-and-after transformations by Regal Remodelers in Baton Rouge and New Orleans.");

  return <div id="top" className="min-h-screen overflow-hidden bg-[#f8f5ef] text-[#1c1c19]">
    <MarketingHeader />
    <main>
      <section className="relative isolate overflow-hidden bg-[#151512] text-white">
        <img src="/assets/media/7after_56dee190.webp" alt="Kitchen 07 after remodeling" className="absolute inset-0 -z-20 size-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,10,8,.93)_0%,rgba(10,10,8,.72)_48%,rgba(10,10,8,.3)_100%)]" />
        <div className="container py-20 sm:py-28 lg:py-32"><PageReveal className="max-w-[780px]">
          <GoogleRating />
          <h1 className="mt-8 font-display text-[clamp(3rem,5.5vw,5.6rem)] font-medium leading-[.98] tracking-[-.035em]">Real homes.<br /><em className="font-normal text-[#d8b874]">Remarkable transformations.</em></h1>
          <p className="mt-7 max-w-[580px] text-base leading-8 text-white/80 sm:text-lg">See what a thoughtfully planned remodel can make possible. Explore our kitchen and bathroom projects, then compare where each space started with where it is today.</p>
          <div className="mt-9"><a href="#contact-form" className="btn-gold btn-large">Get Started on Your Remodel <ArrowRight size={17} /></a></div>
          <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/20 pt-6 text-xs font-semibold text-white/80">{["Real project photography", "Kitchen & bathroom transformations", "Free project consultation"].map(item => <span key={item} className="flex items-center gap-2"><Check size={15} className="shrink-0 text-[#d8b874]" />{item}</span>)}</div>
        </PageReveal></div>
      </section>

      <section id="projects" className="section-space bg-[#efe8dc]" aria-labelledby="gallery-heading">
        <div className="container">
          <PageReveal className="mb-12 grid items-end gap-7 lg:grid-cols-[1.1fr_.9fr]"><div><SectionEyebrow>Our project gallery</SectionEyebrow><h2 id="gallery-heading" className="heading">Find inspiration for <em>your home.</em></h2></div><p className="max-w-xl leading-8 text-[#666158] lg:justify-self-end">Choose kitchens or bathrooms to narrow your view. Open any project for a full-size, interactive before-and-after comparison.</p></PageReveal>
          <ProjectGallery />
        </div>
      </section>

      <section id="gallery-consultation" className="section-space bg-white">
        <div className="container grid items-start gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
          <PageReveal><SectionEyebrow>Your home could be next</SectionEyebrow><h2 className="heading">Like what you see?<br />Let’s plan <em>your transformation.</em></h2><p className="mt-6 max-w-xl leading-8 text-[#666158]">Tell us which spaces you want to change and what matters most. Our team can help you explore the layout, finishes, and next steps for your own remodel.</p><div className="mt-8 space-y-4">{["Kitchen and bathroom remodeling", "Whole-home renovations and room additions", "Clear scope, selections, and project planning"].map(item => <span key={item} className="flex items-start gap-3 text-sm font-semibold"><Check size={18} className="mt-0.5 shrink-0 text-[#866232]" />{item}</span>)}</div><div className="mt-9 flex items-center gap-4 border-t border-[#d7cbbc] pt-7"><Phone size={24} className="text-[#866232]" /><div><p className="text-[.65rem] font-bold uppercase tracking-[.16em] text-[#666158]">Prefer to talk?</p><a href="tel:+12258103388" className="mt-1 block font-display text-3xl">(225) 810-3388</a></div></div><a href="/financing" className="mt-8 inline-flex items-center gap-2 border-b border-[#b38b4f] pb-1 text-xs font-bold uppercase tracking-[.14em] text-[#866232]">Explore financing options <ArrowRight size={15} /></a></PageReveal>
          <div id="contact-form" className="min-w-0 scroll-mt-0 rounded-sm bg-[#efe8dc] p-6 text-[#1c1c19] sm:p-9"><HomeContactForm onSubmit={submitInquiry} submitting={submitting} idPrefix="gallery-inquiry" compact tone="light" /></div>
        </div>
      </section>
    </main>
    <MarketingFooter />
  </div>;
}
