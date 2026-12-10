import { Form, useForm } from '@inertiajs/react';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { update as updateStatus } from '@/routes/clients/status';
import { update as updateSchedule } from '@/routes/clients/weekly-schedule';
import type { ClientSummary, ScheduleDay } from '@/types/client-content';
import { weekdays } from '@/types/client-content';

export function ClientWeeklySchedule({
    client,
    weeklySchedule,
    canManage,
}: {
    client: ClientSummary;
    weeklySchedule: ScheduleDay[];
    canManage: boolean;
}) {
    const form = useForm({ days: weeklySchedule });

    return (
        <div className="grid gap-4">
            <form
                className="rounded-lg border bg-card p-3 min-[821px]:p-5"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(updateSchedule.url(client.id), {
                        preserveScroll: true,
                    });
                }}
            >
                <div className="mb-3 flex items-center justify-between gap-3 min-[821px]:mb-[17px]">
                    <h2 className="text-[17px] font-semibold min-[821px]:text-xl">
                        Weekly schedule
                    </h2>
                    <Badge
                        variant="secondary"
                        className="rounded-[5px] bg-muted px-3 py-1 text-[11px]"
                    >
                        WITA
                    </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 min-[561px]:grid-cols-4 min-[1161px]:grid-cols-7">
                    {form.data.days.map((settings, index) => (
                        <ScheduleDayCard
                            key={weekdays[index]}
                            day={weekdays[index]}
                            settings={settings}
                            editable={canManage}
                            processing={form.processing}
                            onChange={(next) =>
                                form.setData(
                                    'days',
                                    form.data.days.map((item, position) =>
                                        position === index ? next : item,
                                    ),
                                )
                            }
                        />
                    ))}
                </div>
                <InputError
                    className="mt-2"
                    message={Object.values(form.errors)[0]}
                />
                {canManage && (
                    <Button
                        className="mt-4"
                        type="submit"
                        disabled={form.processing || !form.isDirty}
                    >
                        Save weekly schedule
                    </Button>
                )}
            </form>

            <section
                aria-labelledby="client-status-heading"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 sm:p-5"
            >
                <div>
                    <h2 id="client-status-heading" className="font-semibold">
                        Account status
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {client.is_active ? 'Active' : 'Inactive'}
                    </p>
                </div>
                {canManage && (
                    <Form
                        {...updateStatus.form(client.id)}
                        options={{ preserveScroll: true }}
                    >
                        {({ processing }) => (
                            <>
                                <Input
                                    name="is_active"
                                    type="hidden"
                                    value={client.is_active ? '0' : '1'}
                                />
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={processing}
                                >
                                    {client.is_active
                                        ? 'Deactivate account'
                                        : 'Reactivate account'}
                                </Button>
                            </>
                        )}
                    </Form>
                )}
            </section>
        </div>
    );
}

function ScheduleDayCard({
    day,
    settings,
    editable,
    processing,
    onChange,
}: {
    day: string;
    settings: ScheduleDay;
    editable: boolean;
    processing: boolean;
    onChange: (value: ScheduleDay) => void;
}) {
    const [time, setTime] = useState('');
    const [open, setOpen] = useState(false);
    const canAdd =
        time !== '' &&
        !settings.times.includes(time) &&
        settings.times.length < 22;

    function addTime() {
        if (!canAdd) return;
        onChange({ ...settings, times: [...settings.times, time].sort() });
        setOpen(false);
    }

    return (
        <section
            aria-label={day}
            className="flex min-h-[183px] min-w-0 flex-col rounded-[7px] border bg-muted/50 px-2 pt-2 pb-2 min-[561px]:min-h-[205px] min-[821px]:p-2.5 min-[1161px]:min-h-[272px] dark:bg-[#1a1e26]"
        >
            <h3 className="text-center text-sm font-semibold wrap-anywhere">
                {day}
            </h3>
            <Button
                type="button"
                role="switch"
                aria-label={day + ' schedule'}
                aria-checked={settings.enabled}
                variant="ghost"
                size="sm"
                disabled={!editable || processing}
                onClick={() =>
                    onChange({ ...settings, enabled: !settings.enabled })
                }
                className={cn(
                    'mt-1 h-11 min-w-0 gap-2 px-1 text-[11px] font-semibold disabled:opacity-100 min-[821px]:h-9',
                    !settings.enabled && 'text-muted-foreground',
                )}
            >
                <span aria-hidden="true">
                    {settings.enabled ? 'On' : 'Off'}
                </span>
                <span
                    aria-hidden="true"
                    className={cn(
                        'flex h-[18px] w-[33px] shrink-0 items-center rounded-full bg-muted-foreground/25 p-[3px] dark:bg-[#2d323d]',
                        settings.enabled &&
                            'justify-end bg-ring/55 dark:bg-[#475777]',
                    )}
                >
                    <span
                        className={cn(
                            'size-3 rounded-full bg-muted-foreground',
                            settings.enabled &&
                                'bg-background dark:bg-foreground',
                        )}
                    />
                </span>
            </Button>

            <ul className="mt-1 mb-2.5 grid flex-1 content-start gap-1 border-t pt-2 text-xs tabular-nums min-[561px]:mt-2 min-[561px]:pt-3">
                {settings.times.length ? (
                    settings.times.map((scheduledTime) => (
                        <li
                            key={scheduledTime}
                            className="flex min-h-6 items-center justify-between gap-1"
                        >
                            <time dateTime={scheduledTime}>
                                {scheduledTime}
                            </time>
                            {editable && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-6"
                                    disabled={processing}
                                    aria-label={
                                        'Remove ' + scheduledTime + ' on ' + day
                                    }
                                    onClick={() =>
                                        onChange({
                                            ...settings,
                                            times: settings.times.filter(
                                                (item) =>
                                                    item !== scheduledTime,
                                            ),
                                        })
                                    }
                                >
                                    <X className="size-3.5" />
                                </Button>
                            )}
                        </li>
                    ))
                ) : (
                    <li className="text-muted-foreground">No times yet</li>
                )}
            </ul>

            {editable && (
                <Dialog
                    open={open}
                    onOpenChange={(next) => {
                        if (next) setTime('');
                        setOpen(next);
                    }}
                >
                    <DialogTrigger asChild>
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            aria-label={'Add time on ' + day}
                            className="h-11 justify-start gap-1.5 px-1.5 text-[11px] min-[821px]:h-9 dark:bg-[#222731]"
                            disabled={processing || settings.times.length >= 22}
                        >
                            <Plus className="size-3.5" /> Add time
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add time</DialogTitle>
                            <DialogDescription>{day} · WITA</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-2">
                            <Label htmlFor={'time-' + day}>Time (WITA)</Label>
                            <Input
                                id={'time-' + day}
                                type="time"
                                step={60}
                                value={time}
                                onChange={(event) =>
                                    setTime(event.currentTarget.value)
                                }
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        addTime();
                                    }
                                }}
                            />
                            <InputError
                                message={
                                    settings.times.includes(time)
                                        ? 'This time is already on ' + day + '.'
                                        : undefined
                                }
                            />
                        </div>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="outline">
                                    Cancel
                                </Button>
                            </DialogClose>
                            <Button
                                type="button"
                                onClick={addTime}
                                disabled={!canAdd}
                            >
                                Add time
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </section>
    );
}
