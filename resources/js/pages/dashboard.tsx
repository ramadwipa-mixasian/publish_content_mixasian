import { Head, usePage } from '@inertiajs/react';

type Props = { today: string };

export default function Dashboard({ today }: Props) {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Home" />
            <section
                aria-labelledby="home-greeting"
                className="mx-auto w-full max-w-[1240px] px-4 pt-px pb-[27px] max-[360px]:px-[11px] min-[821px]:px-6 min-[821px]:pt-8 min-[821px]:pb-[34px] min-[1101px]:px-[38px]"
            >
                <h1
                    id="home-greeting"
                    className="text-[clamp(25px,3vw,36px)] leading-[1.18] font-[650] wrap-break-word"
                >
                    <span aria-hidden="true">👋</span> Hello {auth.user.name}
                </h1>
                <p className="mt-[5px] text-sm leading-[1.45] font-medium text-foreground/90 max-[620px]:text-[11.5px]">
                    {today}
                </p>
            </section>
        </>
    );
}

Dashboard.layout = { showDesktopHeader: false };
