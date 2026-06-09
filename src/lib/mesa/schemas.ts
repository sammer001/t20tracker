import { z } from "zod";

export const CreateMesaSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const JoinMesaSchema = z.object({
  code: z.string().trim().length(6),
  characterId: z.string().uuid(),
});

export type CreateMesaInput = z.infer<typeof CreateMesaSchema>;
export type JoinMesaInput = z.infer<typeof JoinMesaSchema>;
