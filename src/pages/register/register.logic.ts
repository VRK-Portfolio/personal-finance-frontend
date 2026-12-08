import type { SyntheticEvent } from "react";

export const onSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
};