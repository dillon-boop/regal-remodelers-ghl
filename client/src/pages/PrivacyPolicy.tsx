import { useEffect, type ReactNode } from "react";
import { ArrowLeft, ArrowUp, Phone, ShieldCheck } from "lucide-react";
import { MarketingHeader, MarketingFooter, SectionEyebrow } from "@/components/MarketingLayout";

const sections = [
  ["scope", "About this policy"],
  ["information", "Information we collect"],
  ["use", "How we use information"],
  ["sharing", "Service providers & sharing"],
  ["cookies", "Cookies & advertising"],
  ["choices", "Your choices & requests"],
  ["retention", "Storage & retention"],
  ["security", "Data security"],
  ["children", "Children’s privacy"],
  ["updates", "Policy updates"],
  ["contact", "Contact Regal Remodelers"],
] as const;

function PolicySection({ id, number, title, children }: { id: string; number: number; title: string; children: ReactNode }) {
  return <section id={`privacy-${id}`} aria-labelledby={`privacy-${id}-heading`} className="scroll-mt-8 border-t border-[#d9cebd] py-8 first:border-t-0 first:pt-0 sm:py-10">
    <div className="mb-5 flex items-start gap-4"><span className="pt-1.5 text-xs font-bold tracking-[.14em] text-[#866232]">{String(number).padStart(2, "0")}</span><h2 id={`privacy-${id}-heading`} className="font-display text-3xl leading-tight text-[#1c1c19] sm:text-4xl">{title}</h2></div>
    <div className="space-y-4 text-sm leading-7 text-[#57534c] sm:text-base sm:leading-8 [&_a]:rounded-sm [&_a]:text-[#75552b] [&_a]:underline [&_a]:decoration-[#b99a68] [&_a]:underline-offset-4 [&_a]:hover:text-[#1c1c19] [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-offset-4 [&_a]:focus-visible:outline-[#866232] [&_strong]:font-semibold [&_strong]:text-[#343027] [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>
  </section>;
}

export default function PrivacyPolicy() {
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return <div id="top" className="min-h-screen bg-[#f8f5ef] text-[#1c1c19]">
    <MarketingHeader />
    <main>
      <section className="border-b border-[#d8b874]/20 bg-[#11110f] py-14 text-white sm:py-20">
        <div className="container grid gap-8 lg:grid-cols-[1.4fr_.6fr] lg:items-end">
          <div><SectionEyebrow light>Privacy & transparency</SectionEyebrow><h1 className="font-display text-[clamp(3.4rem,7vw,6rem)] font-medium leading-[.98] tracking-[-.035em]">Privacy <em className="font-normal text-[#d8b874]">Policy</em></h1><p className="mt-6 max-w-2xl text-base leading-8 text-white/75">How we handle the information you share when you explore a remodel or contact our team.</p></div>
          <div className="border-l border-[#d8b874]/35 pl-6"><span className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#ead39e]"><ShieldCheck size={17} /> Regal Remodelers</span><p className="text-sm leading-7 text-white/70">Effective and last updated<br /><time dateTime="2026-10-14" className="font-semibold text-white">October 14, 2026</time></p></div>
        </div>
      </section>
      <div className="container grid items-start gap-10 py-12 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-16 lg:py-16">
        <aside className="lg:sticky lg:top-8">
          <nav aria-label="Privacy policy contents" className="border border-[#d9cebd] bg-white p-6">
            <p className="mb-5 text-xs font-bold uppercase tracking-[.18em] text-[#866232]">In this policy</p>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">{sections.map(([id, title], index) => <li key={id}><a href={`#privacy-${id}`} className="inline-flex min-h-8 items-baseline gap-3 text-sm leading-6 text-[#57534c] transition-colors hover:text-[#75552b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#866232]"><span className="text-[.65rem] font-bold text-[#866232]">{String(index + 1).padStart(2, "0")}</span>{title}</a></li>)}</ol>
          </nav>
          <a href="/" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#75552b] hover:text-[#1c1c19]"><ArrowLeft size={16} /> Back to home</a>
        </aside>
        <article className="min-w-0 max-w-[850px]" aria-label="Regal Remodelers privacy policy">
          <PolicySection id="scope" number={1} title="About this policy">
            <p>This Privacy Policy explains how Regal Remodelers ("Regal," "we," "us," or "our") collects, uses, and shares information through this website, including its remodeling, gallery, financing, and contact pages. It also explains how to contact us about your information.</p>
            <p>Regal Remodelers serves homeowners in Baton Rouge, New Orleans, and surrounding Louisiana communities. This policy covers our website practices, not the independent practices of third-party websites or lenders you may choose to visit.</p>
          </PolicySection>
          <PolicySection id="information" number={2} title="Information we collect">
            <ul><li><strong>Information you provide:</strong> your name, phone number, selected project type, and any optional project details entered into a consultation or estimate form. We may also receive information you choose to share when you contact us directly.</li><li><strong>Submission records:</strong> the source page and page URL, a submission identifier, submission time, and status information used to track receipt and delivery of your inquiry.</li><li><strong>Technical and usage information:</strong> our hosting, analytics, advertising, and embedded-service providers may receive your IP address, browser and device information, visited page URLs, referral information, and interactions with the site. Some providers use cookies or similar technologies.</li></ul>
            <p>Please do not include Social Security numbers, payment-card details, bank-account information, passwords, or other sensitive information in the project-details field. The financing form is a <strong>project inquiry, not a loan application</strong>; this website does not request credit-application information. A lender’s separate privacy notice applies if you later apply directly with that lender.</p>
          </PolicySection>
          <PolicySection id="use" number={3} title="How we use information">
            <p>We use inquiry information to respond to your request, understand your remodeling goals, discuss estimates or consultations, follow up about your project, and maintain inquiry records. We also use submission identifiers and delivery status to prevent duplicate processing and check that requests reach our team.</p>
            <p>We use AI-assisted processing through our application service to turn your selected project type and project description into a short project-summary phrase for personalized follow-up. The phrase is saved with your inquiry and in our customer-management system. We do not include the separate name or phone-number fields in the AI request. This summary does not approve financing, commit to project pricing, or make a decision about your eligibility for services.</p>
            <p>Technical information helps operate and maintain the website, diagnose issues, understand website activity, protect against misuse, and measure advertising performance. Our Google Ads conversion tag records a lead-conversion event when the success page loads. Telephone-link clicks are also reported as click-to-call conversions; a click does not confirm that a call connected or was completed.</p>
          </PolicySection>
          <PolicySection id="sharing" number={4} title="Service providers & sharing">
            <p>Your submitted inquiry is stored in the website’s application database, sent to our HighLevel/LeadConnector customer-management system, and included in a Manus project-owner notification so our team can follow up. These services process inquiry information to support our website and business operations.</p>
            <ul><li><strong>Manus:</strong> website hosting, application storage, analytics infrastructure, and project-owner notifications. See <a href="https://manus.im/privacy" target="_blank" rel="noopener noreferrer">Manus privacy information</a>.</li><li><strong>HighLevel / LeadConnector:</strong> receiving and organizing consultation requests. See <a href="https://www.gohighlevel.com/privacy-policy" target="_blank" rel="noopener noreferrer">HighLevel privacy information</a>.</li><li><strong>Google:</strong> Google Ads, conversion measurement, the embedded location map, and website fonts. See <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google’s Privacy Policy</a>.</li><li><strong>Elfsight:</strong> displaying the Google Reviews showcase. Its widget may receive technical information and use a cookie to manage view counts. See <a href="https://elfsight.com/privacy-policy/" target="_blank" rel="noopener noreferrer">Elfsight’s Privacy Policy</a>.</li></ul>
            <p>Regal remains responsible for the inquiry information we collect; provider privacy information does not replace this notice. Providers may also process technical information for their own service-related purposes. We may disclose information when required by law, to respond to lawful requests, or to protect rights, safety, and the security of our services.</p>
          </PolicySection>
          <PolicySection id="cookies" number={5} title="Cookies & advertising">
            <p>This website loads a Google advertising tag and uses conversion tracking. Google may receive visited page URLs and IP addresses, set or read cookies, and use other identifiers to measure advertising and, depending on your settings and its policies, personalize advertising. Learn <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses information from sites that use its services</a>.</p>
            <p>Google Maps, Elfsight Reviews, and other site services may also use cookies, browser storage, or technical information to deliver their features. Browser storage may be used for authentication when an authorized site owner signs in.</p>
            <p>Control cookies through your browser settings, and manage Google ad personalization through <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer">My Ad Center</a>. Blocking cookies or third-party content may affect maps, reviews, or other features, and does not necessarily stop all information collection. This policy page itself does not disable tracking or change your browser preferences.</p>
          </PolicySection>
          <PolicySection id="choices" number={6} title="Your choices & requests">
            <p>You can choose not to submit a form, limit the optional details you provide, or call our office instead. If you have submitted an inquiry, you may contact us to request access to, correction of, or deletion of your information, or ask about applicable advertising or sharing opt-out rights. Rights and exceptions depend on the laws that apply to your request.</p>
            <p>We may need to verify your identity before acting on a request. Some information may need to be retained for existing projects, legal requirements, security, or recordkeeping.</p>
            <p>If you no longer want project follow-up or marketing communications, tell our team using the contact details below. If you receive text messages from Regal Remodelers, you can reply STOP to opt out or contact us directly. Message and data rates may apply. Submitting a project inquiry is not a separate consent to unrelated promotional text messages.</p>
          </PolicySection>
          <PolicySection id="retention" number={7} title="Storage & retention">
            <p>Website inquiry records are stored in our application database and customer-management system. Copies are also included in project-owner alerts. Records may be kept for inquiry follow-up, project administration, business recordkeeping, and legal obligations.</p>
            <p>No fixed automatic deletion period is currently configured for website inquiry records. Contact us to ask about an existing record or request deletion, subject to applicable requirements and exceptions. Service providers may have separate retention practices for technical data and backups.</p>
          </PolicySection>
          <PolicySection id="security" number={8} title="Data security">
            <p>Website forms transmit information using HTTPS, and we rely on our hosting and customer-management services to store and process submissions. No internet transmission or storage system can be guaranteed completely secure. Avoid providing sensitive information that is not needed to discuss your remodeling project.</p>
          </PolicySection>
          <PolicySection id="children" number={9} title="Children’s privacy">
            <p>Our services are directed to adult homeowners, not children under 13. If you believe a child has submitted personal information to this website, contact us so we can review and address it.</p>
          </PolicySection>
          <PolicySection id="updates" number={10} title="Policy updates">
            <p>We may update this policy to reflect changes in the website, our practices, or applicable requirements. Updates will appear on this page with a revised last-updated date. Please review it when providing information to us.</p>
          </PolicySection>
          <PolicySection id="contact" number={11} title="Contact Regal Remodelers">
            <p>For questions about this policy or a privacy request, contact our office by telephone or mail. Please identify your request as a privacy matter and provide enough information for us to locate the relevant inquiry without sending sensitive documents unnecessarily.</p>
            <address className="not-italic"><strong>Regal Remodelers</strong><br />11636 Industriplex Blvd<br />Baton Rouge, LA 70809<br /><a href="tel:+12258103388">(225) 810-3388</a></address>
          </PolicySection>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#d9cebd] pt-8"><a href="tel:+12258103388" className="btn-dark"><Phone size={16} /> Contact our office</a><a href="#top" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#75552b]">Back to top <ArrowUp size={16} /></a></div>
        </article>
      </div>
    </main>
    <MarketingFooter inquiryHref="/#contact-form" />
  </div>;
}
