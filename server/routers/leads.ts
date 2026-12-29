import { TRPCError } from "@trpc/server";
import { leadSubmissionSchema } from "../../shared/leadSubmission";
import { saveLeadSubmission } from "../db";
import { deliverSavedLead } from "../leadDelivery";
import { publicProcedure, router } from "../_core/trpc";

export const leadsRouter = router({
  submit: publicProcedure.input(leadSubmissionSchema).mutation(async ({ input }) => {
    let saved;
    try {
      saved = await saveLeadSubmission(input);
    } catch {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Your request could not be saved. Please try again or call (225) 810-3388.",
      });
    }
    if (saved.created) {
      await deliverSavedLead(saved.lead).catch(() => {
        console.warn(`[Lead delivery] Delivery interrupted for saved lead #${saved.lead.id}; lead retained.`);
      });
    }
    return { success: true, leadId: saved.lead.id, duplicate: !saved.created };
  }),
});
