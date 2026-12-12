import { Button, Popover, RangeCalendar } from "@heroui/react";
import { parseDate, type CalendarDate } from "@internationalized/date";
import { CalendarDays, ChevronDown } from "lucide-react";
import { useState } from "react";
import { displayFinanceDate, getWorkspaceCycle, localDate, type FinanceDateRange } from "../../libs/finance-preview";
import { FinanceCalendar } from "../finance-calendar/finance-calendar";

type RecordDateFilterProps = {
    value: FinanceDateRange;
    cycleStartDay: number;
    onChange: (range: FinanceDateRange) => void;
};

function DateFilterActions({ onApply, onCancel, isDisabled = false }: { onApply: () => void; onCancel: () => void; isDisabled?: boolean }) {
    return (
        <div className="mt-3 flex justify-end gap-2 border-t border-gray-200 pt-3 dark:border-gray-700">
            <Button slot={null} variant="secondary" onPress={onCancel}>Cancel</Button>
            <Button slot={null} variant="primary" isDisabled={isDisabled} onPress={onApply}>Apply dates</Button>
        </div>
    );
}

export function RecordDateFilter({ value, cycleStartDay, onChange }: RecordDateFilterProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState<"single" | "range">("range");
    const [singleDate, setSingleDate] = useState<CalendarDate | null>(null);
    const [range, setRange] = useState<{ start: CalendarDate; end: CalendarDate } | null>(null);
    const now = new Date();
    const today = localDate(now);
    const presets = [
        { label: "This cycle", dates: getWorkspaceCycle(cycleStartDay, 0, now) },
        { label: "Last cycle", dates: getWorkspaceCycle(cycleStartDay, -1, now) },
        { label: "Today", dates: { start: today, end: today } },
    ];
    const matches = (dates: FinanceDateRange) => dates.start === value.start && dates.end === value.end;
    const selectionLabel = presets.find(preset => matches(preset.dates))?.label ?? (value.start === value.end ? "Single day" : "Custom range");
    const dateLabel = value.start === value.end ? displayFinanceDate(value.start)
        : new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" })
            .formatRange(new Date(`${value.start}T12:00:00`), new Date(`${value.end}T12:00:00`));
    const selectDates = (dates: FinanceDateRange) => {
        onChange(dates);
        setIsOpen(false);
    };
    const onOpenChange = (open: boolean) => {
        if (open) {
            setMode(value.start === value.end ? "single" : "range");
            setSingleDate(parseDate(value.start));
            setRange({ start: parseDate(value.start), end: parseDate(value.end) });
        }
        setIsOpen(open);
    };

    return (
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3" role="group" aria-label="Record date filter">
            <Popover isOpen={isOpen} onOpenChange={onOpenChange}>
                <Button variant="secondary" className="h-auto min-h-11 w-full min-w-0 justify-start gap-3 px-3 py-2 sm:w-auto" aria-label={`Change recorded dates: ${dateLabel}. ${selectionLabel}`}>
                    <CalendarDays size={18} className="shrink-0 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <span className="min-w-0 flex-1 text-left">
                        <span className="flex flex-wrap items-center gap-x-2 text-[10px] font-medium text-gray-500 dark:text-gray-400"><span className="uppercase tracking-wide">Recorded dates</span><span>{selectionLabel}</span></span>
                        <span className="block whitespace-normal break-words text-sm font-semibold leading-snug">{dateLabel}</span>
                    </span>
                    <ChevronDown size={16} className="ml-auto shrink-0" aria-hidden="true" />
                </Button>
                <Popover.Content className="max-h-[min(36rem,calc(100dvh-1rem))] w-[min(20rem,calc(100vw-1rem))] overflow-y-auto p-3">
                    <Popover.Dialog className="p-0">
                        <Popover.Heading className="text-base font-semibold">Filter record dates</Popover.Heading>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Choose a day or a range. Both start and end dates are included.</p>
                        <div className="my-3 grid grid-cols-2 gap-2" role="group" aria-label="Date selection mode">
                            <Button variant={mode === "single" ? "primary" : "secondary"} aria-pressed={mode === "single"} onPress={() => setMode("single")}>Single date</Button>
                            <Button variant={mode === "range" ? "primary" : "secondary"} aria-pressed={mode === "range"} onPress={() => setMode("range")}>Date range</Button>
                        </div>
                        {mode === "single" ? (
                            <>
                                <FinanceCalendar aria-label="Record date" value={singleDate} onChange={setSingleDate} className="mx-auto w-full" />
                                <DateFilterActions onCancel={() => setIsOpen(false)} isDisabled={!singleDate} onApply={() => {
                                    if (singleDate) selectDates({ start: singleDate.toString(), end: singleDate.toString() });
                                }} />
                            </>
                        ) : (
                            <RangeCalendar aria-label="Record date range" value={range} onChange={setRange} className="mx-auto w-full">
                                {({ state }) => (
                                    <>
                                        <RangeCalendar.Header>
                                            <RangeCalendar.YearPickerTrigger>
                                                <RangeCalendar.YearPickerTriggerHeading />
                                                <RangeCalendar.YearPickerTriggerIndicator />
                                            </RangeCalendar.YearPickerTrigger>
                                            <RangeCalendar.NavButton slot="previous" />
                                            <RangeCalendar.NavButton slot="next" />
                                        </RangeCalendar.Header>
                                        <RangeCalendar.Grid>
                                            <RangeCalendar.GridHeader>
                                                {(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}
                                            </RangeCalendar.GridHeader>
                                            <RangeCalendar.GridBody>
                                                {(date) => <RangeCalendar.Cell date={date} />}
                                            </RangeCalendar.GridBody>
                                        </RangeCalendar.Grid>
                                        <RangeCalendar.YearPickerGrid>
                                            <RangeCalendar.YearPickerGridBody>
                                                {({ year }) => <RangeCalendar.YearPickerCell year={year} />}
                                            </RangeCalendar.YearPickerGridBody>
                                        </RangeCalendar.YearPickerGrid>
                                        <DateFilterActions onCancel={() => setIsOpen(false)} isDisabled={!range || state.anchorDate !== null} onApply={() => {
                                            if (range) selectDates({ start: range.start.toString(), end: range.end.toString() });
                                        }} />
                                    </>
                                )}
                            </RangeCalendar>
                        )}
                    </Popover.Dialog>
                </Popover.Content>
            </Popover>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick record date ranges">
                {presets.map(preset => <Button key={preset.label} size="sm" variant={matches(preset.dates) ? "primary" : "secondary"} className="min-h-11 flex-1 sm:min-h-8 sm:flex-none" aria-pressed={matches(preset.dates)} onPress={() => selectDates(preset.dates)}>{preset.label}</Button>)}
            </div>
        </div>
    );
}
