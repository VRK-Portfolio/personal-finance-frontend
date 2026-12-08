import z from "zod";

export const registerSchema = z.object({
    fullName: z.string().min(1, 'Full Name is required'),
    email: z.string().min(1, 'Email is required').refine((val) => /\S+@\S+\.\S+/.test(val), "Invalid email address"),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm Password must be at least 8 characters')
}).refine((data) => data.password === data.confirmPassword, {
    message: "Password and Confirm Password don't match",
    path: ["confirmPassword"],
});

export type RegisterFormType = z.infer<typeof registerSchema>;