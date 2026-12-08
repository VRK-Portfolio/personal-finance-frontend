import { z } from "zod";

export const loginSchema = z.object({
    email: z.string().min(1, "Email is required").refine((val) => /\S+@\S+\.\S+/.test(val), "Invalid email address"),
    password: z.string().min(1, "Password is required").min(8, "Password must be at least 10 characters"),
});

export type LoginType = z.infer<typeof loginSchema>;
