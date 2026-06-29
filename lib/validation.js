import { z } from 'zod';

// Flaw #2: validate POST input server-side. name <= 100, text <= 2000, both required.
export const feedbackSchema = z.object({
  name: z.string().trim().min(1, 'name is required').max(100, 'name too long'),
  text: z.string().trim().min(1, 'text is required').max(2000, 'text too long'),
});
