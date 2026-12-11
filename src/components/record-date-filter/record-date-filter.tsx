import { Button, Popover, RangeCalendar } from "@heroui/react";
import { parseDate, type CalendarDate } from "@internationalized/date";
import { CalendarDays } from "lucide-react";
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
            <Button slot={null} isDisabled={isDisabled} onPress={onApply}>Apply dates</Button>
        </div>
    );
}

export function RecordDateFilter({ value, cycleStartDay, onChange }: RecordDateFilterProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState<"single" | "range">("range");
    const [singleDate, setSingleDate] = useState<CalendarDate | null>(null);
    const [range, setRange] = useState<{ start: CalendarDate; end: CalendarDate } | null>(null);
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
        <div className="flex flex-wrap items-center justify-between gap-3" role="group" aria-label="Record date filter">
            <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Selected record dates</p>
                <p className="text-sm font-medium">
                    {displayFinanceDate(value.start)}{value.start !== value.end && <> - {displayFinanceDate(value.end)}</>}
                </p>
            </div>
            <Popover isOpen={isOpen} onOpenChange={onOpenChange}>
                <Button variant="secondary" className="record-date-trigger" aria-label="Choose record dates"><CalendarDays size={16} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Choose dates</span></Button>
                <Popover.Content className="w-[min(20rem,calc(100vw-1rem))] overflow-y-auto p-3">
                    <Popover.Dialog className="p-0">
                        <Popover.Heading className="text-base font-semibold">Filter record dates</Popover.Heading>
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
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-200 pt-3 dark:border-gray-700">
                            <Button variant="ghost" onPress={() => {
                                const today = localDate(new Date());
                                selectDates({ start: today, end: today });
                            }}>Today</Button>
                            <Button variant="ghost" onPress={() => selectDates(getWorkspaceCycle(cycleStartDay))}>This workspace cycle</Button>
                        </div>
                    </Popover.Dialog>
                </Popover.Content>
            </Popover>
        </div>
    );
}
