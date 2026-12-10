import { Form, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarPlus,
    Ellipsis,
    Pencil,
    Trash2,
    Link2,
    Plus,
} from 'lucide-react';
import { useState } from 'react';
import { ClientAgendaView } from '@/components/client-agenda';
import { ClientContentPreview } from '@/components/client-content-preview';
import { ClientDraftDialog } from '@/components/client-draft-dialog';
import { ClientMetaAccounts } from '@/components/client-meta-accounts';
import { ClientMetaManagement } from '@/components/client-meta-management';
import { ClientScheduleDraftDialog } from '@/components/client-schedule-draft-dialog';
import { ClientWeeklySchedule } from '@/components/client-weekly-schedule';
import { Badge } from '@/components/ui/badge';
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRowHeader,
} from '@/components/ui/table';
import {
    WorkspacePage,
    WorkspacePagination,
} from '@/components/workspace-page';
import type { PageData } from '@/components/workspace-page';
import { index, show } from '@/routes/clients';
import { destroy } from '@/routes/clients/content';
import type {
    ClientDraft,
    ClientTab,
    ClientWorkspace,
} from '@/types/client-content';
import { formats, platforms } from '@/types/client-content';

const tabs: { key: ClientTab; label: string }[] = [
    { key: 'publish', label: 'Publish' },
    { key: 'content', label: 'Content' },
    { key: 'detail', label: 'Detail Account' },
    { key: 'meta', label: 'Manage Meta' },
];

export default function ShowClient({
    client,
    connection,
    metaAccount,
    metaManagement,
    canManage,
    tab,
    weeklySchedule,
    agenda,
    contents,
    selectedDraft,
    unscheduledDrafts,
}: ClientWorkspace) {
    const [draft, setDraft] = useState<{
        slot: string | null;
        item?: ClientDraft;
    } | null>(null);
    const [draftToDelete, setDraftToDelete] = useState<ClientDraft | null>(
        null,
    );
    const [chosenSlot, setChosenSlot] = useState<string | null>(null);
    const [preview, setPreview] = useState<ClientDraft | null>(null);
    const availableTabs = canManage
        ? tabs
        : tabs.filter(({ key }) => key !== 'meta');
    const connectionLabel = connection
        ? connection.needs_reconnect
            ? 'Reconnect required'
            : 'Connected'
        : 'Not connected';

    return (
        <WorkspacePage
            title={client.name}
            action={
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="ghost">
                        <Link href={index()}>
                            <ArrowLeft /> Client Account
                        </Link>
                    </Button>
                    {canManage && tab !== 'meta' && (
                        <Button asChild variant="outline">
                            <Link
                                href={show(client.id, {
                                    query: { tab: 'meta' },
                                })}
                            >
                                <Link2 />{' '}
                                {connection ? 'Manage Meta' : 'Connect Meta'}
                            </Link>
                        </Button>
                    )}
                </div>
            }
        >
            {tab !== 'detail' && tab !== 'meta' && (
                <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <Badge
                        variant={
                            connection && !connection.needs_reconnect
                                ? 'secondary'
                                : 'outline'
                        }
                    >
                        {connectionLabel}
                    </Badge>
                    {connection && (
                        <span className="wrap-anywhere">
                            {connection.facebook_page_name} · @
                            {connection.instagram_username}
                        </span>
                    )}
                    {!client.is_active && (
                        <Badge variant="outline">Inactive</Badge>
                    )}
                </div>
            )}

            <nav
                aria-label="Client account sections"
                className="mb-5 flex flex-wrap gap-1 border-b pb-2"
            >
                {availableTabs.map(({ key, label }) => (
                    <Button
                        key={key}
                        asChild
                        variant={tab === key ? 'secondary' : 'ghost'}
                        size="sm"
                    >
                        <Link
                            href={show(client.id, {
                                query: key === 'publish' ? {} : { tab: key },
                            })}
                            aria-current={tab === key ? 'page' : undefined}
                        >
                            {label}
                        </Link>
                    </Button>
                ))}
            </nav>

            {tab === 'publish' && agenda && (
                <ClientAgendaView
                    clientId={client.id}
                    agenda={agenda}
                    active={client.is_active}
                    selectedDraft={selectedDraft}
                    hasUnscheduledDrafts={unscheduledDrafts.length > 0}
                    onChoose={setChosenSlot}
                    onAdd={(slot) => setDraft({ slot })}
                    onPreview={setPreview}
                />
            )}
            {tab === 'content' && contents && (
                <ContentList
                    clientId={client.id}
                    contents={contents}
                    active={client.is_active}
                    canDelete={canManage}
                    onDelete={setDraftToDelete}
                    onEdit={(item) => setDraft({ slot: null, item })}
                    onAdd={() => setDraft({ slot: null })}
                    onPreview={setPreview}
                />
            )}
            {tab === 'detail' && (
                <div className="grid gap-4">
                    <ClientMetaAccounts connection={metaAccount} />
                    {weeklySchedule && (
                        <ClientWeeklySchedule
                            key={JSON.stringify(weeklySchedule)}
                            client={client}
                            canManage={canManage}
                            weeklySchedule={weeklySchedule}
                        />
                    )}
                </div>
            )}

            {tab === 'meta' && metaManagement && (
                <ClientMetaManagement client={client} {...metaManagement} />
            )}

            {draft && (
                <ClientDraftDialog
                    client={client}
                    connection={connection}
                    slot={draft.slot}
                    draft={draft.item}
                    onClose={() => setDraft(null)}
                />
            )}
            {chosenSlot && (
                <ClientScheduleDraftDialog
                    clientId={client.id}
                    drafts={unscheduledDrafts}
                    selectedDraft={selectedDraft}
                    slot={chosenSlot}
                    onClose={() => setChosenSlot(null)}
                />
            )}
            {draftToDelete && (
                <Dialog
                    open
                    onOpenChange={(open) => !open && setDraftToDelete(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Delete draft</DialogTitle>
                            <DialogDescription className="wrap-anywhere">
                                Delete {draftToDelete.title} and its media?
                                {draftToDelete.proposedAt &&
                                    ' Its agenda slot will become available.'}
                            </DialogDescription>
                        </DialogHeader>
                        <Form
                            {...destroy.form({
                                client: client.id,
                                contentItem: draftToDelete.id,
                            })}
                            onSuccess={() => setDraftToDelete(null)}
                        >
                            {({ processing }) => (
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={processing}
                                        >
                                            Cancel
                                        </Button>
                                    </DialogClose>
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={processing}
                                    >
                                        Delete draft
                                    </Button>
                                </DialogFooter>
                            )}
                        </Form>
                    </DialogContent>
                </Dialog>
            )}
            {preview && (
                <Dialog open onOpenChange={(open) => !open && setPreview(null)}>
                    <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="wrap-anywhere">
                                {preview.title}
                            </DialogTitle>
                            <DialogDescription>
                                {platforms
                                    .filter(({ key }) =>
                                        preview.platforms.includes(key),
                                    )
                                    .map(({ label }) => label)
                                    .join(' · ')}
                            </DialogDescription>
                        </DialogHeader>
                        <ClientContentPreview
                            name={client.name}
                            format={preview.format}
                            files={preview.media}
                            cover={preview.coverUrl}
                            text={preview.caption ?? preview.link_label}
                        />
                        <p className="text-sm text-muted-foreground">
                            {preview.proposedAt
                                ? 'Proposed time: ' +
                                  preview.proposedAt +
                                  ' WITA'
                                : 'No proposed time'}
                            {preview.author &&
                                ' · Created by ' + preview.author}
                        </p>
                    </DialogContent>
                </Dialog>
            )}
        </WorkspacePage>
    );
}

function ContentList({
    clientId,
    contents,
    active,
    canDelete,
    onEdit,
    onDelete,
    onAdd,
    onPreview,
}: {
    clientId: number;
    contents: PageData<ClientDraft>;
    active: boolean;
    canDelete: boolean;
    onEdit: (draft: ClientDraft) => void;
    onDelete: (draft: ClientDraft) => void;
    onAdd: () => void;
    onPreview: (draft: ClientDraft) => void;
}) {
    return (
        <section
            aria-labelledby="client-content-heading"
            className="overflow-hidden rounded-lg border bg-card"
        >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                <h2 id="client-content-heading" className="font-semibold">
                    Client content
                </h2>
                {active && (
                    <Button size="sm" onClick={onAdd}>
                        <Plus /> Add content
                    </Button>
                )}
            </header>
            <Table>
                <TableHeader>
                    <tr>
                        <TableHead>Content</TableHead>
                        <TableHead className="hidden w-24 sm:table-cell">
                            Format
                        </TableHead>
                        <TableHead className="hidden w-48 sm:table-cell">
                            Proposed time
                        </TableHead>
                        <TableHead className="w-20 sm:w-24">Status</TableHead>
                        <TableHead className="w-[5.5rem] text-right sm:w-44">
                            Actions
                        </TableHead>
                    </tr>
                </TableHeader>
                <TableBody>
                    {contents.data.map((item) => (
                        <tr key={item.id}>
                            <TableRowHeader>
                                <Button
                                    variant="ghost"
                                    className="h-auto max-w-full justify-start px-1 text-left wrap-anywhere whitespace-normal"
                                    onClick={() => onPreview(item)}
                                >
                                    {item.title}
                                </Button>
                                <div className="mt-1 text-xs font-normal text-muted-foreground sm:hidden">
                                    {formats[item.format].label}
                                    {item.proposedAt &&
                                        ' · ' + item.proposedAt + ' WITA'}
                                </div>
                            </TableRowHeader>
                            <TableCell className="hidden sm:table-cell">
                                {formats[item.format].label}
                            </TableCell>
                            <TableCell className="hidden text-muted-foreground sm:table-cell">
                                {item.proposedAt
                                    ? item.proposedAt + ' WITA'
                                    : '—'}
                            </TableCell>
                            <TableCell>
                                <Badge variant="outline" className="capitalize">
                                    {item.status}
                                </Badge>
                            </TableCell>
                            <TableCell className="pr-2.5 pl-0 text-right last:pr-2.5 sm:pl-2 sm:last:pr-4">
                                {item.status === 'draft' && (
                                    <div className="flex items-center justify-end gap-1">
                                        {active && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                                className="max-sm:size-8 max-sm:p-0"
                                            >
                                                <Link
                                                    href={show(clientId, {
                                                        query: {
                                                            draft: item.id,
                                                        },
                                                    })}
                                                    aria-label={
                                                        (item.proposedAt
                                                            ? 'Reschedule '
                                                            : 'Schedule ') +
                                                        item.title
                                                    }
                                                >
                                                    <CalendarPlus />
                                                    <span className="hidden sm:inline">
                                                        {item.proposedAt
                                                            ? 'Reschedule'
                                                            : 'Schedule'}
                                                    </span>
                                                </Link>
                                            </Button>
                                        )}
                                        <DropdownMenu modal={false}>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    aria-label={
                                                        'Actions for ' +
                                                        item.title
                                                    }
                                                >
                                                    <Ellipsis />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    onSelect={() =>
                                                        onEdit(item)
                                                    }
                                                >
                                                    <Pencil /> Edit
                                                </DropdownMenuItem>
                                                {canDelete && (
                                                    <DropdownMenuItem
                                                        variant="destructive"
                                                        onSelect={() =>
                                                            onDelete(item)
                                                        }
                                                    >
                                                        <Trash2 /> Delete
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                )}
                            </TableCell>
                        </tr>
                    ))}
                    {contents.data.length === 0 && (
                        <tr>
                            <TableCell
                                colSpan={5}
                                className="py-12 text-center text-muted-foreground"
                            >
                                No content yet.
                            </TableCell>
                        </tr>
                    )}
                </TableBody>
            </Table>
            <WorkspacePagination page={contents} />
        </section>
    );
}
ShowClient.layout = { showDesktopHeader: false };
