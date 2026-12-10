import { Form, Head } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import InputError from '@/components/input-error';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canRegister: boolean;
    canResetPassword: boolean;
};

export default function Login({
    status,
    canRegister,
    canResetPassword,
}: Props) {
    return (
        <>
            <Head title="Sign in" />

            {status && (
                <p
                    role="status"
                    className="mb-6 rounded-lg border border-emerald-600/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
                >
                    {status}
                </p>
            )}

            <PasskeyVerify />

            <Form
                {...store.form()}
                resetOnError={['password']}
                resetOnSuccess={['password']}
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="email">Email address</Label>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                required
                                autoComplete="username"
                                placeholder="you@example.com"
                                className="h-11 bg-background"
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={
                                    errors.email
                                        ? 'login-email-error'
                                        : undefined
                                }
                            />
                            <InputError
                                id="login-email-error"
                                message={errors.email}
                                role="alert"
                            />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center justify-between gap-3">
                                <Label htmlFor="password">Password</Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="text-sm"
                                    >
                                        Forgot password?
                                    </TextLink>
                                )}
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                className="h-11 bg-background"
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={
                                    errors.password
                                        ? 'login-password-error'
                                        : undefined
                                }
                            />
                            <InputError
                                id="login-password-error"
                                message={errors.password}
                                role="alert"
                            />
                        </div>

                        <div className="flex items-center gap-2.5">
                            <Checkbox id="remember" name="remember" />
                            <Label
                                htmlFor="remember"
                                className="cursor-pointer transition-colors hover:text-primary"
                            >
                                Keep me signed in
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            className="mt-1 h-11 w-full"
                            disabled={processing}
                            data-test="login-button"
                        >
                            {processing ? (
                                <>
                                    <Spinner />
                                    Signing in…
                                </>
                            ) : (
                                <>
                                    Sign in
                                    <ArrowRight
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </>
                            )}
                        </Button>
                    </>
                )}
            </Form>

            {canRegister && (
                <p className="mt-6 text-center text-sm text-muted-foreground">
                    Need a local account?{' '}
                    <TextLink href={register()}>Create one</TextLink>
                </p>
            )}
        </>
    );
}

Login.layout = {
    title: 'Sign in to Mixasian Publish',
    description:
        'Enter your email address and password to access your workspace.',
};
