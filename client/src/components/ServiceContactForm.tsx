import FormPrivacyNotice from "./FormPrivacyNotice";
import type { FormEventHandler } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

type ServiceContactFormProps = {
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitting: boolean;
  idPrefix: string;
  compact?: boolean;
  tone?: "dark" | "light";
  projectLabel: string;
  projectOptions: readonly string[];
  detailsPlaceholder: string;
};

export default function ServiceContactForm({
  onSubmit,
  submitting,
  idPrefix,
  compact = false,
  tone = "dark",
  projectLabel,
  projectOptions,
  detailsPlaceholder,
}: ServiceContactFormProps) {
  const light = tone === "light";
  const labelClass = `field-label${light ? " text-[#4f473b]" : ""}`;
  const fieldClass = `field${light ? " border-[#cabca8] bg-white/80 text-[#1c1c19] placeholder:text-[#666158] focus:border-[#9a743e] focus:bg-white" : ""}`;

  return (
    <form onSubmit={onSubmit} aria-labelledby={`${idPrefix}-heading`} aria-busy={submitting}>
      <p className={`text-[.67rem] font-bold uppercase tracking-[.22em] ${light ? "text-[#866232]" : "text-[#d8b874]"}`}>
        Speak with a design consultant
      </p>
      <h3 id={`${idPrefix}-heading`} className="mt-3 font-display text-3xl">
        {compact ? "Get A Free Estimate" : "Ready to explore the possibilities?"}
      </h3>
      <div className={`mt-8 grid gap-5 ${compact ? "" : "sm:grid-cols-2"}`}>
        <label className={labelClass} htmlFor={`${idPrefix}-name`}>
          Name *
          <input id={`${idPrefix}-name`} className={fieldClass} name="name" required maxLength={200} autoComplete="name" placeholder="Your name" />
        </label>
        <label className={labelClass} htmlFor={`${idPrefix}-phone`}>
          Phone number *
          <input id={`${idPrefix}-phone`} className={fieldClass} name="phone" required maxLength={40} type="tel" autoComplete="tel" placeholder="(225) 555-0123" />
        </label>
      </div>
      <label className={`${labelClass} mt-5`} htmlFor={`${idPrefix}-project`}>
        {projectLabel} *
        <select id={`${idPrefix}-project`} className={fieldClass} name="project" required defaultValue="">
          <option value="" disabled>Select your project</option>
          {projectOptions.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </label>
      <label className={`${labelClass} mt-5`} htmlFor={`${idPrefix}-details`}>
        What would you like to change?
        <textarea id={`${idPrefix}-details`} className={`${fieldClass} min-h-28 resize-y`} name="details" maxLength={5000} placeholder={detailsPlaceholder} />
      </label>
      <button className={`${light ? "btn-dark" : "btn-gold"} btn-large mt-6 w-full disabled:cursor-wait disabled:opacity-70`} type="submit" disabled={submitting}>
        {submitting ? <><Loader2 className="animate-spin" size={17} /> Sending...</> : <>Get Started <ArrowRight size={17} /></>}
      </button>
      <FormPrivacyNotice light={light} />
    </form>
  );
}
