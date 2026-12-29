import { z } from "zod";

export const leadSubmissionSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(200),
  phone: z.string().trim().min(7, "Please enter your phone number.").max(40)
    .refine(value => value.replace(/\D/g, "").length >= 7, "Please enter a valid phone number."),
  projectType: z.string().trim().min(1, "Please select your project.").max(200),
  details: z.string().trim().max(5000).default(""),
  source: z.enum(["Homepage", "Kitchen Page", "Bathroom Page", "Gallery Page", "Financing Page", "Sunroom Page", "Room Addition Page", "Flooring Page"]),
  pageUrl: z.string().url().max(2048),
  pagePath: z.enum(["/", "/kitchens", "/bathrooms", "/gallery", "/financing", "/sunrooms", "/room-additions", "/flooring"]),
  submissionId: z.string().uuid(),
});

export type LeadSubmissionInput = z.infer<typeof leadSubmissionSchema>;
