import { useEffect } from "react";
import { ArrowRight, Check, CheckCircle2, Clock3, Home, Phone } from "lucide-react";

const phoneHref = "tel:+12258103388";

function Mark() {
  return (
    <a href="/" className="group inline-flex items-center gap-3" aria-label="Regal Remodelers home">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden border border-[#cba968] bg-black p-0.5 transition-colors group-hover:border-[#ecd39a]">
        <img src="/assets/media/regal-construction-emblem-bw_70e236ef.png" alt="Regal Remodelers logo" className="size-full object-contain" />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[1.55rem] font-semibold tracking-[.08em] text-white">REGAL</span>
        <span className="mt-1 block text-[.56rem] font-bold uppercase tracking-[.34em] text-[#d8b874]">Remodelers</span>
      </span>
    </a>
  );
}

export default function Success() {
  useEffect(() => {
    window.scrollTo(0, 0);

    const gtag = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
    gtag?.("event", "conversion", {
      send_to: "AW-11420410382/F7MQCPvx6vUcEI7E1sUq",
      value: 1.0,
      currency: "USD",
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#11110f] text-white">
      <header className="border-b border-white/10">
        <div className="container flex h-[84px] items-center justify-between">
          <Mark />
          <a href={phoneHref} className="hidden items-center gap-2 text-sm font-semibold transition-colors hover:text-[#d8b874] sm:flex">
            <Phone size={16} /> (225) 810-3388
          </a>
        </div>
      </header>

      <main className="relative isolate overflow-hidden">
        <img
          src="/assets/media/regal-consultation_d034ea60.jpg"
          alt="Regal Remodelers planning a home renovation with homeowners"
          className="absolute inset-0 -z-30 size-full object-cover opacity-25"
        />
        <div className="absolute inset-0 -z-20 bg-[linear-gradient(105deg,rgba(17,17,15,.99)_10%,rgba(17,17,15,.94)_55%,rgba(17,17,15,.76)_100%)]" />
        <div className="absolute inset-0 -z-10 opacity-[.06] [background-image:radial-gradient(#d8b874_1px,transparent_1px)] [background-size:22px_22px]" />

        <section className="container grid min-h-[calc(100vh-84px)] items-center gap-12 py-16 lg:grid-cols-[1.1fr_.9fr] lg:py-24">
          <div className="max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-2 border border-[#d8b874]/35 bg-[#d8b874]/10 px-4 py-2 text-[.68rem] font-extrabold uppercase tracking-[.2em] text-[#ead39e]">
              <CheckCircle2 size={17} /> Request received
            </div>
            <h1 className="font-display text-[clamp(3.7rem,8vw,7.3rem)] font-medium leading-[.88] tracking-[-.045em]">
              Thank you for choosing <em className="font-normal text-[#d8b874]">Regal.</em>
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-white/72 sm:text-lg">
              Your project details are on their way to our remodeling team. We’ll review your request and reach out to discuss your goals, answer questions, and plan the best next step.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href={phoneHref} className="btn-gold btn-large justify-center"><Phone size={17} /> Call (225) 810-3388</a>
              <a href="/" className="btn-outline btn-large justify-center"><Home size={17} /> Return Home</a>
            </div>
          </div>

          <aside className="border border-white/12 bg-[#171714]/95 p-7 shadow-[0_30px_90px_rgba(0,0,0,.35)] backdrop-blur sm:p-10">
            <p className="text-[.68rem] font-extrabold uppercase tracking-[.23em] text-[#d8b874]">What happens next</p>
            <h2 className="mt-4 font-display text-4xl leading-tight">A clear conversation about your project.</h2>
            <div className="mt-8 space-y-0">
              {[
                ["01", "We review your request", "Our team looks over the project type and details you submitted."],
                ["02", "We connect with you", "A Regal team member follows up to learn more and answer questions."],
                ["03", "We plan the next step", "When it is a good fit, we coordinate your consultation and project planning."],
              ].map(([number, title, copy]) => (
                <div key={number} className="grid grid-cols-[auto_1fr] gap-4 border-t border-white/12 py-6 first:border-t-0 first:pt-0">
                  <span className="grid size-10 place-items-center rounded-full bg-[#d8b874] text-xs font-black text-[#11110f]">{number}</span>
                  <div><h3 className="font-display text-2xl">{title}</h3><p className="mt-2 text-sm leading-6 text-white/58">{copy}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-3 border-t border-white/12 pt-6 text-sm text-white/68">
              <Clock3 className="shrink-0 text-[#d8b874]" size={19} /> Need immediate assistance? Call our office directly.
            </div>
          </aside>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#0b0b09] py-9">
        <div className="container flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-bold uppercase tracking-[.14em] text-white/55">
            <a href="/kitchens" className="inline-flex items-center gap-2 transition-colors hover:text-[#d8b874]">Kitchen Remodeling <ArrowRight size={14} /></a>
            <a href="/bathrooms" className="inline-flex items-center gap-2 transition-colors hover:text-[#d8b874]">Bathroom Remodeling <ArrowRight size={14} /></a>
            <a href="/privacy-policy" className="inline-flex items-center transition-colors hover:text-[#d8b874]">Privacy Policy</a>
          </div>
          <span className="flex items-center gap-2 text-xs text-white/40"><Check size={15} className="text-[#d8b874]" /> Your request was submitted securely.</span>
        </div>
      </footer>
    </div>
  );
}
