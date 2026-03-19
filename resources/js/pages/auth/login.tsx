import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthLayout from '@/layouts/auth-layout';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import { cn } from '@/lib/utils';

type Props = {
    status?: string;
    canResetPassword: boolean;
    canRegister: boolean;
};

function FieldLabel({
    htmlFor,
    children,
}: {
    htmlFor: string;
    children: React.ReactNode;
}) {
    return (
        <Label
            htmlFor={htmlFor}
            className="text-[0.7rem] font-medium uppercase tracking-[0.08em] text-muted-foreground"
        >
            {children}
        </Label>
    );
}

export default function Login({ status, canResetPassword, canRegister }: Props) {
    return (
        <AuthLayout
            title="Welcome back"
            description="Sign in to continue"
        >
            <Head title="Sign in" />

            {status && (
                <div className="mb-6 rounded-lg border border-border bg-accent/50 px-4 py-3 text-center text-sm text-foreground">
                    {status}
                </div>
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        {/* Email */}
                        <div className="flex flex-col gap-2">
                            <FieldLabel htmlFor="email">Email address</FieldLabel>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                required
                                autoFocus
                                tabIndex={1}
                                autoComplete="email"
                                placeholder="you@example.com"
                                className="bg-background/60 placeholder:text-muted-foreground/40"
                            />
                            <InputError message={errors.email} />
                        </div>

                        {/* Password */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <FieldLabel htmlFor="password">Password</FieldLabel>
                                {canResetPassword && (
                                    <a
                                        href={request().url}
                                        tabIndex={5}
                                        className="text-[0.7rem] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                                    >
                                        Forgot password?
                                    </a>
                                )}
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                tabIndex={2}
                                autoComplete="current-password"
                                placeholder="••••••••"
                                className="bg-background/60 placeholder:text-muted-foreground/40"
                            />
                            <InputError message={errors.password} />
                        </div>

                        {/* Remember me */}
                        <div className="flex items-center gap-2.5">
                            <Checkbox
                                id="remember"
                                name="remember"
                                tabIndex={3}
                            />
                            <Label
                                htmlFor="remember"
                                className="text-[0.7rem] font-medium uppercase tracking-[0.08em] text-muted-foreground cursor-pointer"
                            >
                                Remember me
                            </Label>
                        </div>

                        {/* Submit */}
                        <Button
                            type="submit"
                            className={cn(
                                'mt-2 w-full font-medium tracking-wide',
                                'shadow-[0_0_20px_-5px_oklch(0.67_0.19_245_/_0.4)]',
                                'hover:shadow-[0_0_28px_-4px_oklch(0.67_0.19_245_/_0.55)]',
                                'transition-shadow duration-200',
                            )}
                            tabIndex={4}
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Sign in
                        </Button>

                        {/* Register link */}
                        {canRegister && (
                            <p className="mt-1 text-center text-xs text-muted-foreground">
                                Don't have an account?{' '}
                                <a
                                    href={register().url}
                                    tabIndex={6}
                                    className="text-foreground underline-offset-4 transition-colors hover:underline"
                                >
                                    Sign up
                                </a>
                            </p>
                        )}
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
