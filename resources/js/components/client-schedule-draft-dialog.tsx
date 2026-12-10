import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { schedule } from '@/routes/clients/content';
import type { DraftChoice } from '@/types/client-content';
import { formats } from '@/types/client-content';

export function ClientScheduleDraftDialog({
    clientId,
    slot,
    drafts,
    selectedDraft,
    onClose,
}: {
    clientId: number;
    slot: string;
    drafts: DraftChoice[];
    selectedDraft: DraftChoice | null;
    onClose: () => void;
}) {
    const [draftId, setDraftId] = useState(
        selectedDraft ? String(selectedDraft.id) : '',
    );
    const form = useForm({ slot, from_unscheduled: selectedDraft === null });

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open && !form.processing) onClose();
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {selectedDraft ? 'Schedule draft' : 'Choose draft'}
                    </DialogTitle>
                    <DialogDescription className="wrap-anywhere">
                        {selectedDraft ? selectedDraft.title + ' · ' : ''}
                        {slot} WITA
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="grid gap-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (draftId)
                            form.put(
                                schedule.url({
                                    client: clientId,
                                    contentItem: Number(draftId),
                                }),
                                { onSuccess: onClose, preserveScroll: true },
                            );
                    }}
                >
                    {!selectedDraft && (
                        <div className="grid gap-2">
                            <Label htmlFor="schedule-draft">
                                Unscheduled draft
                            </Label>
                            <Select
                                value={draftId}
                                onValueChange={setDraftId}
                                disabled={form.processing}
                            >
                                <SelectTrigger
                                    id="schedule-draft"
                                    className="w-full"
                                >
                                    <SelectValue placeholder="Select a draft" />
                                </SelectTrigger>
                                <SelectContent>
                                    {drafts.map((draft) => (
                                        <SelectItem
                                            key={draft.id}
                                            value={String(draft.id)}
                                        >
                                            {draft.title} ·{' '}
                                            {formats[draft.format].label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    <InputError role="alert" message={form.errors.slot} />
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={form.processing}
                            >
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            type="submit"
                            disabled={form.processing || !draftId}
                        >
                            Add draft to slot
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
