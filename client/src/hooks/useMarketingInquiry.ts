import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { type LeadSource } from "@/lib/ghlWebhook";
import { useLeadSubmission } from "./useLeadSubmission";
import { useMobileContactJump } from "./useMobileContactJump";

export function useMarketingInquiry(source: LeadSource, _title: string, _description: string) {
  const [submitting, setSubmitting] = useState(false);
  const submitLeadToHighLevel = useLeadSubmission();
  useMobileContactJump("contact-form");

  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [_title, _description]);

  async function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    setSubmitting(true);
    try {
      await submitLeadToHighLevel(form, source);
      form.reset();
      window.location.assign("/success");
    } catch (error) {
      toast.error("We could not send your request.", { description: error instanceof Error ? error.message : "Please call (225) 810-3388." });
    } finally {
      setSubmitting(false);
    }
  }

  return { submitting, submitInquiry };
}
