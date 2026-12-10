import { Link } from '@inertiajs/react';
import {
    CalendarPlus,
    ChevronLeft,
    ChevronRight,
    Image,
    Plus,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { show } from '@/routes/clients';
import type {
    ClientAgenda,
    ClientDraft,
    DraftChoice,
} from '@/types/client-content';
import { formats } from '@/types/client-content';

export function ClientAgendaView({
    clientId,
    agenda,
    active,
    selectedDraft,
    hasUnscheduledDrafts,
    onAdd,
    onChoose,
    onPreview,
}: {
    clientId: number;
    agenda: ClientAgenda;
    active: boolean;
    selectedDraft: DraftChoice | null;
    hasUnscheduledDrafts: boolean;
    onAdd: (slot: string | null) => void;
    onChoose: (slot: string) => void;
    onPreview: (draft: ClientDraft) => void;
}) {
    const slots = agenda.days.flatMap((day) => day.slots);
    const planned = slots.filter((slot) => slot.content).length;
    const open = slots.filter((slot) => slot.available).length;

    return (
        <section
            aria-labelledby="weekly-agenda"
            className="grid gap-4 min-[821px]:rounded-lg min-[821px]:border min-[821px]:bg-card min-[821px]:p-4"
        >
            <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b pb-3 min-[821px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] min-[821px]:gap-3">
                <div>
                    <h2 id="weekly-agenda" className="text-lg font-semibold">
                        Weekly agenda
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        {planned} planned · {open} open
                    </p>
                </div>
                <div
                    className="order-last col-span-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border bg-muted/50 p-1.5 min-[821px]:order-0 min-[821px]:col-span-1"
                    role="group"
                    aria-label="Publishing week"
                >
                    <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="size-8"
                    >
                        <Link
                            href={show(clientId, {
                                query: {
                                    week: agenda.previous,
                                    draft: selectedDraft?.id,
                                },
                            })}
                            aria-label="Previous week"
                        >
                            <ChevronLeft />
                        </Link>
                    </Button>
                    <div className="min-w-0 px-1 text-center">
                        <p className="text-xs font-semibold">{agenda.label}</p>
                        <p className="text-[10px] text-muted-foreground">
                            WITA
                        </p>
                    </div>
                    <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="size-8"
                    >
                        <Link
                            href={show(clientId, {
                                query: {
                                    week: agenda.next,
                                    draft: selectedDraft?.id,
                                },
                            })}
                            aria-label="Next week"
                        >
                            <ChevronRight />
                        </Link>
                    </Button>
                </div>
                {active && !selectedDraft && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="justify-self-end"
                        onClick={() => onAdd(null)}
                    >
                        <Plus /> Add content
                    </Button>
                )}
            </header>

            {selectedDraft && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-ring/40 bg-primary/10 p-3">
                    <p className="min-w-0 text-sm wrap-anywhere">
                        Choose an open slot for{' '}
                        <strong>{selectedDraft.title}</strong>.
                    </p>
                    <Button asChild size="sm" variant="ghost">
                        <Link
                            href={show(clientId, {
                                query: { week: agenda.start },
                            })}
                        >
                            Cancel selection
                        </Link>
                    </Button>
                </div>
            )}

            {agenda.days.length === 0 && (
                <div className="rounded-lg border bg-card p-8 text-center">
                    <p className="font-medium">No slots prepared this week</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Weekly slots are configured in Detail Account.
                    </p>
                </div>
            )}

            <div className="grid gap-5 min-[821px]:gap-[23px]">
                {agenda.days.map((day) => {
                    const plannedCount = day.slots.filter(
                        (slot) => slot.content,
                    ).length;
                    const openCount = day.slots.filter(
                        (slot) => slot.available,
                    ).length;
                    const summary = [
                        plannedCount > 0 ? plannedCount + ' planned' : '',
                        openCount > 0 ? openCount + ' open' : '',
                    ]
                        .filter(Boolean)
                        .join(' · ');

                    return (
                        <section
                            key={day.date}
                            className="overflow-hidden rounded-lg border bg-background dark:border-[#3c4453] dark:bg-[#12161d]"
                        >
                            <header className="flex min-w-0 items-center justify-between gap-2 border-b bg-muted px-2 py-[7px] min-[821px]:gap-2.5 min-[821px]:px-[13px] min-[821px]:py-[9px] dark:bg-[#212631]">
                                <h3 className="flex min-w-0 items-center gap-2 text-[15px] font-semibold min-[821px]:gap-2.5 min-[821px]:text-[17px]">
                                    <time
                                        dateTime={day.date}
                                        className="grid h-[39px] w-[38px] shrink-0 place-content-center justify-items-center gap-0.5 rounded-md border border-ring/40 bg-primary/10 leading-none text-primary min-[821px]:h-[43px] min-[821px]:w-[42px]"
                                    >
                                        <strong className="text-base tabular-nums min-[821px]:text-lg">
                                            {day.dayNumber}
                                        </strong>
                                        <span className="text-[9px] font-bold uppercase">
                                            {day.month}
                                        </span>
                                    </time>
                                    {day.day}
                                </h3>
                                {summary && (
                                    <p className="text-right text-[10px] font-semibold text-muted-foreground min-[821px]:text-[11px]">
                                        {summary}
                                    </p>
                                )}
                            </header>
                            <div className="grid min-w-0 gap-2 p-1.5 min-[821px]:p-2.5">
                                {day.slots.map(
                                    ({ slot, time, available, content }) =>
                                        content ? (
                                            <AgendaDraft
                                                key={slot}
                                                time={time}
                                                draft={content}
                                                onClick={() =>
                                                    onPreview(content)
                                                }
                                            />
                                        ) : (
                                            <div
                                                key={slot}
                                                className="flex min-h-[66px] min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border bg-card py-2 pr-2.5 pl-3"
                                            >
                                                <div>
                                                    <p className="text-sm font-bold tabular-nums">
                                                        {time}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {available
                                                            ? 'Open slot'
                                                            : 'Past slot'}
                                                    </p>
                                                </div>
                                                {active && available && (
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {selectedDraft ? (
                                                            <Button
                                                                size="sm"
                                                                aria-label={
                                                                    'Add draft to ' +
                                                                    slot
                                                                }
                                                                onClick={() =>
                                                                    onChoose(
                                                                        slot,
                                                                    )
                                                                }
                                                            >
                                                                <CalendarPlus />{' '}
                                                                Add to slot
                                                            </Button>
                                                        ) : (
                                                            <>
                                                                {hasUnscheduledDrafts && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        aria-label={
                                                                            'Choose draft for ' +
                                                                            slot
                                                                        }
                                                                        onClick={() =>
                                                                            onChoose(
                                                                                slot,
                                                                            )
                                                                        }
                                                                    >
                                                                        <CalendarPlus />{' '}
                                                                        Choose
                                                                        draft
                                                                    </Button>
                                                                )}
                                                                <Button
                                                                    size="sm"
                                                                    variant="secondary"
                                                                    aria-label={
                                                                        'Add content on ' +
                                                                        slot
                                                                    }
                                                                    onClick={() =>
                                                                        onAdd(
                                                                            slot,
                                                                        )
                                                                    }
                                                                >
                                                                    <Plus /> Add
                                                                    content
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        ),
                                )}
                            </div>
                        </section>
                    );
                })}
            </div>
        </section>
    );
}

function AgendaDraft({
    time,
    draft,
    onClick,
}: {
    time: string;
    draft: ClientDraft;
    onClick: () => void;
}) {
    const image =
        draft.coverUrl ?? draft.media.find((asset) => !asset.video)?.url;

    return (
        <Button
            variant="outline"
            onClick={onClick}
            className="grid h-auto min-w-0 grid-cols-[minmax(0,1fr)_20px] items-center gap-x-2 gap-y-0 bg-card p-1.5 text-left whitespace-normal min-[821px]:grid-cols-[clamp(170px,20vw,224px)_minmax(0,1fr)_24px] min-[821px]:gap-x-4 min-[821px]:p-2"
        >
            <span className="col-span-2 grid h-[clamp(138px,44vw,220px)] min-w-0 place-items-center overflow-hidden rounded-md bg-muted min-[821px]:col-span-1 min-[821px]:h-[129px]">
                {image ? (
                    <img
                        src={image}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                    />
                ) : (
                    <Image
                        className="size-8 text-muted-foreground"
                        aria-hidden="true"
                    />
                )}
            </span>
            <span className="grid min-w-0 gap-1.5 p-1">
                <span className="text-xs text-muted-foreground">
                    <strong className="text-foreground tabular-nums">
                        {time}
                    </strong>{' '}
                    · {formats[draft.format].label}
                </span>
                <strong className="text-[clamp(16px,1.55vw,22px)] leading-tight wrap-anywhere">
                    {draft.title}
                </strong>
                <Badge
                    variant="outline"
                    className="justify-self-start capitalize"
                >
                    {draft.status}
                </Badge>
            </span>
            <ChevronRight
                className="text-muted-foreground"
                aria-hidden="true"
            />
        </Button>
    );
}
