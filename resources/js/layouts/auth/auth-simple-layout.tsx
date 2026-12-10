import { Link } from '@inertiajs/react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <main className="grid min-h-svh bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <aside className="relative hidden overflow-hidden border-r border-white/10 bg-[#171a21] text-[#f6f7fb] lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-11 xl:px-16 xl:py-14">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,#372846,transparent_66%)]"
                />
                <Link
                    href={home()}
                    className="relative w-fit rounded transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#d9ccff] focus-visible:outline-none"
                >
                    <img
                        src="/mixasian-logo.png"
                        alt="Mixasian"
                        className="h-8 w-auto"
                    />
                </Link>
                <p className="relative max-w-md text-4xl leading-[1.12] font-semibold tracking-tight text-balance xl:text-5xl">
                    Manage client content and schedules.
                </p>
            </aside>

            <div className="flex min-w-0 items-center justify-center px-6 py-10 sm:px-10 lg:py-14">
                <div className="w-full max-w-sm">
                    <Link
                        href={home()}
                        className="mb-8 inline-flex rounded transition-colors hover:bg-hover-surface focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
                    >
                        <img
                            src="/mixasian-logo.png"
                            alt="Mixasian"
                            className="h-7 w-auto"
                        />
                    </Link>
                    <div className="mb-7 space-y-2.5">
                        <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                            {title}
                        </h1>
                        {description && (
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>
                    {children}
                </div>
            </div>
        </main>
    );
}
