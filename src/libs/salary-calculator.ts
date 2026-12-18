import { z } from "zod";

const amount = z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Enter a non-negative amount with up to two decimal places.")
    .transform(Number).pipe(z.number().finite().max(1_000_000_000, "Enter an amount no greater than 1 billion."));

export const salarySchema = z.object({
    gross: amount.pipe(z.number().positive("Enter your annual gross salary.")),
    bonus: amount,
    bonusMode: z.enum(["amount", "percentage"]),
    incentiveFrequency: z.enum(["annual", "quarterly"]),
    monthlyTaxMode: z.enum(["estimated", "actual"]).default("estimated"),
    monthlyTds: amount.default(0),
    esppPercent: amount.pipe(z.number().max(100, "ESPP cannot exceed 100%.")),
    basicMonthly: amount,
    pfMode: z.enum(["basic", "capped", "actual", "none"]),
    pfMonthly: amount,
    professionalTaxMode: z.enum(["karnataka", "actual"]),
    professionalTax: amount.pipe(z.number().max(2500, "Annual professional tax cannot exceed 2,500.")),
    insuranceMonthly: amount,
    otherMonthly: amount,
    hraExemption: amount,
    other80C: amount,
    otherExemptions: amount,
    regime: z.enum(["new", "old"]),
    age: z.enum(["under60", "60to79", "80plus"]),
}).superRefine((values, context) => {
    if (values.bonusMode === "percentage" && values.bonus > 100) {
        context.addIssue({ code: "custom", path: ["bonus"], message: "Variable pay percentage cannot exceed 100%." });
    }
    if ((values.pfMode === "basic" || values.pfMode === "capped") && values.basicMonthly * 12 > values.gross) {
        context.addIssue({ code: "custom", path: ["basicMonthly"], message: "Monthly basic salary + DA cannot exceed monthly gross salary." });
    }
    if (values.hraExemption > values.gross) {
        context.addIssue({ code: "custom", path: ["hraExemption"], message: "HRA exemption cannot exceed annual gross salary." });
    }
    if (values.hraExemption + values.otherExemptions > values.gross + variablePay(values)) {
        context.addIssue({ code: "custom", path: ["otherExemptions"], message: "Salary exemptions cannot exceed total gross pay." });
    }
});

export type SalaryFormValues = z.input<typeof salarySchema>;
export type SalaryValues = z.output<typeof salarySchema>;
export type TaxRegime = SalaryValues["regime"];

export const salaryDefaults: SalaryFormValues = {
    gross: "", bonus: "0", bonusMode: "amount", incentiveFrequency: "annual", esppPercent: "0", basicMonthly: "0",
    pfMode: "basic", pfMonthly: "0", professionalTaxMode: "karnataka", professionalTax: "0",
    insuranceMonthly: "0", otherMonthly: "0", hraExemption: "0", other80C: "0",
    otherExemptions: "0", regime: "new", age: "under60", monthlyTaxMode: "estimated", monthlyTds: "0",
};

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function variablePay(values: Pick<SalaryValues, "gross" | "bonus" | "bonusMode">) {
    return values.bonusMode === "percentage" ? money(values.gross * values.bonus / 100) : values.bonus;
}

const resultAmount = z.number().finite();
export const salaryTaxSlabSchema = z.object({
    lowerBound: resultAmount.nonnegative(),
    upperBound: resultAmount.nonnegative().nullable(),
    rate: resultAmount.min(0).max(100),
    amount: resultAmount.nonnegative(),
    tax: resultAmount.nonnegative(),
    afterTax: resultAmount.nonnegative(),
});

export const salaryResultSchema = z.object({
    standardDeduction: resultAmount, deduction80C: resultAmount, exemptions: resultAmount,
    taxableIncome: resultAmount, baseTax: resultAmount, rebate: resultAmount, rebateRelief: resultAmount,
    surcharge: resultAmount, surchargeRelief: resultAmount, cess: resultAmount, incomeTax: resultAmount,
    gross: resultAmount, bonus: resultAmount, pfMonthly: resultAmount, professionalTax: resultAmount,
    fixedIncomeTax: resultAmount, incentiveIncomeTax: resultAmount, annualNetIncentive: resultAmount,
    incentiveGrossPerPayout: resultAmount, incentiveTaxPerPayout: resultAmount, incentiveNetPerPayout: resultAmount,
    espp: resultAmount, pf: resultAmount, insurance: resultAmount, other: resultAmount,
    deductions: resultAmount, annualTakeHome: resultAmount, monthlyTds: resultAmount, monthlyTakeHome: resultAmount, averageMonthlyTakeHome: resultAmount,
    slabs: z.array(salaryTaxSlabSchema).min(1),
});

export const salaryEstimateSchema = z.object({
    financialYear: z.literal("2026-27"),
    currency: z.literal("INR"),
    result: salaryResultSchema,
    comparison: salaryResultSchema,
});

export const salaryPreferencesSchema = z.object({
    financialYear: z.literal("2026-27"),
    inputs: z.record(z.string(), z.union([z.string(), z.number().finite()]))
        .transform(inputs => Object.fromEntries(Object.entries(inputs).map(([key, value]) => [key, String(value)])))
        .pipe(salarySchema),
    updatedAt: z.iso.datetime(),
});

export type SalaryEstimate = z.output<typeof salaryEstimateSchema>;
export type SalaryPreferences = z.output<typeof salaryPreferencesSchema>;

export function salaryValuesToForm(values: SalaryValues): SalaryFormValues {
    return {
        ...values,
        gross: String(values.gross), bonus: String(values.bonus), esppPercent: String(values.esppPercent),
        basicMonthly: String(values.basicMonthly), pfMonthly: String(values.pfMonthly),
        professionalTax: String(values.professionalTax), insuranceMonthly: String(values.insuranceMonthly),
        otherMonthly: String(values.otherMonthly), hraExemption: String(values.hraExemption),
        other80C: String(values.other80C), otherExemptions: String(values.otherExemptions),
        monthlyTds: String(values.monthlyTds),
    };
}
