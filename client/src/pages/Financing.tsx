import { ArrowRight, Check, ChevronDown, ClipboardList, Phone, ShieldCheck, WalletCards } from "lucide-react";
import HomeContactForm from "@/components/HomeContactForm";
import { MarketingFooter, MarketingHeader, PageReveal, SectionEyebrow } from "@/components/MarketingLayout";
import { useMarketingInquiry } from "@/hooks/useMarketingInquiry";

// Offer basis: the existing Regal Remodelers website advertises 100% financing
// for qualified homeowners, subject to credit approval and lender terms.
// No lender, APR, repayment term, payment estimate, or approval guarantee is asserted.
const financingFaqs = [
  ["Can I finance the entire remodel?", "100% financing is available for qualified homeowners, subject to credit approval and lender terms. The amount you can finance depends on your project and the lender’s decision. Ask our team about options for your proposed scope."],
  ["What are the interest rate and monthly payments?", "Rates, repayment periods, fees, and monthly payments depend on the lender and the terms you qualify for. Request current information and review the lender’s written disclosures before committing to financing."],
  ["Is financing approval guaranteed?", "No. Financing is subject to credit approval, qualification requirements, and lender terms. A project consultation or remodeling estimate does not guarantee a loan approval."],
  ["Is this form a financing application?", "No. This form requests a conversation with Regal Remodelers about your project and financing options. Do not enter a Social Security number, bank details, or other sensitive financial information here. Any loan application is completed separately with the lender."],
  ["Can I ask about financing before choosing finishes?", "Yes. Start by discussing your priorities and estimated project scope. That gives you a useful starting point for comparing financing options before you finalize your selections."],
  ["What should I review before accepting financing?", "Review the APR, repayment period, monthly payment, fees, total repayment amount, and any early-payoff or promotional conditions in the lender’s written offer. Ask the lender to clarify anything you do not understand."],
];

export default function Financing() {
  const { submitting, submitInquiry } = useMarketingInquiry("Financing Page", "Home Remodeling Financing | Regal Remodelers", "Explore remodeling financing with Regal Remodelers. 100% financing is available for qualified homeowners, subject to credit approval and lender terms.");

  return <div id="top" className="min-h-screen overflow-hidden bg-[#f8f5ef] text-[#1c1c19]">
    <MarketingHeader />
    <main>
      <section className="bg-[#171714] text-white">
        <div className="container grid gap-12 py-16 sm:py-24 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:gap-16">
          <PageReveal><SectionEyebrow light>Remodeling financing</SectionEyebrow><h1 className="font-display text-[clamp(3rem,5.5vw,5.6rem)] font-medium leading-[.98] tracking-[-.035em]">Your vision.<br /><em className="font-normal text-[#d8b874]">A plan to make it possible.</em></h1><p className="mt-7 max-w-xl text-base leading-8 text-white/80 sm:text-lg">Explore financing for the kitchen, bathroom, whole-home renovation, or room addition you have in mind. Start with a clear project plan and a conversation about your options.</p><div className="mt-8 border-l-2 border-[#d8b874] pl-5"><p className="font-display text-3xl text-[#ead39e]">100% financing available*</p><p className="mt-2 max-w-lg text-xs leading-6 text-white/65">*For qualified homeowners. Subject to credit approval and lender terms. Approval and terms are not guaranteed.</p></div><a href="#contact-form" className="btn-gold btn-large mt-9">Get Started <ArrowRight size={17} /></a></PageReveal>
          <div className="relative"><img src="/assets/media/7after_56dee190.webp" alt="Kitchen 07 completed remodeling project" width="900" height="900" fetchPriority="high" className="aspect-[4/4.3] w-full object-cover" /><div className="absolute inset-x-5 bottom-5 bg-[#11110f]/95 p-5 text-white sm:p-7"><p className="text-[.65rem] font-bold uppercase tracking-[.2em] text-[#d8b874]">Start with the possibilities</p><p className="mt-3 font-display text-3xl">A space you love.<br />A plan you understand.</p></div></div>
        </div>
      </section>

      <section className="border-b border-[#ded6ca] bg-white">
        <div className="container grid gap-8 py-12 md:grid-cols-3">
          {[{ icon: WalletCards, title: "Explore your options", text: "Ask about financing availability for your proposed remodeling project." }, { icon: ClipboardList, title: "Plan with clarity", text: "Define your scope and estimate before comparing lending terms." }, { icon: ShieldCheck, title: "Make an informed choice", text: "Review the lender’s written terms and decide what fits your situation." }].map(item => <div key={item.title} className="flex items-start gap-4"><item.icon size={27} strokeWidth={1.5} className="mt-1 shrink-0 text-[#866232]" /><div><h2 className="font-display text-2xl">{item.title}</h2><p className="mt-3 text-sm leading-7 text-[#666158]">{item.text}</p></div></div>)}
        </div>
      </section>

      <section id="financing-consultation" className="section-space bg-[#efe8dc]">
        <div className="container grid items-start gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
          <PageReveal><SectionEyebrow>Start with a conversation</SectionEyebrow><h2 className="heading">A beautiful remodel starts with <em>a clear plan.</em></h2><p className="mt-6 max-w-xl leading-8 text-[#666158]">Tell us what you want to change. We’ll discuss your project priorities, the next steps for an estimate, and your questions about financing.</p><div className="mt-8 space-y-4">{["Kitchen remodeling", "Bathroom remodeling", "Whole-home renovations", "Room additions"].map(item => <span key={item} className="flex items-center gap-3 text-sm font-semibold"><Check size={18} className="shrink-0 text-[#866232]" />{item}</span>)}</div><div className="mt-9 border border-[#cfc4b5] bg-white/50 p-5"><p className="text-sm font-bold">A project inquiry—not a loan application.</p><p className="mt-2 text-sm leading-7 text-[#666158]">Please share only your contact details and project goals. Do not include Social Security numbers, bank information, or credit details. Loan applications and approval are handled separately by the lender.</p></div><div className="mt-8 flex items-center gap-4"><Phone size={24} className="text-[#866232]" /><div><p className="text-[.65rem] font-bold uppercase tracking-[.16em] text-[#666158]">Have questions?</p><a href="tel:+12258103388" className="mt-1 block font-display text-3xl">(225) 810-3388</a></div></div></PageReveal>
          <div id="contact-form" className="min-w-0 scroll-mt-0 rounded-sm bg-[#efe8dc] p-6 text-[#1c1c19] sm:p-9"><HomeContactForm onSubmit={submitInquiry} submitting={submitting} idPrefix="financing-inquiry" compact tone="light" /></div>
        </div>
      </section>

      <section className="section-space bg-white">
        <div className="container"><PageReveal className="max-w-3xl"><SectionEyebrow>The next steps</SectionEyebrow><h2 className="heading">From an idea to <em>an informed decision.</em></h2></PageReveal><div className="mt-12 grid gap-px bg-[#d7cbbc] md:grid-cols-3">
          {[["01", "Define the project", "Share your remodeling goals and discuss the scope for an estimate."], ["02", "Review available terms", "Ask about current financing options and obtain the lender’s written terms."], ["03", "Choose your next step", "Evaluate the total cost and repayment conditions before accepting an offer."]].map(([number, title, text]) => <PageReveal key={number} className="bg-[#f8f5ef] p-7 sm:p-9"><span className="font-display text-5xl text-[#a98247]">{number}</span><h3 className="mt-7 font-display text-3xl">{title}</h3><p className="mt-4 text-sm leading-7 text-[#666158]">{text}</p></PageReveal>)}
        </div></div>
      </section>

      <section id="financing-faqs" className="section-space bg-[#f8f5ef]" aria-labelledby="financing-faq-heading"><div className="container grid items-start gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20"><PageReveal><SectionEyebrow>Good questions. Clear answers.</SectionEyebrow><h2 id="financing-faq-heading" className="heading">Let’s talk <em>financing.</em></h2><p className="mt-6 leading-8 text-[#666158]">Understand the process before you commit. Our team can discuss your project; your lender provides the financing terms and approval decision.</p><a href="#contact-form" className="btn-dark btn-large mt-8">Get Started <ArrowRight size={17} /></a></PageReveal><div>{financingFaqs.map(([question, answer]) => <details key={question} className="group border-b border-[#d7cbbc] py-6"><summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#866232] [&::-webkit-details-marker]:hidden">{question}<ChevronDown size={20} className="shrink-0 text-[#866232] group-open:rotate-180" /></summary><p className="mt-5 text-sm leading-8 text-[#666158]">{answer}</p></details>)}</div></div></section>

      <section className="bg-[#11110f] py-14 text-white"><div className="container flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center"><div><p className="font-display text-3xl sm:text-4xl">Find inspiration for your next chapter.</p><p className="mt-3 text-sm leading-7 text-white/65">Explore real kitchen and bathroom transformations in our project gallery.</p></div><a href="/gallery" className="btn-outline btn-large shrink-0">Explore the Gallery <ArrowRight size={17} /></a></div></section>
    </main>
    <MarketingFooter />
  </div>;
}
