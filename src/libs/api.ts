import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_URL;

export const extractApiErrorMessage = (error: unknown) => {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || error.message;
    }
    return "An unknown error occurred";
}