import { z } from 'zod';

export const ApiResponseSchema = <T extends z.ZodType>(dataSchema?: T) => {
  return z.object({
    success: z.boolean(),
    message: z.string(),
    data: dataSchema ? dataSchema.optional() : z.undefined()
  });
};

export type ApiResponse<T extends z.ZodType = z.ZodUndefined> = Promise<z.infer<ReturnType<typeof ApiResponseSchema<T>>>>;