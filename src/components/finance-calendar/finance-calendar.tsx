import { Calendar, type CalendarProps } from "@heroui/react";
import type { CalendarDate } from "@internationalized/date";

export function FinanceCalendar(props: Omit<CalendarProps<CalendarDate>, "children">) {
    return (
        <Calendar {...props}>
            <Calendar.Header>
                <Calendar.YearPickerTrigger>
                    <Calendar.YearPickerTriggerHeading />
                    <Calendar.YearPickerTriggerIndicator />
                </Calendar.YearPickerTrigger>
                <Calendar.NavButton slot="previous" />
                <Calendar.NavButton slot="next" />
            </Calendar.Header>
            <Calendar.Grid>
                <Calendar.GridHeader>
                    {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
                </Calendar.GridHeader>
                <Calendar.GridBody>
                    {(date) => <Calendar.Cell date={date} />}
                </Calendar.GridBody>
            </Calendar.Grid>
            <Calendar.YearPickerGrid>
                <Calendar.YearPickerGridBody>
                    {({ year }) => <Calendar.YearPickerCell year={year} />}
                </Calendar.YearPickerGridBody>
            </Calendar.YearPickerGrid>
        </Calendar>
    );
}
