import { Button } from "@heroui/react";
import { BarChart3, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import { budgetGroupLabels } from "../../../@types/budget-group.type";
import type { AnnualFinancePoint } from "../../../libs/dashboard-summary";
import type { getExpenseBreakdown } from "../../../libs/dashboard-summary";
import type { FinanceDateRange, FinanceKind } from "../../../libs/finance-preview";
import { displayFinanceDate, financeModulePath, sumEntryAmounts } from "../../../libs/finance-preview";

const series = [
    { key: "income", label: "Income", fill: "fill-blue-600 dark:fill-blue-400", dot: "bg-blue-600 dark:bg-blue-400" },
    { key: "expense", label: "Expenses", fill: "fill-orange-600 dark:fill-orange-400", dot: "bg-orange-600 dark:bg-orange-400" },
    { key: "savings", label: "Savings", fill: "fill-emerald-600 dark:fill-emerald-400", dot: "bg-emerald-600 dark:bg-emerald-400" },
] satisfies { key: FinanceKind; label: string; fill: string; dot: string }[];

const groupColors = {
    needs: { stroke: "stroke-blue-600 dark:stroke-blue-400", dot: "bg-blue-600 dark:bg-blue-400" },
    wants: { stroke: "stroke-purple-600 dark:stroke-purple-400", dot: "bg-purple-600 dark:bg-purple-400" },
    savings: { stroke: "stroke-emerald-600 dark:stroke-emerald-400", dot: "bg-emerald-600 dark:bg-emerald-400" },
    debt: { stroke: "stroke-amber-600 dark:stroke-amber-400", dot: "bg-amber-600 dark:bg-amber-400" },
};

type AnnualFinanceChartProps = {
    data: AnnualFinancePoint[];
    year: number;
    currency: string;
    onYearChange: (year: number) => void;
};

export function AnnualFinanceChart({ data, year, currency, onYearChange }: AnnualFinanceChartProps) {
    const id = useId();
    const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
    const compactMoney = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(value);
    const largest = Math.max(0, ...data.flatMap((point) => series.map((item) => point[item.key])));
    const magnitude = largest > 0 ? 10 ** Math.floor(Math.log10(largest / 4)) : 1;
    const maximum = largest > 0 ? Math.ceil(largest / 4 / magnitude) * magnitude * 4 : 1;
    const bottom = 206;
    const plotHeight = 180;
    const left = 74;
    const slot = 55;

    return (
        <section aria-label="Annual income expense and savings comparison" className="dashboard-panel">
            <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="dashboard-eyebrow mb-1">Annual performance</p>
                    <h3 className="dashboard-panel-heading">Cash-flow trends</h3>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">12 workspace cycles, independent of selected dates.</p>
                </div>
                <div role="group" aria-label="Chart year" className="flex items-center gap-1 rounded-lg border border-gray-200 p-0.5 dark:border-gray-700">
                    <Button variant="tertiary" size="sm" isIconOnly aria-label="Previous chart year" onPress={() => onYearChange(year - 1)}><ChevronLeft size={16} /></Button>
                    <span className="min-w-10 text-center text-xs font-semibold tabular-nums" aria-live="polite">{year}</span>
                    <Button variant="tertiary" size="sm" isIconOnly aria-label="Next chart year" onPress={() => onYearChange(year + 1)}><ChevronRight size={16} /></Button>
                </div>
            </header>
            <ul aria-label="Chart legend and annual totals" className="mb-5 grid grid-cols-1 gap-2 min-[480px]:grid-cols-3">
                {series.map((item) => {
                    const total = sumEntryAmounts(data.map((point) => ({ amount: point[item.key] })));
                    return <li key={item.key} className="min-w-0">
                        <Link to={financeModulePath(item.key, data.length ? { start: data[0].start, end: data[data.length - 1].end } : undefined)} aria-label={`View ${year} ${item.label.toLowerCase()} records`} className="dashboard-link flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3 dark:border-gray-800 min-[480px]:block">
                            <span className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400"><span className={`h-2 w-2 shrink-0 rounded-full ${item.dot}`} aria-hidden="true" />{item.label}</span>
                            <span className="block min-w-0 break-words text-sm font-semibold tabular-nums min-[480px]:mt-1">{money(total)}</span>
                        </Link>
                    </li>;
                })}
            </ul>
            {largest === 0 ? (
                <div className="mb-5 flex min-h-56 flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-4 text-center dark:border-gray-700 dark:bg-gray-800/30">
                    <BarChart3 size={28} className="text-gray-400" aria-hidden="true" />
                    <p className="text-sm font-medium">No records for cycles starting in {year}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Add records or generate recurring entries to see your comparison.</p>
                </div>
            ) : (
                <figure className="mb-5 flex flex-1 flex-col justify-center">
                    <div className="overflow-x-auto rounded-md focus-visible:outline-2 focus-visible:outline-blue-600" role="region" aria-label="Annual comparison chart, scroll horizontally on small screens" tabIndex={0}>
                        <svg viewBox="0 0 760 244" className="w-full min-w-[42rem]" role="group" aria-labelledby={`${id}-title ${id}-description`}>
                            <title id={`${id}-title`}>Income, expenses and savings for {year}</title>
                            <desc id={`${id}-description`}>Grouped monthly bars. Amounts use {currency}. Each month represents the workspace cycle starting in that month. Exact values and dates are available in View chart data below.</desc>
                            {Array.from({ length: 5 }, (_, index) => {
                                const value = maximum * index / 4;
                                const y = bottom - plotHeight * index / 4;
                                return (
                                    <g key={index}>
                                        <line x1={left} x2="746" y1={y} y2={y} className="stroke-gray-200 dark:stroke-gray-700" strokeDasharray={index === 0 ? undefined : "3 4"} />
                                        <text x={left - 10} y={y + 4} textAnchor="end" fontSize="11" className="fill-gray-500 dark:fill-gray-400">{compactMoney(value)}</text>
                                    </g>
                                );
                            })}
                            {data.map((point, index) => (
                                <g key={point.start}>
                                    {series.map((item, seriesIndex) => {
                                        const height = point[item.key] / maximum * plotHeight;
                                        return (
                                            <Link key={item.key} to={financeModulePath(item.key, { start: point.start, end: point.end })} aria-label={`${point.month} ${year} ${item.label}: ${money(point[item.key])}`} className="rounded-sm hover:opacity-70 focus-visible:outline-2 focus-visible:outline-blue-500">
                                                <rect x={left + index * slot + 8 + seriesIndex * 12} y={bottom - height} width="9" height={height} rx="2" className={item.fill}>
                                                    <title>{point.month} {year} {item.label}: {money(point[item.key])}</title>
                                                </rect>
                                            </Link>
                                        );
                                    })}
                                    <text x={left + index * slot + 24} y={bottom + 23} textAnchor="middle" fontSize="11" className="fill-gray-500 dark:fill-gray-400">{point.month}</text>
                                </g>
                            ))}
                        </svg>
                    </div>
                    <figcaption className="mt-3 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">Select a bar to open that module and cycle. Months follow workspace cycle starts. Scroll horizontally on smaller screens.</figcaption>
                </figure>
            )}
            <details className="dashboard-panel-footer group text-xs text-gray-600 dark:text-gray-300">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-sm font-medium focus-visible:outline-2 focus-visible:outline-blue-500 [&::-webkit-details-marker]:hidden">View chart data<ChevronDown size={14} className="transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
                <div className="mt-3 overflow-x-auto" role="region" aria-label="Annual comparison data" tabIndex={0}>
                    <table className="w-full min-w-[36rem] text-left">
                        <caption className="sr-only">Exact amounts per workspace cycle starting in {year}, in {currency}</caption>
                        <thead><tr className="border-b border-gray-200 dark:border-gray-700"><th scope="col" className="py-2 pr-3">Cycle</th>{series.map((item) => <th scope="col" key={item.key} className="px-3 py-2 text-right">{item.label}</th>)}</tr></thead>
                        <tbody>{data.map((point) => (
                            <tr key={point.start} className="border-b border-gray-100 dark:border-gray-800">
                                <th scope="row" className="whitespace-nowrap py-2 pr-3 font-normal">{displayFinanceDate(point.start)} - {displayFinanceDate(point.end)}</th>
                                {series.map((item) => <td key={item.key} className="whitespace-nowrap px-3 py-2 text-right"><Link to={financeModulePath(item.key, { start: point.start, end: point.end })} className="dashboard-link rounded-md p-1 underline decoration-gray-300 underline-offset-4">{money(point[item.key])}</Link></td>)}
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            </details>
        </section>
    );
}

type ExpenseBudgetGroupChartProps = {
    data: ReturnType<typeof getExpenseBreakdown>;
    currency: string;
    dates: FinanceDateRange;
};

export function ExpenseBudgetGroupChart({ data, currency, dates }: ExpenseBudgetGroupChartProps) {
    const id = useId();
    const total = sumEntryAmounts(data);
    const circumference = 2 * Math.PI * 76;
    const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
    const compactTotal = new Intl.NumberFormat(undefined, { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(total);

    return (
        <section aria-label="Expense budget group breakdown" className="dashboard-panel">
            <header>
                <p className="dashboard-eyebrow mb-1">Spending analysis</p>
                <h3 className="dashboard-panel-heading"><Link to={financeModulePath("expense", dates)} className="dashboard-link inline-flex items-center gap-2 rounded-md">Spending breakdown<ChevronRight size={16} aria-hidden="true" /></Link></h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Expense records by budget group &middot; Selected dates</p>
            </header>
            <div className="my-5 flex justify-center">
                <Link to={financeModulePath("expense", dates)} aria-label="View expense breakdown records" className="dashboard-link relative h-44 w-44 rounded-full">
                    <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-labelledby={`${id}-title ${id}-description`}>
                        <title id={`${id}-title`}>Expense budget group distribution</title>
                        <desc id={`${id}-description`}>{total === 0 ? "No expenses for the selected dates." : `Total expenses ${money(total)}. Exact budget group amounts and shares follow.`} Savings contributions are excluded.</desc>
                        <circle cx="100" cy="100" r="76" fill="none" strokeWidth="18" className="stroke-gray-100 dark:stroke-gray-800" />
                        {data.map((item, index) => {
                            if (item.amount === 0 || total === 0) return null;
                            const preceding = sumEntryAmounts(data.slice(0, index));
                            const percent = item.amount / total * 100;
                            return (
                                <circle key={item.group} cx="100" cy="100" r="76" fill="none" strokeWidth="18" strokeDasharray={`${item.amount / total * circumference} ${circumference}`} strokeDashoffset={-preceding / total * circumference} transform="rotate(-90 100 100)" className={groupColors[item.group].stroke}>
                                    <title>{budgetGroupLabels[item.group]}: {money(item.amount)} ({percent.toFixed(1)}%)</title>
                                </circle>
                            );
                        })}
                    </svg>
                    <div aria-hidden="true" className="pointer-events-none absolute inset-10 flex min-w-0 flex-col items-center justify-center text-center">
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">Total expenses</span>
                        <span className="mt-1 max-w-full break-words text-xl font-semibold tabular-nums">{compactTotal}</span>
                    </div>
                </Link>
            </div>
            {total === 0 && <p className="mb-3 text-center text-sm text-gray-500 dark:text-gray-400">No expense records for the selected dates.</p>}
            <ul aria-label="Expense budget group amounts" className="mb-5">
                {data.map((item) => (
                    <li key={item.group} className="dashboard-data-row">
                        <Link to={financeModulePath("expense", dates)} className="dashboard-link flex flex-wrap items-center justify-between gap-2 rounded-lg px-1 py-3 text-xs">
                            <span className="flex min-w-0 items-center gap-2"><span className={`h-2 w-2 shrink-0 rounded-full ${groupColors[item.group].dot}`} aria-hidden="true" />{budgetGroupLabels[item.group]}</span>
                            <span className="flex min-w-0 flex-wrap items-center justify-end gap-2 text-right tabular-nums">
                                <span className="break-words font-semibold">{money(item.amount)}</span>
                                <span className="min-w-12 rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600 dark:bg-gray-800 dark:text-gray-400">{total > 0 ? (item.amount / total * 100).toFixed(1) : "0.0"}%</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
            <div className="dashboard-panel-footer">
                <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">Savings are tracked separately and excluded here.</p>
            </div>
        </section>
    );
}
