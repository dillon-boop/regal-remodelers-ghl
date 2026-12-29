import { assertLeadApiConfigured } from "@/lib/exportConfig";
import { useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { submitLeadToHighLevel, type LeadSource } from "@/lib/ghlWebhook";

export function useLeadSubmission() {
  const mutation = trpc.leads.submit.useMutation();
  return useCallback(
    (form: HTMLFormElement, source: LeadSource) => {
      assertLeadApiConfigured();
      return submitLeadToHighLevel(form, source, mutation.mutateAsync);
    },
    [mutation.mutateAsync],
  );
}
