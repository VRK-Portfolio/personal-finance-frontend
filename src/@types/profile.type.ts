import type z from "zod";
import type { registerSchema } from "./register.type";

export type ProfileType = Omit<z.infer<typeof registerSchema>, "password" | "confirmPassword"> & {
    id: string;
    phoneNumber?: string | null;
};