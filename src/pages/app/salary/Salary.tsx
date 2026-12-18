import { Button, Description, FieldError, Form, Input, Label, ListBox, Select, TextField } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Wallet } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { PageHeader } from "../../../components/app/page-header/page-header";
import { salaryDefaults, salarySchema, salaryValuesToForm, type SalaryFormValues, type SalaryValues } from "../../../libs/salary-calculator";
import { useSalaryEstimate, useSalaryPreferences, useSaveSalaryPreferences } from "../../../hooks/salary.hook";
import { extractApiErrorMessage } from "../../../libs/api";
import { Shimmer } from "../../../components/app/app-loading/app-loading";
import "./salary.css";

const currency = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value === 0 ? 0 : value);

function AmountRows({ rows }: { rows: readonly (readonly [string, number])[] }) {
    return <dl className="salary-amounts">{rows.map(([label, value]) => <div key={label}>
        <dt>{label}</dt><dd>{currency(value)}</dd>
    </div>)}</dl>;
}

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
    const actualMonthlyTax = form.monthlyTaxMode === "actual";
    const monthlyGross = result ? (result.gross - result.bonus) / 12 : 0;
    const numberField = (name: Exclude<keyof SalaryFormValues, "regime" | "age" | "bonusMode" | "incentiveFrequency" | "pfMode" | "professionalTaxMode" | "monthlyTaxMode">, label: string, hint?: string) => (
        <TextField isRequired isInvalid={!!errors[name]} className="min-w-0">
            <Label htmlFor={`salary-${name}`}>{label}</Label>
            <Input id={`salary-${name}`} type="text" inputMode="decimal" autoComplete="off" {...register(name)} value={form[name] ?? salaryDefaults[name]} />
            {hint && <Description>{hint}</Description>}
            <FieldError>{errors[name]?.message}</FieldError>
        </TextField>
    );
    return <div className="app-page salary-page">
        <PageHeader title="In-hand salary" eyebrow="India · FY 2026–27" description="Know what reaches your bank account each month." />
        <div className="salary-layout">
            <Form validationBehavior="aria" onSubmit={handleSubmit(values => save.mutate(values))} className="app-panel salary-inputs">
                <section aria-labelledby="salary-input-heading" className="salary-input-section">
                    <div className="salary-section-heading"><span aria-hidden="true">1</span><h2 id="salary-input-heading">Start with your salary</h2></div>
                    {numberField("gross", "Annual fixed gross (₹ / year)", "Before deductions. Exclude bonus, employer PF & gratuity. This is not your taxable income.")}
                    <fieldset className="salary-tax-choice">
                        <legend>How should we work out monthly tax?</legend>
                        <div>
                            <label>
                                <input type="radio" value="estimated" checked={!actualMonthlyTax} {...register("monthlyTaxMode")} />
                                <span><strong>Estimate my tax</strong><small>Use the selected tax regime.</small></span>
                            </label>
                            <label>
                                <input type="radio" value="actual" checked={actualMonthlyTax} {...register("monthlyTaxMode")} />
                                <span><strong>Use payslip TDS</strong><small>Match this month's tax deduction.</small></span>
                            </label>
                        </div>
                    </fieldset>
                    {actualMonthlyTax && numberField("monthlyTds", "Monthly payslip TDS (₹ / month)", "Enter total income tax withheld, including cess. We won't add cess again.")}
                </section>

                <section aria-labelledby="salary-deductions-heading" className="salary-input-section">
                    <div className="salary-section-heading"><span aria-hidden="true">2</span><h2 id="salary-deductions-heading">Add your deductions</h2></div>
                    <Select value={form.pfMode} onChange={value => { if (value === "basic" || value === "capped" || value === "actual" || value === "none") setValue("pfMode", value, { shouldValidate: true }); }}>
                        <Label>Employee PF / EPF</Label>
                        <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                        <Select.Popover><ListBox>
                            <ListBox.Item id="actual" textValue="Actual payslip amount">Actual payslip amount<ListBox.ItemIndicator /></ListBox.Item>
                            <ListBox.Item id="basic" textValue="12% of basic + DA">12% of basic + DA<ListBox.ItemIndicator /></ListBox.Item>
                            <ListBox.Item id="capped" textValue="12% with ₹15,000 wage cap">12% with ₹15,000 wage cap<ListBox.ItemIndicator /></ListBox.Item>
                            <ListBox.Item id="none" textValue="Not an EPF member">Not an EPF member<ListBox.ItemIndicator /></ListBox.Item>
                        </ListBox></Select.Popover>
                        <Description>Use your actual employee contribution if you know it. Exclude employer PF.</Description>
                    </Select>
                    <div className="salary-field-grid">
                        {form.pfMode === "actual" && numberField("pfMonthly", "Employee PF (₹ / month)")}
                        {(form.pfMode === "basic" || form.pfMode === "capped") && numberField("basicMonthly", "Basic + DA (₹ / month)", "PF wage basis, not total base pay.")}
                        {numberField("esppPercent", "ESPP contribution (%)", "Leave at 0 if you don't contribute.")}
                    </div>
                    <details className="salary-disclosure salary-disclosure--inline" open={!!(errors.professionalTax || errors.insuranceMonthly || errors.otherMonthly) || undefined}>
                        <summary><span><strong>Professional tax &amp; other deductions</strong><small>State tax, insurance &amp; payroll adjustments</small></span><ChevronDown size={16} aria-hidden="true" /></summary>
                        <div className="salary-disclosure-content">
                            <Select value={form.professionalTaxMode} onChange={value => { if (value === "karnataka" || value === "actual") setValue("professionalTaxMode", value, { shouldValidate: true }); }}>
                                <Label>Professional tax</Label>
                                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                <Select.Popover><ListBox>
                                    <ListBox.Item id="karnataka" textValue="Karnataka · automatic">Karnataka · automatic<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="actual" textValue="Enter annual amount">Enter annual amount<ListBox.ItemIndicator /></ListBox.Item>
                                </ListBox></Select.Popover>
                                <Description>Karnataka rules apply by default. Override for another state, exemptions or a partial year.</Description>
                            </Select>
                            {form.professionalTaxMode === "actual" && numberField("professionalTax", "Professional tax (₹ / year)", "Annual total, up to ₹2,500.")}
                            <div className="salary-field-grid">
                                {numberField("insuranceMonthly", "Insurance (₹ / month)", "Deducted through payroll only.")}
                                {numberField("otherMonthly", "Other deductions (₹ / month)", "Do not include PF, TDS or personal spending.")}
                            </div>
                        </div>
                    </details>
                </section>

                <div className="salary-optional-heading">Optional details</div>
                <details className="salary-disclosure salary-disclosure--inline" open={!!errors.bonus || undefined}>
                    <summary><span><strong>Bonus / annual incentive (AIP)</strong><small>Kept separate from monthly salary</small></span><ChevronDown size={16} aria-hidden="true" /></summary>
                    <div className="salary-disclosure-content">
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
                            <Label>Bonus input</Label>
                            <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                            <Select.Popover><ListBox>
                                <ListBox.Item id="amount" textValue="Annual amount">Annual amount (₹)<ListBox.ItemIndicator /></ListBox.Item>
                                <ListBox.Item id="percentage" textValue="Percentage of fixed salary">Percentage of fixed salary (%)<ListBox.ItemIndicator /></ListBox.Item>
                            </ListBox></Select.Popover>
                        </Select>
                        {numberField("bonus", form.bonusMode === "percentage" ? "Annual bonus target (%)" : "Annual bonus target (₹)", "Full annual target, not one quarterly payout. Assumes 100% achievement.")}
                        <Select value={form.incentiveFrequency} onChange={value => { if (value === "annual" || value === "quarterly") setValue("incentiveFrequency", value, { shouldValidate: true }); }}>
                            <Label>Payout frequency</Label>
                            <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                            <Select.Popover><ListBox>
                                <ListBox.Item id="annual" textValue="Once a year">Once a year<ListBox.ItemIndicator /></ListBox.Item>
                                <ListBox.Item id="quarterly" textValue="Quarterly · four equal payouts">Quarterly · four equal payouts<ListBox.ItemIndicator /></ListBox.Item>
                            </ListBox></Select.Popover>
                        </Select>
                        <p className="app-panel-description">Percentage uses annual fixed gross. If your AIP is based on a different Total Base Pay, calculate that annual target and enter it as an amount. No effective-date proration is applied.</p>
                    </div>
                </details>
                <details className="salary-disclosure salary-disclosure--inline" open={!!(errors.hraExemption || errors.other80C || errors.otherExemptions) || undefined}>
                    <summary><span><strong>Tax settings &amp; exemptions</strong><small>{form.regime === "old" ? "Old regime" : "New regime"} · {form.age === "under60" ? "Under 60" : form.age === "60to79" ? "Age 60–79" : "Age 80+"}</small></span><ChevronDown size={16} aria-hidden="true" /></summary>
                    <div className="salary-disclosure-content">
                        <div className="salary-field-grid">
                            <Select value={form.regime} onChange={value => { if (value === "new" || value === "old") setValue("regime", value, { shouldValidate: true }); }}>
                                <Label>Tax regime</Label>
                                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                <Select.Popover><ListBox>
                                    <ListBox.Item id="new" textValue="New regime">New regime<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="old" textValue="Old regime">Old regime<ListBox.ItemIndicator /></ListBox.Item>
                                </ListBox></Select.Popover>
                            </Select>
                            <Select value={form.age} onChange={value => { if (value === "under60" || value === "60to79" || value === "80plus") setValue("age", value, { shouldValidate: true }); }}>
                                <Label>Age during tax year</Label>
                                <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
                                <Select.Popover><ListBox>
                                    <ListBox.Item id="under60" textValue="Under 60">Under 60<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="60to79" textValue="60–79">60–79<ListBox.ItemIndicator /></ListBox.Item>
                                    <ListBox.Item id="80plus" textValue="80 or above">80 or above<ListBox.ItemIndicator /></ListBox.Item>
                                </ListBox></Select.Popover>
                            </Select>
                        </div>
                        <p className="app-panel-description">{actualMonthlyTax ? "These settings affect annual estimates, not the payslip TDS you enter. " : ""}Age also determines Karnataka's professional-tax exemption.</p>
                        {form.regime === "old" && <>
                            {numberField("hraExemption", "Approved HRA exemption (₹ / year)", "Eligible exemption, not rent paid or total HRA.")}
                            {numberField("other80C", "Other 80C investments (₹ / year)", "Exclude PF. Combined 80C deduction is capped at ₹1.5 lakh.")}
                            {numberField("otherExemptions", "Other approved deductions (₹ / year)", "Apply individual legal limits first. Exclude HRA, PF, 80C, professional tax & standard deduction.")}
                        </>}
                    </div>
                </details>
                <div className="salary-save">
                    {!parsed.success && form.gross !== "" && <p role="alert" className="text-sm text-danger">{parsed.error.issues[0].message} Review the highlighted fields.</p>}
                    {save.isError && <p role="alert" className="text-sm text-danger">{extractApiErrorMessage(save.error)}</p>}
                    {save.isSuccess && parsed.success && JSON.stringify(save.variables) === JSON.stringify(parsed.data) && <p role="status" className="app-notice">Your current salary settings are saved.</p>}
                    <div className="app-form-actions">
                        <Button variant="secondary" onPress={() => { reset(salaryDefaults); save.reset(); }}>Reset form</Button>
                        <Button type="submit" variant="primary" isDisabled={save.isPending}>{save.isPending ? "Saving…" : "Save settings"}</Button>
                    </div>
                    <p className="app-panel-description">Calculates as you type. Save keeps these settings in your account. Reset only clears this form.</p>
                </div>
            </Form>

            <div className="salary-results">
                <section className="app-panel salary-monthly-card" aria-labelledby="salary-result-heading">
                    <header className="salary-result-header"><h2 id="salary-result-heading"><Wallet size={18} aria-hidden="true" />Monthly take-home</h2><span className="salary-badge">{actualMonthlyTax ? "Payslip TDS" : "Tax estimate"}</span></header>
                    {estimate.isError ? <div className="salary-result-state">
                        <p role="alert" className="text-sm text-danger">{extractApiErrorMessage(estimate.error)}</p>
                        <Button variant="secondary" isDisabled={estimate.isFetching} onPress={() => void estimate.refetch()}>Retry calculation</Button>
                    </div> : !result ? <div className="salary-result-state">
                        {estimate.isCalculating ? <div role="status" aria-busy="true"><span className="sr-only">Calculating salary estimate</span><Shimmer className="h-16 w-full" /><Shimmer className="mt-4 h-24 w-full" /></div>
                            : <><Wallet size={32} aria-hidden="true" className="text-gray-400" /><p role="status">{form.gross === "" ? "Your monthly number starts here." : "Check your inputs to see your take-home."}</p><p className="app-panel-description">Enter your annual fixed gross, add PF and choose how to calculate tax.</p></>}
                    </div> : <>
                        <div className="salary-take-home">
                            <p className="salary-net" role="status" aria-live="polite" aria-label={`Monthly take-home ${currency(result.monthlyTakeHome)}`}>{currency(result.monthlyTakeHome)}<span>/ month</span></p>
                            <p>Excludes bonus payouts.</p>
                        </div>
                        <div className="salary-monthly-equation">
                            <div><span>Monthly gross</span><strong>{currency(monthlyGross)}</strong></div>
                            <span aria-hidden="true">−</span>
                            <div><span>Total deductions</span><strong>{currency(monthlyGross - result.monthlyTakeHome)}</strong></div>
                        </div>
                        <h3 className="salary-subheading">Where the deductions go</h3>
                        <AmountRows rows={[
                            [actualMonthlyTax ? "Payslip TDS (cess included)" : "Estimated income tax + cess", result.monthlyTds],
                            ["Employee PF / EPF", result.pfMonthly],
                            ["Professional tax · monthly average", result.professionalTax / 12],
                            ...(result.espp > 0 ? [["ESPP", result.espp / 12] as const] : []),
                            ...(result.insurance > 0 ? [["Payroll insurance", result.insurance / 12] as const] : []),
                            ...(result.other > 0 ? [["Other payroll deductions", result.other / 12] as const] : []),
                        ]} />
                        <p className="salary-result-note">{actualMonthlyTax
                            ? "Uses the TDS from your payslip. Update it when payroll changes your tax deduction."
                            : "Tax on fixed salary is spread over 12 months. Your employer's monthly TDS may differ."} Gross is annual fixed pay ÷ 12; professional tax is a monthly average.</p>
                        {(form.pfMode === "basic" || form.pfMode === "capped") && parsed.success && parsed.data.basicMonthly === 0 && <p className="app-notice mt-4">PF is not included yet. Add your monthly basic + DA, or choose actual payslip PF.</p>}
                        {result.monthlyTakeHome < 0 && <p role="alert" className="mt-4 text-sm text-danger">Deductions exceed your monthly gross. Check your PF, TDS and other amounts.</p>}
                    </>}
                </section>

                {result && <>
                    <details className="app-panel salary-disclosure">
                        <summary><span><strong>Annual &amp; bonus estimates</strong><small>The full-year view, separate from monthly pay</small></span><ChevronDown size={18} aria-hidden="true" /></summary>
                        <div className="salary-disclosure-content">
                            {actualMonthlyTax && <p className="app-notice">These figures use estimated annual tax, not your entered monthly TDS. They are not this month's take-home multiplied by 12.</p>}
                            <div className="salary-annual-stats">
                                <div><span>Estimated annual in-hand</span><strong>{currency(result.annualTakeHome)}</strong></div>
                                <div><span>Monthly average incl. bonus</span><strong>{currency(result.averageMonthlyTakeHome)}</strong></div>
                            </div>
                            {result.bonus > 0 && <section className="salary-bonus" aria-labelledby="salary-bonus-heading">
                                <h3 id="salary-bonus-heading">{form.incentiveFrequency === "quarterly" ? "Estimated bonus per quarter" : "Estimated annual bonus payout"}</h3>
                                <p className="salary-bonus-net">{currency(result.incentiveNetPerPayout)}</p>
                                <AmountRows rows={[
                                    ["Gross per payout", result.incentiveGrossPerPayout],
                                    ["Tax per payout", result.incentiveTaxPerPayout],
                                    ["Annual bonus after tax", result.annualNetIncentive],
                                    ["Annual tax on fixed salary", result.fixedIncomeTax],
                                    ["Extra annual tax from bonus", result.incentiveIncomeTax],
                                ]} />
                                <p className="app-panel-description">Bonus tax is the extra annual income tax caused by the bonus, including cess and relief. No extra PF or ESPP is applied. Quarterly assumes four equal payouts; rounding may adjust the last one. Payroll may collect TDS differently.</p>
                                {result.annualNetIncentive < 0 && <p role="alert" className="text-sm text-danger">The bonus increases tax by more than its value, for example through rebate loss. Payroll may recover the difference from regular salary.</p>}
                            </section>}
                            <h3 className="salary-subheading">Annual cash breakdown</h3>
                            <AmountRows rows={[
                                ["Fixed salary", result.gross - result.bonus],
                                ["Bonus / AIP target", result.bonus],
                                ["Total gross incl. bonus", result.gross],
                                ["Income tax incl. cess", result.incomeTax],
                                ["Employee PF / EPF", result.pf],
                                ["Professional tax", result.professionalTax],
                                ...(result.espp > 0 ? [["ESPP", result.espp] as const] : []),
                                ...(result.insurance > 0 ? [["Payroll insurance", result.insurance] as const] : []),
                                ...(result.other > 0 ? [["Other payroll deductions", result.other] as const] : []),
                                ["Total deductions", result.deductions],
                            ]} />
                            <p className="app-panel-description">Annual in-hand = total gross − total deductions. The monthly average includes bonus and is not your regular monthly salary.</p>
                        </div>
                    </details>
                    <details className="app-panel salary-disclosure">
                        <summary><span><strong>How annual tax is calculated</strong><small>Tax slabs, exemptions, professional tax &amp; 4% cess</small></span><ChevronDown size={18} aria-hidden="true" /></summary>
                        <div className="salary-disclosure-content">
                            <h3 className="salary-subheading">From gross to taxable income</h3>
                            <AmountRows rows={[
                                ["Gross incl. bonus", result.gross],
                                ["Standard deduction", -result.standardDeduction],
                                ["80C deduction incl. PF", -result.deduction80C],
                                ["Other exemptions & deductions", -result.exemptions],
                                ["Taxable income (rounded)", result.taxableIncome],
                            ]} />
                            <div className="salary-slab-scroll" role="region" aria-label="Income tax slab table" tabIndex={0}>
                                <table>
                                    <caption>Each rate applies only to income in that slab.</caption>
                                    <thead><tr><th scope="col">Rate</th><th scope="col">Income in slab</th><th scope="col">Tax</th><th scope="col">After slab tax</th></tr></thead>
                                    <tbody>{result.slabs.map(slab => <tr key={slab.lowerBound}>
                                        <th scope="row">{slab.rate}%<span>{slab.upperBound === null ? `Above ${currency(slab.lowerBound)}` : `${currency(slab.lowerBound)} – ${currency(slab.upperBound)}`}</span></th>
                                        <td>{currency(slab.amount)}</td><td>{currency(slab.tax)}</td><td>{currency(slab.afterTax)}</td>
                                    </tr>)}</tbody>
                                    <tfoot><tr><th scope="row">Total</th><td>{currency(result.taxableIncome)}</td><td>{currency(result.baseTax)}</td><td>{currency(result.taxableIncome - result.baseTax)}</td></tr></tfoot>
                                </table>
                            </div>
                            <p className="app-panel-description">“After slab tax” is not take-home salary. Rebates, surcharge, cess and payroll deductions still apply. Taxable income and final tax are rounded to the nearest ₹10.</p>
                            <h3 className="salary-subheading">Final annual income tax</h3>
                            <AmountRows rows={[
                                ["Slab tax", result.baseTax],
                                ["Resident rebate", -result.rebate],
                                ["Rebate marginal relief", -result.rebateRelief],
                                ["Surcharge", result.surcharge],
                                ["Surcharge marginal relief", -result.surchargeRelief],
                                ["Health & education cess · 4%", result.cess],
                                ["Total annual income tax (rounded)", result.incomeTax],
                            ]} />
                            <p className="app-panel-description">Cess is 4% of income tax after rebates, marginal relief and surcharge, not 4% of salary. It is included in total income tax, never deducted twice.</p>
                            <p className="app-panel-description">Professional tax: {currency(result.professionalTax)} per year, deducted from cash in both regimes. It also reduces taxable income in the old regime.</p>
                            {comparison && <p className="app-notice">With the same inputs, estimated annual income tax under the {form.regime === "new" ? "old" : "new"} regime is {currency(comparison.incomeTax)}. Review old-regime exemptions before comparing.</p>}
                        </div>
                    </details>
                </>}
                <details className="salary-disclosure salary-assumptions">
                    <summary><span><strong>Assumptions &amp; calculation rules</strong></span><ChevronDown size={16} aria-hidden="true" /></summary>
                    <div className="salary-disclosure-content">
                        <p>For resident salaried individuals, India FY 2026–27. Stock perquisites, capital gains, other income and employer NPS deductions are not modeled. Insurance and ESPP do not automatically reduce taxable income.</p>
                        <p>Karnataka professional tax assumes unchanged fixed pay all year: monthly gross of at least ₹25,000 and age below 60 means ₹200 for 11 months + ₹300 in February, totaling ₹2,500. Otherwise ₹0. Use an actual annual amount for other exemptions or bonus-only threshold crossings.</p>
                        <p>Figures are estimates, not a payslip or tax advice. Check actual payroll deductions. <a href="https://wm.incometaxindia.gov.in/w/%E2%80%8Btax-rates-2" target="_blank" rel="noreferrer">Official income-tax rates</a>.</p>
                    </div>
                </details>
            </div>
        </div>
    </div>;
}
