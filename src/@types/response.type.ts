import { z } from 'zod';

export const ApiResponseSchema =z.object({
    success: z.boolean(),
    message: z.string(),
  });

export type ApiResponse<T = undefined> = Promise<z.infer<typeof ApiResponseSchema> & {
    data?: T;
}>;