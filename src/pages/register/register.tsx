import { Link, useNavigate } from "react-router";
import { Button, FieldError, Form, Input, InputGroup, Label, Spinner, TextField, toast } from "@heroui/react";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import AuthSideBar from "../../components/auth-sidebar/auth-sidebar";
import { useForm } from "react-hook-form";
import { registerSchema, type RegisterFormType } from "../../@types/register.type";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRegister } from "../../hooks/register.hook";
import { extractApiErrorMessage } from "../../libs/api";


const Register = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [isConfirmVisible, setIsConfirmVisible] = useState(false);
    const {  isPending, onSubmit, error } = useRegister();
    const navigate = useNavigate();
    const {register, formState: {errors}, handleSubmit} = useForm<RegisterFormType>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            fullName: "",
            email: "",
            password: "",
            confirmPassword: ""
        }
    })

    const handleRegister = async (values: RegisterFormType) => {
        try {
            const response = await onSubmit(values);
            if(response.success) {
                navigate("/app/dashboard");
            }
        } catch  {
            const errorMessage = extractApiErrorMessage(error);
            const registerToast = toast("Registration Failed", {
                variant: "danger",
                description: errorMessage,
                actionProps: {
                    onClick: () => toast.close(registerToast)
                }
            })
        }
    };
    return (
        <div className="auth-page">
            <div className="auth-layout">
                <AuthSideBar />

                <div className="auth-form-panel">
                    <div className="mb-10 block lg:hidden">
                        <Link to="/">
                            <img className="dark:hidden" src="/logo.png" alt="Logo" width="150" height="100" />
                            <img className="hidden dark:block" src="/logo-dark.png" alt="Logo" width="150" height="100" />
                        </Link>
                    </div>
                    <p className="app-eyebrow">A clearer financial picture</p>
                    <h1 className="auth-title">Create your account</h1>
                    <p className="auth-subtitle">Start organizing your income, spending, and financial goals.</p>
                    <Form className="flex flex-col gap-5" validationBehavior="aria" onSubmit={handleSubmit(handleRegister)}>
                        <TextField isRequired isInvalid={!!errors.fullName}>
                            <Label htmlFor="fullName">Full Name</Label>
                            <Input id="fullName" type="text" placeholder="Enter your Full Name" {...register("fullName")} />
                            <FieldError>{errors.fullName?.message}</FieldError>
                        </TextField>

                        <TextField isRequired isInvalid={!!errors.email}>
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" type="email" placeholder="Enter your Email" {...register("email")} />
                            <FieldError>{errors.email?.message}</FieldError>
                        </TextField>

                        <TextField isRequired isInvalid={!!errors.password}>
                            <Label htmlFor="password">Password</Label>
                            <InputGroup>
                                <InputGroup.Input id="password" type={isVisible ? "text" : "password"} placeholder="Enter your Password" {...register("password")} />
                                <InputGroup.Suffix className="pe-0">
                                    <Button
                                        isIconOnly
                                        aria-label={isVisible ? "Hide password" : "Show password"}
                                        size="sm"
                                        variant="tertiary"
                                        onPress={() => setIsVisible(!isVisible)}
                                    >
                                        {isVisible ? <Eye className="size-4 text-gray-900 dark:text-white" /> : <EyeOff className="size-4 text-gray-900 dark:text-white" />}
                                    </Button>
                                </InputGroup.Suffix>
                            </InputGroup>
                            <FieldError>{errors.password?.message}</FieldError>
                        </TextField>

                        <TextField isRequired isInvalid={!!errors.confirmPassword}>
                            <Label htmlFor="confirmPassword">Confirm Password</Label>
                            <InputGroup>
                                <InputGroup.Input id="confirmPassword" type={isConfirmVisible ? "text" : "password"} placeholder="Enter your Password" {...register("confirmPassword")} />
                                <InputGroup.Suffix className="pe-0">
                                    <Button
                                        isIconOnly
                                        aria-label={isConfirmVisible ? "Hide password" : "Show password"}
                                        size="sm"
                                        variant="tertiary"
                                        onPress={() => setIsConfirmVisible(!isConfirmVisible)}
                                    >
                                        {isConfirmVisible ? <Eye className="size-4 text-gray-900 dark:text-white" /> : <EyeOff className="size-4 text-gray-900 dark:text-white" />}
                                    </Button>
                                </InputGroup.Suffix>
                            </InputGroup>
                            <FieldError>{errors.confirmPassword?.message}</FieldError>
                        </TextField>
                        {/* {error && <p role="alert" className="text-danger">{isAxiosError<{ message?: string }>(error) ? error.response?.data?.message ?? error.message : error.message}</p>} */}
                        <Button type="submit" variant="primary" className="mt-2 w-full" isDisabled={isPending}>
                            {isPending? <Spinner className="spinner-white" />: ''}
                            {isPending ? "Registering..." : "Register"}
                        </Button>
                    </Form>
                    <p className="mt-7 border-t border-gray-100 pt-5 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
                        Already have an account? <Link to="/login" className="font-semibold text-blue-700 underline-offset-4 hover:underline dark:text-blue-300">Sign in <ArrowRight className="inline-block size-4" aria-hidden="true" /></Link>
                    </p>
                </div>
            </div>
        </div>
    )
}


export default Register;
