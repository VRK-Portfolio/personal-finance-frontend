import { Button, FieldError, Form, Input, InputGroup, Label, Spinner, TextField } from '@heroui/react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router'
import './login.css';
import AuthSideBar from '../../components/auth-sidebar/auth-sidebar';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginType } from '../../@types/login.type';
import { useLogin } from '../../hooks/login.hook';

function Login() {
  const [isVisible, setIsVisible] = useState(false);
  const { onSubmit, error, isPending } = useLogin(); 
  const navigate = useNavigate();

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
        state: {
          loginSuccess: true
        }
      });
    }

  }
  return (
    <>
      <div className="pg-login">
        <div className="grid grid-cols-1 lg:grid-cols-2 h-screen ">
          <AuthSideBar />

          <div className="pg-login-form">
            <div className="pg-login-logo mb-10 block md:hidden">
              <Link to="/">
                <img className="dark:hidden" src="/logo.png" alt="Logo" width="150" height="100" />
                <img className="hidden dark:block" src="/logo-dark.png" alt="Logo" width="150" height="100" />
              </Link>
            </div>
            <p className="pg-login-form-pre">Personal Finance</p>
            <h2 className="pg-login-form-title">Login in to Ledger</h2>
            <p className="pg-login-form-sub-title">Welcome back. Continue with email and password.</p>
            <Form className="flex flex-col gap-10" validationBehavior="aria" onSubmit={handleSubmit(handleOnSubmit)}>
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
                      variant="ghost"
                      onPress={() => setIsVisible(!isVisible)}
                    >
                      {isVisible ? <Eye className="size-4 text-gray-900 dark:text-white" /> : <EyeOff className="size-4 text-gray-900 dark:text-white" />}
                    </Button>
                  </InputGroup.Suffix>
                </InputGroup>
                <FieldError>{errors.password?.message}</FieldError>
              </TextField>

              {error && <p role="alert" className="text-danger">Unable to log in. Please try again.</p>}

              <Button type="submit" isDisabled={isPending}>
                {
                  isPending && <><Spinner color='success' className="spinner-white" /> Logging in...</>
                }
                {!isPending && "Login"}
              </Button>
            </Form>
            <hr />
            <p className="text-center mt-4">
              New to Ledger? <Link to="/register" className="text-blue-500">Register <ArrowRight className="size-4 inline-block" /></Link>
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

export default Login
