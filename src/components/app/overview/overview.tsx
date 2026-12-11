import { Label, SearchField, Typography, useFilter, Autocomplete, ListBox, EmptyState, Button } from "@heroui/react";
import './overview.css';
export const Overview = () => {
    const { contains } = useFilter({ sensitivity: "base" });
    const currentMonth = new Date().toLocaleString('default', { month: 'long' });

    const month = [
        { id: "dec-2026", name: "Dec 2026" },
        { id: "nov-2026", name: "Nov 2026" },
        { id: "oct-2026", name: "Oct 2026" },
        { id: "sep-2026", name: "Sep 2026" },
        { id: "aug-2026", name: "Aug 2026" },
        { id: "jul-2026", name: "Jul 2026" }
    ];
    return (
        <div className="cmp-overview">
            <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="cmp-overview-heading col-span-8">
                    <Typography type="h3">{currentMonth} Month Overview</Typography>
                    <Typography type="body">Overview of your workspace for the current month</Typography>
                </div>
                <div className="cmp-overview-month grid grid-cols-3 col-span-4 gap-3 items-end">
                    <Autocomplete className="col-span-2">
                        <Label>Month</Label>
                        <Autocomplete.Trigger>
                            <Autocomplete.Value />
                            <Autocomplete.ClearButton />
                            <Autocomplete.Indicator />
                        </Autocomplete.Trigger>
                        <Autocomplete.Popover>

                            <Autocomplete.Filter filter={contains}>
                                <SearchField aria-label="Search month" autoFocus variant="secondary">
                                    <SearchField.Group>
                                        <SearchField.SearchIcon />
                                        <SearchField.Input placeholder="Search months..." />
                                        <SearchField.ClearButton />
                                    </SearchField.Group>
                                </SearchField>
                                <ListBox renderEmptyState={() => <EmptyState>No results found</EmptyState>}>
                                    {month.map((m) => (
                                        <ListBox.Item key={m.id} id={m.id} textValue={m.name}>
                                            {m.name}
                                            <ListBox.ItemIndicator />
                                        </ListBox.Item>
                                    ))}
                                </ListBox>
                            </Autocomplete.Filter>
                        </Autocomplete.Popover>
                    </Autocomplete>
                    <Button variant="primary" className="col-span-1 w-full">Add Expense</Button>
                </div>
            </div>
        </div>
    );
};