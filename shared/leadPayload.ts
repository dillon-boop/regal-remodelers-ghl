export type LeadSource = "Homepage" | "Kitchen Page" | "Bathroom Page" | "Gallery Page" | "Financing Page" | "Sunroom Page" | "Room Addition Page" | "Flooring Page";

export type GhlLeadPayload = {
  name: string;
  full_name: string;
  fullName: string;
  first_name: string;
  firstName: string;
  last_name: string;
  lastName: string;
  phone: string;
  project: {
    type: string;
    details: string;
  };
  project_name: string;
  projectName: string;
  project_type: string;
  projectType: string;
  details: string;
  project_details: string;
  projectDetails: string;
  source: LeadSource;
  lead_source: string;
  leadSource: string;
  page_url: string;
  page_path: string;
  submitted_at: string;
  submission_id: string;
};

type LeadValues = {
  name: string;
  phone: string;
  project: string;
  details: string;
  source: LeadSource;
  pageUrl: string;
  pagePath: string;
  submittedAt: string;
  submissionId: string;
};

export function createGhlLeadPayload(values: LeadValues): GhlLeadPayload {
  const fullName = values.name.trim();
  const projectType = values.project.trim();
  const projectDetails = values.details.trim();
  const [firstName = "", ...remainingName] = fullName.split(/\s+/).filter(Boolean);
  const lastName = remainingName.join(" ");
  const leadSource = `Regal Remodelers Website - ${values.source}`;

  return {
    name: fullName,
    full_name: fullName,
    fullName,
    first_name: firstName,
    firstName,
    last_name: lastName,
    lastName,
    phone: values.phone.trim(),
    project: {
      type: projectType,
      details: projectDetails,
    },
    project_name: projectType,
    projectName: projectType,
    project_type: projectType,
    projectType,
    details: projectDetails,
    project_details: projectDetails,
    projectDetails,
    source: values.source,
    lead_source: leadSource,
    leadSource,
    page_url: values.pageUrl,
    page_path: values.pagePath,
    submitted_at: values.submittedAt,
    submission_id: values.submissionId,
  };
}
