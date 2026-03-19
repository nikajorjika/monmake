import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthLayout from '@/layouts/auth-layout';
import { login } from '@/routes';
import { store } from '@/routes/register';
import { cn } from '@/lib/utils';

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

export default function Register() {
    return (
        <AuthLayout
            title="Get started free"
            description="Create your account and start enhancing"
        >
            <Head title="Create account" />

            {/* Starter credits callout */}
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-app-accent/20 bg-app-accent/5 px-3.5 py-2.5">
                <span className="size-1.5 shrink-0 rounded-full bg-app-accent" />
                <p className="text-[0.7rem] text-muted-foreground">
                    You'll receive <span className="font-medium text-foreground">10 free credits</span> on sign-up — no payment required
                </p>
            </div>

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-4"
            >
                {({ processing, errors }) => (
                    <>
                        {/* Name */}
                        <div className="flex flex-col gap-2">
                            <FieldLabel htmlFor="name">Full name</FieldLabel>
                            <Input
                                id="name"
                                type="text"
                                required
                                autoFocus
                                tabIndex={1}
                                autoComplete="name"
                                name="name"
                                placeholder="Your name"
                                className="bg-background/60 placeholder:text-muted-foreground/40"
                            />
                            <InputError message={errors.name} />
                        </div>

                        {/* Email */}
                        <div className="flex flex-col gap-2">
                            <FieldLabel htmlFor="email">Email address</FieldLabel>
                            <Input
                                id="email"
                                type="email"
                                required
                                tabIndex={2}
                                autoComplete="email"
                                name="email"
                                placeholder="you@example.com"
                                className="bg-background/60 placeholder:text-muted-foreground/40"
                            />
                            <InputError message={errors.email} />
                        </div>

                        {/* Password */}
                        <div className="flex flex-col gap-2">
                            <FieldLabel htmlFor="password">Password</FieldLabel>
                            <PasswordInput
                                id="password"
                                required
                                tabIndex={3}
                                autoComplete="new-password"
                                name="password"
                                placeholder="••••••••"
                                className="bg-background/60 placeholder:text-muted-foreground/40"
                            />
                            <InputError message={errors.password} />
                        </div>

                        {/* Confirm password */}
                        <div className="flex flex-col gap-2">
                            <FieldLabel htmlFor="password_confirmation">Confirm password</FieldLabel>
                            <PasswordInput
                                id="password_confirmation"
                                required
                                tabIndex={4}
                                autoComplete="new-password"
                                name="password_confirmation"
                                placeholder="••••••••"
                                className="bg-background/60 placeholder:text-muted-foreground/40"
                            />
                            <InputError message={errors.password_confirmation} />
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
                            tabIndex={5}
                            data-test="register-user-button"
                        >
                            {processing && <Spinner />}
                            Create account
                        </Button>

                        {/* Login link */}
                        <p className="mt-1 text-center text-xs text-muted-foreground">
                            Already have an account?{' '}
                            <a
                                href={login().url}
                                tabIndex={6}
                                className="text-foreground underline-offset-4 transition-colors hover:underline"
                            >
                                Sign in
                            </a>
                        </p>
                    </>
                )}
            </Form>
        </AuthLayout>
    );
}
