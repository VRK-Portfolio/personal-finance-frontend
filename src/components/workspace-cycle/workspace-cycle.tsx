import { Button, Popover } from "@heroui/react";
import { parseDate } from "@internationalized/date";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { displayFinanceDate, getWorkspaceCycle, type FinanceDateRange } from "../../libs/finance-preview";
import { FinanceCalendar } from "../finance-calendar/finance-calendar";

type WorkspaceCycleProps = {
    cycle: FinanceDateRange;
    startDay: number;
    onChange: (cycle: FinanceDateRange) => void;
};

export function WorkspaceCycle({ cycle, startDay, onChange }: WorkspaceCycleProps) {
    const [isOpen, setIsOpen] = useState(false);
    const changeCycle = (offset: number) => onChange(getWorkspaceCycle(startDay, offset, new Date(`${cycle.start}T12:00:00`)));
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Recurring workspace cycle</p>
                <p className="text-sm font-medium">{displayFinanceDate(cycle.start)} - {displayFinanceDate(cycle.end)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Cycle navigation">
                <Button variant="secondary" size="sm" isIconOnly aria-label="Previous cycle" onPress={() => changeCycle(-1)}><ChevronLeft size={18} /></Button>
                <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
                    <Button variant="secondary" size="sm" aria-label="Choose recurring cycle"><CalendarDays size={16} aria-hidden="true" />Choose cycle</Button>
                    <Popover.Content className="max-w-[calc(100vw-1rem)] overflow-y-auto p-3">
                        <Popover.Dialog className="p-0">
                            <Popover.Heading className="text-base font-semibold">Recurring cycle</Popover.Heading>
                            <p className="mb-3 mt-1 max-w-64 text-xs text-gray-500 dark:text-gray-400">Pick any day to select its full workspace budget cycle.</p>
                            <FinanceCalendar aria-label="Recurring cycle date" value={parseDate(cycle.start)} onChange={(date) => {
                                if (date) {
                                    onChange(getWorkspaceCycle(startDay, 0, new Date(`${date.toString()}T12:00:00`)));
                                    setIsOpen(false);
                                }
                            }} />
                            <Button variant="secondary" className="mt-3 w-full" onPress={() => { onChange(getWorkspaceCycle(startDay)); setIsOpen(false); }}>This workspace cycle</Button>
                        </Popover.Dialog>
                    </Popover.Content>
                </Popover>
                <Button variant="secondary" size="sm" isIconOnly aria-label="Next cycle" onPress={() => changeCycle(1)}><ChevronRight size={18} /></Button>
            </div>
        </div>
    );
}
