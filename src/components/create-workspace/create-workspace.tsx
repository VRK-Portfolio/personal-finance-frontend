import { FieldError, Form, Input, Label, TextField, Typography, Button, Select, ListBox, toast } from "@heroui/react"
import { HomeIcon } from "lucide-react"
import './create-workspace.css'
import { Controller, useForm } from "react-hook-form"
import { createWorkspaceSchema, type CreateWorkspaceType} from "../../@types/workspace.type"
import { zodResolver } from "@hookform/resolvers/zod"
import { useCreateWorkspace } from "../../hooks/workspace.hook"
import { extractApiErrorMessage } from "../../libs/api"
import { getBudgetTargets } from "../../pages/app/workspace/budget-rule"

type CreateWorkspaceFormProps = {
    onSuccess?: () => void;
};
export const CreateWorkspace = ({ onSuccess }: CreateWorkspaceFormProps) => {
    const { createWorkspace, createWorkspacePending } = useCreateWorkspace();
    const {register, control, formState: { errors }, handleSubmit } = useForm<CreateWorkspaceType>({
        resolver: zodResolver(createWorkspaceSchema),
        defaultValues: {
            budgetRule: "50-30-20",
            currency: "INR",
            cycleStartDate: 1,
            incomePerMonth: null,
            name: "",
            essentialExpenseTargetPerMonth: null,
            savingsContributionPerMonth: null,
            totalLiabilities: null,
            havingLiabilities: false,
            discretionaryExpenseTargetPerMonth: null,
            debtPartialPayment: null,
        }
    })

    const onSubmit = async (data: CreateWorkspaceType) => {
        try {
            const response = await createWorkspace({
                ...data,
                ...getBudgetTargets(data, data.incomePerMonth),
            });
            if (response) {
                toast.success("Workspace created successfully");
                onSuccess?.();
            }
        } catch (error) {
            toast.warning(extractApiErrorMessage(error));
        }
    }
    return (
        <div className="cmp-create-workspace">
            <div className="cmp-create-workspace-header">
                <HomeIcon className="cmp-create-workspace-icon" size={40} />
                <Typography type="h2">
                    Create New Workspace
                </Typography>
                <Typography>
                    Please create a new workspace to get started.
                </Typography>
            </div>
            <div className="cmp-create-workspace-content">
                <Form className="cmp-create-workspace-form" validationBehavior="aria" onSubmit={handleSubmit(onSubmit)}>
                    <TextField isInvalid={!!errors.name}>
                        <Label>Workspace Name</Label>
                        <Input placeholder="Enter your workspace name" {...register("name")} />
                        <FieldError>{errors.name?.message}</FieldError>
                    </TextField>
                    <TextField isInvalid={!!errors.incomePerMonth}>
                        <Label>Target Income</Label>
                        <Input placeholder="Enter your target income" {...register("incomePerMonth", {
                            setValueAs: (value) => value === "" ? null : Number(value)
                        })} />
                        <FieldError>{errors.incomePerMonth?.message}</FieldError>
                    </TextField>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <TextField className="select-box" isInvalid={!!errors.currency}>
                            <Controller name="currency" control={control} render={({ field }) => (
                                <Select name={field.name} value={field.value} onChange={field.onChange} onBlur={field.onBlur} placeholder="Enter your currency">
                                    <Label>Currency</Label>
                                    <Select.Trigger ref={field.ref}>
                                        <Select.Value />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover>
                                        <ListBox>
                                            <ListBox.Item id="USD">USD<ListBox.ItemIndicator /></ListBox.Item>
                                            <ListBox.Item id="EUR">EUR<ListBox.ItemIndicator /></ListBox.Item>
                                            <ListBox.Item id="INR">INR<ListBox.ItemIndicator /></ListBox.Item>
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
                            )} />
                            <FieldError>{errors.currency?.message}</FieldError>
                        </TextField>
                        <TextField defaultValue="1" isInvalid={!!errors.cycleStartDate}>
                            <Label>Month Start Date</Label>
                            <Input placeholder="Enter your month start date" type="number" min="1" max="28" {...register("cycleStartDate", {
                                valueAsNumber: true
                            })} />
                            <FieldError>{errors.cycleStartDate?.message}</FieldError>
                        </TextField>
                    </div>
                    <Button type="submit" className="w-full" isDisabled={createWorkspacePending}>
                        Create New Workspace
                    </Button>
                </Form>
            </div>
        </div>
    )
}