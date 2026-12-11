export const toNumberOrNull = (val: number | string): number | null => {
    if (val === "" || val === null || val === undefined) return null;
    const num = Number(val);
    return Number.isNaN(num) ? null : num;
};
