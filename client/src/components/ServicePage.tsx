import { ArrowRight, Check, ChevronDown, ChevronRight, CircleDollarSign, Hammer, Lightbulb, Phone, Ruler, ShieldCheck } from "lucide-react";
import { GoogleRating, MarketingFooter, MarketingHeader, PageReveal, SectionEyebrow } from "./MarketingLayout";
import ServiceContactForm from "./ServiceContactForm";
import { useMarketingInquiry } from "@/hooks/useMarketingInquiry";
import type { ServicePageConfig } from "@/lib/servicePageTypes";

const mapUrl = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d5041.703253970992!2d-91.0527388!3d30.384958399999995!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8626bbececb7614f%3A0x4f800e435defd3f4!2sRegal%20Remodelers!5e1!3m2!1sen!2sus!4v1792007719139!5m2!1sen!2sus";
const inclusionIcons = [Ruler, Hammer, Lightbulb, ShieldCheck, Check, CircleDollarSign];
const planningBenefits = ["A clearly defined project scope", "Materials and details reviewed before work begins", "Coordinated construction and installation", "Consistent communication through the final walkthrough"];

export default function ServicePage({ config }: { config: ServicePageConfig }) {
  const { submitting, submitInquiry } = useMarketingInquiry(config.source, config.title, config.description);
  const formProps = {
    onSubmit: submitInquiry,
    submitting,
    projectLabel: config.projectLabel,
    projectOptions: config.projectOptions,
    detailsPlaceholder: config.detailsPlaceholder,
  };

  return (
    <div id="top" className="min-h-screen overflow-hidden bg-[#f8f5ef] text-[#1c1c19]">
      <MarketingHeader />
      <main>
        <section className="relative isolate min-h-[720px] overflow-hidden bg-[#151512] text-white lg:min-h-[770px]">
          <img src={config.image} alt={config.imageAlt} className="absolute inset-0 -z-20 size-full object-cover object-[62%_center]" fetchPriority="high" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,8,7,.94)_0%,rgba(8,8,7,.73)_45%,rgba(8,8,7,.15)_78%)]" />
          <div className="container flex min-h-[720px] items-center py-20 lg:min-h-[770px]">
            <PageReveal className="max-w-[760px]">
              <div className="mb-6"><GoogleRating /></div>
              <h1 className="font-display text-[clamp(2.75rem,5.5vw,5.6rem)] font-medium leading-[.98] tracking-[-.035em]">{config.headline} <em className="font-normal text-[#d8b874]">{config.headlineAccent}</em></h1>
              <p className="mt-7 max-w-[590px] text-base leading-8 text-white/78 sm:text-lg">{config.heroCopy}</p>
              <a href="#contact-form" className="btn-gold btn-large mt-9">Get A Free Estimate <ArrowRight size={17} /></a>
              <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/20 pt-6 text-xs font-semibold text-white/75">
                {["Free in-home estimate", "Licensed & Insured", "100% financing available", "Full warranty"].map(item => <span key={item} className="flex items-center gap-2"><Check className="shrink-0 text-[#d8b874]" size={15} />{item}</span>)}
              </div>
            </PageReveal>
          </div>
        </section>

        <section id={`${config.slug}-possibilities`} className="section-space scroll-mt-8 bg-[#efe8dc]">
          <div className="container">
            <PageReveal className="max-w-3xl"><SectionEyebrow>{config.introEyebrow}</SectionEyebrow><h2 className="heading">{config.introHeading} <em>{config.introAccent}</em></h2><p className="mt-6 max-w-2xl leading-8 text-[#666158]">{config.introCopy}</p></PageReveal>
            <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
              <figure className="min-w-0">
                <div className="aspect-square overflow-hidden rounded-sm border border-[#d7cbbc]"><img src={config.image} alt={config.imageAlt} className="size-full object-cover" loading="lazy" /></div>
              </figure>
              <div id="contact-form" className="min-w-0 scroll-mt-0 rounded-sm bg-[#efe8dc] p-6 text-[#1c1c19] sm:p-8">
                <ServiceContactForm {...formProps} idPrefix={`${config.slug}-first`} compact tone="light" />
              </div>
            </div>
          </div>
        </section>

        <section id={`${config.slug}-reviews`} className="section-space scroll-mt-8 overflow-hidden bg-white" aria-labelledby={`${config.slug}-reviews-heading`}>
          <div className="container">
            <PageReveal className="max-w-3xl"><SectionEyebrow>Google Reviews</SectionEyebrow><h2 id={`${config.slug}-reviews-heading`} className="heading">What our <em>homeowners say.</em></h2></PageReveal>
            <div className="mt-10 rounded-sm bg-white p-3 shadow-[0_24px_60px_rgba(48,39,25,.08)] sm:p-6"><div className="elfsight-app-59a64b4a-f16f-4b19-97ec-3e3d0136c6e4" data-elfsight-app-lazy /></div>
            <div className="mt-10 grid items-stretch gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
              <div className="flex min-w-0 flex-col">
                <h3 className="mb-5 font-display text-2xl font-medium leading-tight text-[#1c1c19] sm:text-3xl">Locally owned in Baton Rouge for over 45 years</h3>
                <div className="relative min-h-[320px] min-w-0 flex-1 overflow-hidden rounded-sm border border-[#d7cbbc] bg-white sm:min-h-[450px]">
                  <iframe src={mapUrl} title="Regal Remodelers location in Baton Rouge" width="600" height="450" className="absolute inset-0 block size-full" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
                </div>
              </div>
              <div id="map-contact-form" className="min-w-0 scroll-mt-0 rounded-sm bg-white p-6 text-[#1c1c19] sm:p-8"><ServiceContactForm {...formProps} idPrefix={`${config.slug}-map`} compact tone="light" /></div>
            </div>
          </div>
        </section>

        <section id="included" className="section-space scroll-mt-8 bg-[#f8f5ef]">
          <div className="container">
            <PageReveal className="grid items-end gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-20"><div><SectionEyebrow>{config.serviceName} planning</SectionEyebrow><h2 className="heading">{config.inclusionsHeading} <em>{config.inclusionsAccent}</em></h2></div><p className="max-w-2xl border-l border-[#b38b4f]/60 pl-6 leading-8 text-[#666158]">{config.inclusionsCopy}</p></PageReveal>
            <div className="mt-14 grid gap-px bg-[#d7cdbc] sm:grid-cols-2 lg:grid-cols-3">
              {config.inclusions.map((item, index) => { const Icon = inclusionIcons[index % inclusionIcons.length]; return <PageReveal key={item.title} className="bg-white p-7 sm:p-9"><Icon className="text-[#9a743e]" size={28} strokeWidth={1.5} /><h3 className="mt-7 font-display text-3xl">{item.title}</h3><p className="mt-3 text-sm leading-7 text-[#69645b]">{item.copy}</p><span className="mt-8 block h-px w-10 bg-[#d8b874]" /></PageReveal>; })}
            </div>
          </div>
        </section>

        <section className="section-space bg-[#171714] text-white">
          <div className="container grid gap-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-24">
            <PageReveal><SectionEyebrow light>Why homeowners choose Regal</SectionEyebrow><h2 className="heading text-white">A better result begins with a <em>better-managed project.</em></h2><p className="mt-6 max-w-xl leading-8 text-white/65">Your home, priorities, and budget guide the plan. Regal brings the decisions and construction details together so you know what is included and what comes next.</p><a href="#contact-form" className="btn-gold btn-large mt-9">Get Started <ArrowRight size={17} /></a></PageReveal>
            <PageReveal className="flex flex-col justify-center"><div className="grid gap-4">{planningBenefits.map(item => <div key={item} className="flex items-center gap-3 border-t border-white/15 pt-4 text-sm text-white/82"><Check className="shrink-0 text-[#d8b874]" size={18} />{item}</div>)}</div><p className="mt-8 text-sm leading-7 text-white/60">See examples of our kitchen and bathroom remodeling work in the <a href="/gallery" className="font-semibold text-[#ead39e] underline underline-offset-4">project gallery</a>.</p></PageReveal>
          </div>
        </section>

        <section id="process" className="section-space scroll-mt-8 bg-[#efe8dc]">
          <div className="container">
            <PageReveal className="max-w-3xl"><SectionEyebrow>From first conversation to final details</SectionEyebrow><h2 className="heading">Your project. <em>A clear process.</em></h2><p className="mt-6 leading-8 text-[#69645b]">Start with your goals, review the details, and move forward with an agreed plan.</p></PageReveal>
            <div className="mt-14 grid gap-px bg-[#cfc2af] md:grid-cols-2 xl:grid-cols-4">{config.steps.map((step, index) => <PageReveal key={step.title} className="group bg-[#f8f5ef] p-7 sm:p-9"><span className="font-display text-5xl text-[#bf9a60]">{String(index + 1).padStart(2, "0")}</span><h3 className="mt-8 font-display text-2xl">{step.title}</h3><p className="mt-3 text-sm leading-7 text-[#69645b]">{step.copy}</p><ChevronRight className="mt-7 text-[#9a743e] transition-transform group-hover:translate-x-2" /></PageReveal>)}</div>
          </div>
        </section>

        <section id="faqs" className="section-space scroll-mt-8 bg-[#f8f5ef]">
          <div className="container grid gap-12 lg:grid-cols-[.72fr_1.28fr] lg:gap-24">
            <PageReveal><SectionEyebrow>{config.serviceName} FAQs</SectionEyebrow><h2 className="heading">Helpful answers before you <em>begin.</em></h2><p className="mt-6 leading-8 text-[#69645b]">Have a question about your home? A free in-home estimate is the simplest way to discuss possibilities and define the next step.</p><a href="tel:+12258103388" className="btn-dark btn-large mt-8"><Phone size={16} />Call (225) 810-3388</a></PageReveal>
            <div className="divide-y divide-[#cec4b6] border-y border-[#cec4b6]">{config.faqs.map((faq, index) => <details key={faq.question} className="group" open={index === 0}><summary className="flex list-none items-center justify-between gap-5 py-6 font-display text-2xl font-medium marker:hidden"><span>{faq.question}</span><ChevronDown className="shrink-0 text-[#9a743e] transition-transform group-open:rotate-180" size={20} /></summary><p className="max-w-2xl pb-7 pr-8 text-sm leading-7 text-[#69645b]">{faq.answer}</p></details>)}</div>
          </div>
        </section>

        <section id="estimate" className="scroll-mt-8 bg-[#d8b874]">
          <div className="container grid lg:grid-cols-[.88fr_1.12fr]">
            <div className="py-16 pr-0 sm:py-20 lg:pr-16"><SectionEyebrow>Free in-home estimate</SectionEyebrow><h2 className="heading">{config.estimateHeading} <em>{config.estimateAccent}</em></h2><p className="mt-6 max-w-lg leading-7 text-[#3d382f]">{config.estimateCopy}</p><div className="mt-8 space-y-4">{["A plan built around your home and priorities", "Design and material guidance", "100% financing available for qualified homeowners*"].map(item => <span key={item} className="flex items-center gap-3 text-sm font-bold"><Check className="shrink-0" size={18} />{item}</span>)}</div><p className="mt-5 text-xs leading-6 text-[#3d382f]">*Subject to credit approval and lender terms. Approval and terms are not guaranteed. <a href="/financing" className="underline underline-offset-4">Financing details</a>.</p><div className="mt-10 flex items-center gap-4 border-t border-black/20 pt-7"><span className="grid size-11 shrink-0 place-items-center bg-[#11110f] text-[#d8b874]"><Phone size={19} /></span><div><p className="text-[.65rem] font-bold uppercase tracking-[.18em]">Prefer to talk?</p><a href="tel:+12258103388" className="mt-1 block font-display text-2xl">(225) 810-3388</a></div></div></div>
            <div id="estimate-contact-form" className="scroll-mt-0 bg-[#11110f] p-7 text-white sm:p-12 lg:p-14"><ServiceContactForm {...formProps} idPrefix={`${config.slug}-estimate`} /></div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
