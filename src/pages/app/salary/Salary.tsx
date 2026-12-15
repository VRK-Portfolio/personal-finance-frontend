import { Button, Description, FieldError, Form, Input, Label, ListBox, Select, TextField } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { PageHeader } from "../../../components/app/page-header/page-header";
import { salaryDefaults, salarySchema, salaryValuesToForm, type SalaryFormValues, type SalaryValues } from "../../../libs/salary-calculator";
import { useSalaryEstimate, useSalaryPreferences, useSaveSalaryPreferences } from "../../../hooks/salary.hook";
import { extractApiErrorMessage } from "../../../libs/api";
import { Shimmer } from "../../../components/app/app-loading/app-loading";

const currency = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);

export function Salary() {
    const preferences = useSalaryPreferences();
    if (preferences.isPending) {
        return <div className="app-page" role="status" aria-busy="true">
            <span className="sr-only">Loading your salary settings</span>
            <Shimmer className="h-10 w-64" /><Shimmer className="h-96 w-full" />
        </div>;
    }
    if (preferences.isError) {
        return <div className="app-page">
            <PageHeader title="In-hand salary" eyebrow="Salary calculator" description="Your personal salary settings could not be loaded." />
            <p role="alert" className="text-danger">{extractApiErrorMessage(preferences.error)}</p>
            <Button variant="secondary" onPress={() => void preferences.refetch()} isDisabled={preferences.isFetching}>Retry</Button>
        </div>;
    }
    return <SalaryCalculator initialValues={preferences.data ? salaryValuesToForm(preferences.data.inputs) : salaryDefaults} />;
}

function SalaryCalculator({ initialValues }: { initialValues: SalaryFormValues }) {
    const { register, control, setValue, trigger, reset, handleSubmit, formState: { errors } } = useForm<SalaryFormValues, unknown, SalaryValues>({
        resolver: zodResolver(salarySchema), defaultValues: initialValues, mode: "onChange",
    });
    const form = useWatch({ control, defaultValue: initialValues });
    const parsed = salarySchema.safeParse(form);
    const estimate = useSalaryEstimate(form, parsed.success);
    const save = useSaveSalaryPreferences();
    const result = estimate.data?.result;
    const comparison = estimate.data?.comparison;
    const numberField = (name: Exclude<keyof SalaryFormValues, "regime" | "age" | "bonusMode" | "incentiveFrequency" | "pfMode" | "professionalTaxMode">, label: string, hint?: string) => (
        <TextField isRequired isInvalid={!!errors[name]} className="min-w-0">
            <Label htmlFor={`salary-${name}`}>{label}</Label>
            <Input id={`salary-${name}`} type="text" inputMode="decimal" {...register(name)} value={form[name] ?? salaryDefaults[name]} />
            {hint && <Description>{hint}</Description>}
            <FieldError>{errors[name]?.message}</FieldError>
        </TextField>
    );
    return (
        <div className="app-page">
            <PageHeader title="In-hand salary" eyebrow="Salary calculator" description="Estimate salary and annual incentive plan (AIP) take-home pay. India · FY 2026–27." />
            <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <Form validationBehavior="aria" onSubmit={handleSubmit(values => save.mutate(values))} className="app-panel flex flex-col gap-5">
                    <div>
                        <h2 className="app-panel-title">Salary details</h2>
                        <p className="app-panel-description">Enter annual salary &amp; allowances, not CTC or total target cash. Exclude employer PF, gratuity, stock grants and AIP. Total Base Pay on a compensation statement is not necessarily the basic + DA wage basis for PF.</p>
                    </div>
                    {numberField("gross", "Annual salary & allowances (₹)", "Use Total Salary & Allowances, excluding AIP. Total Target Cash is calculated below, not entered here.")}
                    <Select value={form.regime} onChange={value => { if (value === "new" || value === "old") setValue("regime", value, { shouldValidate: true }); }}>
                        <Label>Tax regime</Label>
                        <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                        <Select.Popover><ListBox>
                            <ListBox.Item id="new" textValue="New regime">New regime (default)<ListBox.ItemIndicator /></ListBox.Item>
                            <ListBox.Item id="old" textValue="Old regime">Old regime<ListBox.ItemIndicator /></ListBox.Item>
                        </ListBox></Select.Popover>
                    </Select>
                    <Select value={form.age} onChange={value => { if (value === "under60" || value === "60to79" || value === "80plus") setValue("age", value, { shouldValidate: true }); }}>
                        <Label>Age during the tax year</Label>
                        <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                        <Select.Popover><ListBox>
                            <ListBox.Item id="under60" textValue="Under 60">Under 60<ListBox.ItemIndicator /></ListBox.Item>
                            <ListBox.Item id="60to79" textValue="60–79">60–79<ListBox.ItemIndicator /></ListBox.Item>
                            <ListBox.Item id="80plus" textValue="80 or above">80 or above<ListBox.ItemIndicator /></ListBox.Item>
                        </ListBox></Select.Popover>
                        <Description>Used for old-regime tax slabs and Karnataka professional-tax exemption at age 60.</Description>
                    </Select>
                    {(form.pfMode === "basic" || form.pfMode === "capped") && numberField("basicMonthly", "Monthly basic salary + DA (₹)", "Enter your actual PF wage basis. PF defaults to 12%; no basic-to-gross ratio is assumed. Zero means no PF deduction.")}
                    <details className="border-t border-gray-100 pt-4 dark:border-gray-800">
                        <summary className="cursor-pointer py-2 text-sm font-semibold">AIP &amp; payroll deductions</summary>
                        <div className="mt-4 grid gap-5 sm:grid-cols-2">
                            <Select value={form.bonusMode} onChange={value => {
                                if (value !== "amount" && value !== "percentage") return;
                                const gross = salarySchema.shape.gross.safeParse(form.gross);
                                const input = salarySchema.shape.bonus.safeParse(form.bonus);
                                if (gross.success && input.success) {
                                    const bonus = form.bonusMode === "percentage" ? gross.data * input.data / 100 : input.data;
                                    setValue("bonus", String(Math.round((value === "amount" ? bonus : bonus / gross.data * 100) * 100) / 100));
                                }
                                setValue("bonusMode", value);
                                void trigger(["bonus", "bonusMode", "otherExemptions"]);
                            }}>
                                <Label>AIP target input</Label>
                                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                <Select.Popover><ListBox>
                                    <ListBox.Item id="amount" textValue="Annual amount">Annual amount (₹)<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="percentage" textValue="Percentage of annual salary">Percentage of annual salary (%)<ListBox.ItemIndicator /></ListBox.Item>
                                </ListBox></Select.Popover>
                            </Select>
                            {numberField("bonus", form.bonusMode === "percentage" ? "Annual AIP target (%)" : "Annual AIP target (₹)", "Full-year target, added to salary. Percentage assumes Total Base Pay equals Salary & Allowances; if they differ, enter the AIP amount calculated from Total Base Pay.")}
                            <Select value={form.incentiveFrequency} onChange={value => { if (value === "annual" || value === "quarterly") setValue("incentiveFrequency", value, { shouldValidate: true }); }}>
                                <Label>Incentive payout frequency</Label>
                                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                <Select.Popover><ListBox>
                                    <ListBox.Item id="annual" textValue="Annual">Annual (one payout)<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="quarterly" textValue="Quarterly">Quarterly (four payouts)<ListBox.ItemIndicator /></ListBox.Item>
                                </ListBox></Select.Popover>
                                <Description>Always enter the full annual incentive above. Quarterly assumes four equal payouts within the same tax year.</Description>
                            </Select>
                            {result && <p className="app-panel-description sm:col-span-2">Annual AIP target: {currency(result.bonus)}{parsed.success && parsed.data.gross > 0 ? ` (${(result.bonus / parsed.data.gross * 100).toFixed(2)}% of annual salary)` : ""}. Assumes 100% target achievement, without effective-date proration.</p>}
                            {numberField("esppPercent", "ESPP contribution (%)", "Applied to gross salary only, excluding bonus. No income-tax deduction.")}
                            <Select value={form.pfMode} onChange={value => { if (value === "basic" || value === "capped" || value === "actual" || value === "none") setValue("pfMode", value, { shouldValidate: true }); }}>
                                <Label>Employee PF calculation</Label>
                                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                <Select.Popover><ListBox>
                                    <ListBox.Item id="basic" textValue="12% of basic + DA">12% of basic + DA<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="capped" textValue="12% with ₹15,000 wage cap">12% with ₹15,000 wage cap<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="actual" textValue="Actual payslip amount">Actual payslip amount<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="none" textValue="Not an EPF member">Not an EPF member<ListBox.ItemIndicator /></ListBox.Item>
                                </ListBox></Select.Popover>
                                <Description>Default assumes a covered employee contributing on full basic + DA. Choose your employer's wage basis; employer PF is excluded.</Description>
                            </Select>
                            {form.pfMode === "actual" && numberField("pfMonthly", "Monthly employee PF / EPF (₹)", "Use for voluntary PF, different contribution rates or your actual payslip.")}
                            <Select value={form.professionalTaxMode} onChange={value => { if (value === "karnataka" || value === "actual") setValue("professionalTaxMode", value, { shouldValidate: true }); }}>
                                <Label>Professional tax</Label>
                                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                <Select.Popover><ListBox>
                                    <ListBox.Item id="karnataka" textValue="Karnataka (automatic)">Karnataka (automatic)<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="actual" textValue="Actual annual amount">Actual annual amount<ListBox.ItemIndicator /></ListBox.Item>
                                </ListBox></Select.Popover>
                                <Description>Monthly gross ≥ ₹25,000: ₹200 for 11 months + ₹300 in February = ₹2,500/year. Below the threshold or age 60+: ₹0.</Description>
                            </Select>
                            {form.professionalTaxMode === "actual" && numberField("professionalTax", "Annual professional tax (₹)", "Override for exemptions, partial-year employment or bonus-month threshold changes. Maximum ₹2,500.")}
                            {result && <p className="app-panel-description sm:col-span-2">Employee PF: {currency(result.pfMonthly)}/month. Professional tax: {currency(result.professionalTax)}/year. Automatic PT assumes unchanged fixed pay across all 12 months; use actual amounts for other exemptions or bonus-only threshold crossings.</p>}
                            {numberField("insuranceMonthly", "Monthly payroll insurance (₹)", "Reduces cash pay; tax benefits are not automatic.")}
                            {numberField("otherMonthly", "Other monthly deductions (₹)", "Payroll deductions only; not personal spending.")}
                        </div>
                    </details>
                    {form.regime === "old" && <details className="border-t border-gray-100 pt-4 dark:border-gray-800">
                        <summary className="cursor-pointer py-2 text-sm font-semibold">Old-regime tax exemptions</summary>
                        <div className="mt-4 flex flex-col gap-5">
                            {numberField("hraExemption", "Approved annual HRA exemption (₹)", "Eligible exempt amount, not total HRA or rent paid.")}
                            {numberField("other80C", "Other eligible annual 80C investments (₹)", "Exclude employee PF: it is included automatically. Combined deduction capped at ₹1.5 lakh.")}
                            {numberField("otherExemptions", "Other approved annual tax deductions (₹)", "Eligible 80D, additional NPS, home-loan interest, etc. Apply each legal limit first. Exclude HRA, PF, 80C, professional tax and standard deduction. These are not deducted again from cash pay.")}
                        </div>
                    </details>}
                    {!parsed.success && form.gross !== "" && <p role="alert" className="text-sm text-danger">{parsed.error.issues[0].message} Check the expandable sections for any invalid amounts.</p>}
                    {save.isError && <p role="alert" className="text-sm text-danger">{extractApiErrorMessage(save.error)}</p>}
                    {save.isSuccess && parsed.success && JSON.stringify(save.variables) === JSON.stringify(parsed.data) && <p role="status" className="app-notice">Your current salary settings are saved.</p>}
                    <div className="app-form-actions">
                        <Button variant="secondary" onPress={() => { reset(salaryDefaults); save.reset(); }}>Reset</Button>
                        <Button type="submit" variant="primary" isDisabled={!parsed.success || save.isPending}>{save.isPending ? "Saving..." : "Save settings"}</Button>
                    </div>
                    <p className="app-panel-description">Estimates are calculated by the server as you type. Save stores settings privately for your account, not your workspace. Reset clears this form without deleting saved settings.</p>
                </Form>
                <section className="app-panel" aria-labelledby="salary-result-heading">
                    <h2 id="salary-result-heading" className="app-panel-title">Estimated take-home pay</h2>
                    {estimate.isError && <div className="mt-5 flex flex-col items-start gap-3">
                        <p role="alert" className="text-sm text-danger">{extractApiErrorMessage(estimate.error)}</p>
                        <Button variant="secondary" isDisabled={estimate.isFetching} onPress={() => void estimate.refetch()}>Retry calculation</Button>
                    </div>}
                    {!result ? <div className="mt-5">
                        {estimate.isCalculating ? <div role="status" aria-busy="true"><span className="sr-only">Calculating salary estimate</span><Shimmer className="h-32 w-full" /></div>
                            : !estimate.isError && <p role="status" className="app-panel-description">{form.gross === "" ? "Enter your annual salary to see your estimate." : "Correct the salary details to see an estimate."}</p>}
                    </div> : <>
                        <dl className="mt-5">
                            {([
                                ["Annual salary & allowances", parsed.success ? parsed.data.gross : 0],
                                ["Annual AIP target", result.bonus],
                                ["Total target cash (incl. AIP)", result.gross],
                            ] as const).map(([label, value]) => <div key={label} className="app-list-row flex justify-between gap-3 text-sm"><dt>{label}</dt><dd className="shrink-0 font-medium">{currency(value)}</dd></div>)}
                        </dl>
                        <div role="status" aria-live="polite" className="my-5 rounded-xl bg-blue-50 p-5 dark:bg-blue-950/30">
                            <p className="app-eyebrow">Regular monthly in-hand</p>
                            <p className="break-words text-3xl font-semibold tracking-tight">{currency(result.monthlyTakeHome)}</p>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Excludes incentive. Tax on fixed salary is spread over 12 months; extra tax on incentive is deducted from incentive payouts below.</p>
                        </div>
                        {result.bonus > 0 && <section aria-labelledby="incentive-result-heading" className="mb-5 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                            <h3 id="incentive-result-heading" className="app-eyebrow">Annual incentive plan</h3>
                            <div role="status" aria-live="polite">
                                <p className="text-sm text-gray-500 dark:text-gray-400">{form.incentiveFrequency === "quarterly" ? "In-hand per quarter" : "In-hand annual payout"}</p>
                                <p className="mt-1 break-words text-2xl font-semibold">{currency(result.incentiveNetPerPayout)}</p>
                            </div>
                            <dl className="mt-4">
                                {([
                                    ["Gross per payout", result.incentiveGrossPerPayout],
                                    ["Estimated tax per payout", result.incentiveTaxPerPayout],
                                    ["Annual incentive after tax", result.annualNetIncentive],
                                ] as const).map(([label, value]) => <div key={label} className="app-list-row flex justify-between gap-3 text-sm"><dt>{label}</dt><dd className="shrink-0 font-medium">{currency(value)}</dd></div>)}
                            </dl>
                            <p className="app-panel-description">Incentive tax = annual income tax with incentive ({currency(result.incomeTax)}) minus tax on fixed salary alone ({currency(result.fixedIncomeTax)}). Includes cess, rebates and marginal relief. Changing payout frequency does not change annual tax.</p>
                            <p className="app-panel-description">Quarterly estimates split gross incentive and extra tax equally across four payouts; rounding may adjust the final payout. Actual TDS may be collected differently by payroll. No additional PF or ESPP is applied to incentives in this estimate.</p>
                            {result.annualNetIncentive < 0 && <p role="alert" className="mt-3 text-sm text-danger">The incentive increases tax by more than its amount, for example through loss of the old-regime rebate. The negative amount is the estimated net annual impact; payroll may recover extra tax from regular salary.</p>}
                        </section>}
                        {(form.pfMode === "basic" || form.pfMode === "capped") && parsed.success && parsed.data.basicMonthly === 0 && <p className="app-notice mb-4">PF is currently zero. Enter your monthly basic salary + DA for the 12% deduction, or choose your actual PF / non-member option.</p>}
                        {result.monthlyTakeHome < 0 && <p role="alert" className="mb-4 text-sm text-danger">Deductions exceed regular salary. Review your contributions and amounts.</p>}
                        <dl className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-5 dark:border-gray-800">
                            <div><dt className="text-xs text-gray-500">Annual in-hand</dt><dd className="mt-1 break-words font-semibold">{currency(result.annualTakeHome)}</dd></div>
                            <div><dt className="text-xs text-gray-500">Monthly average, with AIP</dt><dd className="mt-1 break-words font-semibold">{currency(result.averageMonthlyTakeHome)}</dd></div>
                        </dl>
                        <h3 className="mt-5 text-sm font-semibold">Annual breakdown</h3>
                        <dl>
                            {([
                                ["Total target cash (incl. AIP)", result.gross],
                                ["AIP target (included in target cash)", result.bonus],
                                ["Income tax, including cess", result.incomeTax],
                                ["Tax on fixed salary alone", result.fixedIncomeTax],
                                ["Extra tax on incentive", result.incentiveIncomeTax],
                                ["Employee PF / EPF", result.pf],
                                ["ESPP contribution", result.espp],
                                ["Professional tax", result.professionalTax],
                                ["Payroll insurance", result.insurance],
                                ["Other payroll deductions", result.other],
                                ["Total deductions", result.deductions],
                            ] as const).map(([label, value]) => <div key={label} className="app-list-row flex justify-between gap-3 text-sm"><dt>{label}</dt><dd className="shrink-0 font-medium">{currency(value)}</dd></div>)}
                        </dl>
                        <details className="mt-4">
                            <summary className="cursor-pointer py-2 text-sm font-semibold">How income tax is calculated</summary>
                            <dl>{([
                                ["Standard deduction", result.standardDeduction], ["80C deduction, including PF", result.deduction80C],
                                ["Other exemptions / deductions", result.exemptions], ["Taxable income", result.taxableIncome],
                                ["Slab tax", result.baseTax], ["Resident rebate", result.rebate], ["Rebate marginal relief", result.rebateRelief],
                                ["Surcharge", result.surcharge], ["Surcharge marginal relief", result.surchargeRelief], ["Health & education cess (4%)", result.cess],
                            ] as const).map(([label, value]) => <div key={label} className="app-list-row flex justify-between gap-3 text-xs"><dt>{label}</dt><dd className="shrink-0">{currency(value)}</dd></div>)}</dl>
                            <p className="app-panel-description">Taxable income and final tax are rounded to the nearest ₹10.</p>
                        </details>
                        {comparison && <p className="app-notice mt-5">With the same entered details, the {form.regime === "new" ? "old" : "new"} regime gives {currency(comparison.monthlyTakeHome)} regular monthly in-hand. Switch regimes to enter or review old-regime exemptions.</p>}
                    </>}
                </section>
            </div>
            <p className="app-notice">Estimate for resident salaried individuals with salary income only. Uses FY 2026–27 rules, standard deductions, rebates, marginal relief, surcharge and 4% cess. ESPP discounts, stock sales, capital gains, other income and employer NPS deductions are not modeled. Bonus timing and actual employer TDS may change individual payslips. Verify deductions with payroll; this is not tax advice. <a className="underline" href="https://wm.incometaxindia.gov.in/w/%E2%80%8Btax-rates-2" target="_blank" rel="noreferrer">Official tax rates</a>.</p>
        </div>
    );
}
