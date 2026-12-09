import { FieldError, Form, Input, Label, TextField, Typography, Button, Select, ListBox, toast } from "@heroui/react"
import { HomeIcon } from "lucide-react"
import './create-workspace.css'
import { useForm } from "react-hook-form"
import { createWorkspaceSchema, type CreateWorkspaceType} from "../../@types/workspace.type"
import { zodResolver } from "@hookform/resolvers/zod"
import { useCreateWorkspace } from "../../hooks/workspace.hook"
import { extractApiErrorMessage } from "../../libs/api"

type CreateWorkspaceFormProps = {
    onSuccess?: () => void;
};
export const CreateWorkspace = ({ onSuccess }: CreateWorkspaceFormProps) => {
    const { createWorkspace, createWorkspacePending } = useCreateWorkspace();
    const {register, formState: { errors }, handleSubmit } = useForm<CreateWorkspaceType>({
        resolver: zodResolver(createWorkspaceSchema),
        defaultValues: {
            budgetRule: "50-30-20",
            currency: "INR",
            cycleStartDate: 1,
            monthlyIncomeTarget: null,
            name: ""
        }
    })

    const onSubmit = async (data: CreateWorkspaceType) => {
        try {
            const response = await createWorkspace(data);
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
            <hr />
            <div className="cmp-create-workspace-content">
                <Form className="cmp-create-workspace-form" validationBehavior="aria" onSubmit={handleSubmit(onSubmit)}>
                    <TextField isInvalid={!!errors.name}>
                        <Label>Workspace Name</Label>
                        <Input placeholder="Enter your workspace name" {...register("name")} />
                        <FieldError>{errors.name?.message}</FieldError>
                    </TextField>
                    <TextField isInvalid={!!errors.monthlyIncomeTarget}>
                        <Label>Target Income</Label>
                        <Input placeholder="Enter your target income" {...register("monthlyIncomeTarget", {
                            setValueAs: (value) => value === "" ? null : Number(value)
                        })} />
                        <FieldError>{errors.monthlyIncomeTarget?.message}</FieldError>
                    </TextField>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <TextField className="select-box" isInvalid={!!errors.currency}>
                            <Select placeholder="Enter your currency" defaultValue="INR">
                                <Label>Currency</Label>
                                <Select.Trigger>
                                    <Select.Value {...register("currency")} />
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