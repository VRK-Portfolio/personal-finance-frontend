import { Button, FieldError, Form, Input, InputGroup, Label, Spinner, TextField } from '@heroui/react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router'
import AuthSideBar from '../../components/auth-sidebar/auth-sidebar';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginType } from '../../@types/login.type';
import { useLogin } from '../../hooks/login.hook';

function Login() {
  const [isVisible, setIsVisible] = useState(false);
  const { onSubmit, error, isPending } = useLogin(); 
  const navigate = useNavigate();
  const { state } = useLocation();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Clear again after protected query observers have unmounted.
    queryClient.clear();
  }, [queryClient]);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginType>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  })

  const handleOnSubmit = async(data: LoginType) => {
    const submit = await onSubmit(data);

    if(submit.success) {
      navigate('/app/dashboard', {
        replace: true,
        state: {
          loginSuccess: true
        }
      });
    }

  }
  return (
    <>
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
            <p className="app-eyebrow">Personal finance, in perspective</p>
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">Sign in to Ledger to continue with your finances.</p>
            {state?.sessionExpired === true && <p role="status" className="app-notice mb-5">Your session has expired. Please log in again to continue.</p>}
            <Form className="flex flex-col gap-5" validationBehavior="aria" onSubmit={handleSubmit(handleOnSubmit)}>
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

              {error && <p role="alert" className="text-danger">Unable to log in. Please try again.</p>}

              <Button type="submit" variant="primary" className="mt-2 w-full" isDisabled={isPending}>
                {
                  isPending && <><Spinner color='success' className="spinner-white" /> Logging in...</>
                }
                {!isPending && "Login"}
              </Button>
            </Form>
            <p className="mt-7 border-t border-gray-100 pt-5 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
              New to Ledger? <Link to="/register" className="font-semibold text-blue-700 underline-offset-4 hover:underline dark:text-blue-300">Create an account <ArrowRight className="inline-block size-4" aria-hidden="true" /></Link>
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

export default Login
