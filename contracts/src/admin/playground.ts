import { z } from "zod";

export const PLAYGROUND_LIMITS = {
	MAX_MESSAGE: 4_000,
} as const;

export const playgroundInputSchema = z.object({
	alias: z.string().min(1).max(128),
	message: z.string().min(1).max(PLAYGROUND_LIMITS.MAX_MESSAGE),
});
export type TPlaygroundInput = z.infer<typeof playgroundInputSchema>;
