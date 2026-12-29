export type LeadScreeningDecision = {
  status: "allowed" | "blocked";
  reason: "spam" | "job_seeker" | null;
  evidence: string | null;
};

type ScreeningInput = { details: string; projectType: string };

const JOB_SEEKER_PATTERNS = [
  /\b(?:are you|is regal|is your (?:company|team)|is the company) (?:currently )?hiring\b/i,
  /\b(?:i(?: am|'m)|we(?: are|'re)) (?:currently )?(?:looking|searching) for (?:a |an |any )?(?:job|work|employment|employment opportunities|position|vacancy)\b/i,
  /\b(?:i |we )?(?:would like|want|wish|hope|am trying|am looking) to (?:apply for (?:a |an |the )?(?:job|position|employment)|work for (?:you|regal|your company)|join your team|join regal)\b/i,
  /\b(?:applying|application) for (?:a |an |the |your )?(?:job|position|employment|vacancy)\b/i,
  /\b(?:i(?: am|'m)|we(?: are|'re)) (?:interested in|seeking) (?:a |an |the )?(?:job|position|employment|work opportunity)\b/i,
  /\b(?:do you have|are there) (?:any )?(?:job openings|open positions|employment opportunities|vacancies)\b/i,
  /\b(?:please )?(?:find|see|review) (?:my |our |the )?(?:attached )?(?:resume|curriculum vitae|cv)\b/i,
  /\b(?:my |our )?(?:resume|curriculum vitae|cv) (?:is )?(?:attached|enclosed)\b/i,
  /\b(?:i(?: am|'m)|we(?: are|'re)) (?:a |an )?(?:subcontractor|carpenter|painter|installer|electrician|plumber|tile installer)[^.!?;]{0,70}\b(?:looking for work|seeking work|available for work|want to work|need work)\b/i,
  /\b(?:can|could) i (?:apply for (?:a |an |the )?(?:job|position)|send (?:you )?my resume|work for you|join your team)\b/i,
  /^\s*(?:job application|employment application|looking for (?:a )?job|need (?:a )?job|busco trabajo|estoy buscando trabajo|solicitud de empleo)\b/i,
];

const SPAM_PATTERNS = [
  /\b(?:we|i) (?:offer|provide|sell|speciali[sz]e in)[^.!?;]{0,80}\b(?:seo|backlinks|link building|lead generation|digital marketing|website (?:design|development)|web design|guest posts?|social media management)\b/i,
  /\b(?:we|i) can (?:help|improve|boost|increase|grow)[^.!?;]{0,80}\b(?:google rankings|search rankings|website traffic|your seo|your business leads|your online presence)\b/i,
  /\b(?:buy|purchase|selling|for sale|offering)[^.!?;]{0,35}\b(?:backlinks|guest posts?|email lists|contact lists|seo services|leads package)\b/i,
  /\b(?:guaranteed|earn|make)[^.!?;]{0,40}\b(?:crypto profits|bitcoin profits|investment returns|forex profits)\b/i,
  /\b(?:you(?: have|'ve) won|claim your prize|lottery winner|inheritance funds|nigerian prince|send (?:me|us) your (?:password|bank details))\b/i,
  /\b(?:guest post|backlink|link exchange) (?:opportunity|offer|proposal|request)\b/i,
];

// Protect clearly expressed customer requests even if they also mention a job,
// hiring a tradesperson, or a secondary employment question. Low-information
// inquiries, unusual names, foreign languages, and descriptions with URLs are
// never blocked solely for those traits.
const CUSTOMER_REQUEST = /\b(?:i|we|my (?:wife|husband|partner)|our family)\s+(?:(?:am|'m|are|'re)\s+)?(?:also\s+)?(?:need|want|would like|plan to|are planning|am planning|looking to|looking for)\b[^.!?;]{0,140}\b(?:remodel|renovat|bathroom|kitchen|shower|bathtub|room addition|home addition|new cabinets|countertops|flooring|add (?:a |an )?(?:room|bedroom|office)|build (?:a |an )?addition)/i;
const DIRECT_REQUEST = /(?:^|[.!?;]\s*)(?:please\s+)?(?:need|want|looking for|can (?:you|regal)|could (?:you|regal)|do (?:you|regal))[^.!?;]{0,90}\b(?:quote|estimate|consultation|remodel|renovat|replace (?:my|our)|install (?:my|our)|build (?:my|our)|add (?:a |an )?(?:bedroom|room|office))/i;

function nonNegatedMatch(pattern: RegExp, text: string): string | null {
  const match = pattern.exec(text);
  if (!match) return null;
  const prefix = text.slice(Math.max(0, match.index - 35), match.index);
  if (/\b(?:not|never|no|isn't|aren't|don't|do not)\s+(?:a\s+|currently\s+)?$/i.test(prefix)) return null;
  if (/\b(?:not|don't|do not)\b[^.!?;]{0,25}/i.test(match[0])) return null;
  return match[0];
}

export function screenLead(input: ScreeningInput): LeadScreeningDecision {
  const text = input.details.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
  const allowed: LeadScreeningDecision = { status: "allowed", reason: null, evidence: null };
  if (!text || CUSTOMER_REQUEST.test(text) || DIRECT_REQUEST.test(text)) return allowed;
  // Job type is not evidence by itself: spam submissions often select a valid
  // dropdown option, while genuine homeowners may choose the wrong option.
  for (const pattern of JOB_SEEKER_PATTERNS) {
    const evidence = nonNegatedMatch(pattern, text);
    if (evidence) return { status: "blocked", reason: "job_seeker", evidence: evidence.slice(0, 240) };
  }
  for (const pattern of SPAM_PATTERNS) {
    const evidence = nonNegatedMatch(pattern, text);
    if (evidence) return { status: "blocked", reason: "spam", evidence: evidence.slice(0, 240) };
  }
  return allowed;
}
