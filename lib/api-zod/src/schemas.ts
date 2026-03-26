import { z } from "zod";

export const CreateEventBody = z.object({
  title: z.string().min(1),
  description: z.string().optional().default(""),
  max_votes_per_citizen: z.number().int().min(1).optional().default(1),
});

export const UpdateEventBody = z.object({
  is_active: z.boolean().optional(),
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  max_votes_per_citizen: z.number().int().min(1).optional(),
});

export const CreateCandidateBody = z.object({
  name: z.string().min(1),
});

export const CastVoteBody = z.object({
  citizen_id: z.string().min(1),
  event_id: z.string().uuid(),
  candidate_id: z.string().uuid(),
});

export const CheckVoteQueryParams = z.object({
  citizen_id: z.string().min(1),
  event_id: z.string().uuid(),
});

export const LookupCitizenQueryParams = z.object({
  citizen_id: z.string().min(1),
});

export const UploadCitizensBody = z.object({
  citizens: z.array(z.object({
    citizen_id: z.string().min(1),
    name: z.string().min(1),
  })),
});

export const AdminLoginBody = z.object({
  password: z.string().min(1),
});
