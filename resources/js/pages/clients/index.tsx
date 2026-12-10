import { Form, Link } from '@inertiajs/react';
import { Ellipsis, Plus } from 'lucide-react';
import { useState } from 'react';
import { ClientAccountAvatars } from '@/components/client-account-avatars';
import InputError from '@/components/input-error';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    WorkspacePage,
    WorkspacePagination,
} from '@/components/workspace-page';
import type { PageData } from '@/components/workspace-page';
import { destroy, show, store, update } from '@/routes/clients';
import type { MetaProfilePictures } from '@/types/client-content';
import { ClientFilterBar } from '@/components/client-filters';
import type { ClientFilters } from '@/components/client-filters';

type Client = {
    id: number;
    name: string;
    is_active: boolean;
    team_members_count?: number;
    meta_connection: {
        facebook_page_name: string;
        instagram_username: string;
    } | null;
};
type Props = {
    clients: PageData<Client>;
    clientProfilePictures?: Record<number, MetaProfilePictures | undefined>;
    filters: ClientFilters;
    canManage: boolean;
    today: string;
};
type ClientAction =
    | { type: 'add' }
    | { type: 'edit' | 'delete'; client: Client };

export default function Clients({
    clients,
    clientProfilePictures,
    filters,
    canManage,
    today,
}: Props) {
    const [action, setAction] = useState<ClientAction | null>(null);
    const hasFilters = filters.search !== '' || filters.status !== 'all';
    const needsFirstClient = canManage && !hasFilters && clients.total === 0;

    return (
        <WorkspacePage
            title="Client Account"
            subtitle={today}
            action={
                canManage &&
                !needsFirstClient && (
                    <Button onClick={() => setAction({ type: 'add' })}>
                        <Plus /> Add client
                    </Button>
                )
            }
        >
            <div className="overflow-hidden rounded-lg border bg-card text-card-foreground">
                <ClientFilterBar filters={filters} />

                <Table>
                    <TableHeader>
                        <tr>
                            <TableHead>Client name</TableHead>
                            {canManage && (
                                <TableHead className="hidden w-24 sm:table-cell">
                                    Team
                                </TableHead>
                            )}
                            <TableHead className="w-24 sm:w-32">
                                Status
                            </TableHead>
                            {canManage && (
                                <TableHead className="w-14">
                                    <span className="sr-only">Actions</span>
                                </TableHead>
                            )}
                        </tr>
                    </TableHeader>
                    <TableBody>
                        {clients.data.map((client) => (
                            <tr key={client.id}>
                                <TableRowHeader>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                        <div className="flex min-w-0 flex-1 basis-36 items-center gap-2.5 sm:gap-3">
                                            <ClientAccountAvatars
                                                clientName={client.name}
                                                connection={
                                                    client.meta_connection
                                                }
                                                pictures={
                                                    clientProfilePictures?.[
                                                        client.id
                                                    ]
                                                }
                                                loading={
                                                    clientProfilePictures ===
                                                    undefined
                                                }
                                            />
                                            <div className="min-w-0 wrap-anywhere">
                                                <Link
                                                    href={show(client.id)}
                                                    className="rounded-sm underline-offset-4 hover:text-primary hover:underline focus-visible:ring-2 focus-visible:outline-none"
                                                >
                                                    {client.name}
                                                </Link>
                                                {client.meta_connection && (
                                                    <div className="text-xs font-normal text-muted-foreground">
                                                        {
                                                            client
                                                                .meta_connection
                                                                .facebook_page_name
                                                        }{' '}
                                                        · @
                                                        {
                                                            client
                                                                .meta_connection
                                                                .instagram_username
                                                        }
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        {canManage && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                                className="h-auto min-h-8 max-w-full py-1 text-xs whitespace-normal"
                                            >
                                                <Link
                                                    href={show(client.id, {
                                                        query: { tab: 'meta' },
                                                    })}
                                                    aria-label={
                                                        (client.meta_connection
                                                            ? 'Manage Meta for '
                                                            : 'Connect Meta for ') +
                                                        client.name
                                                    }
                                                >
                                                    {client.meta_connection
                                                        ? 'Manage Meta'
                                                        : 'Connect Meta'}
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                </TableRowHeader>
                                {canManage && (
                                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                                        {client.team_members_count}
                                    </TableCell>
                                )}
                                <TableCell>
                                    <Badge
                                        variant="outline"
                                        className={
                                            client.is_active
                                                ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                                : 'text-muted-foreground'
                                        }
                                    >
                                        {client.is_active
                                            ? 'Active'
                                            : 'Inactive'}
                                    </Badge>
                                </TableCell>
                                {canManage && (
                                    <TableCell className="px-2 py-2 text-right last:pr-2">
                                        <DropdownMenu modal={false}>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={
                                                        'Actions for ' +
                                                        client.name
                                                    }
                                                >
                                                    <Ellipsis />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    onSelect={() =>
                                                        setAction({
                                                            type: 'edit',
                                                            client,
                                                        })
                                                    }
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    variant="destructive"
                                                    onSelect={() =>
                                                        setAction({
                                                            type: 'delete',
                                                            client,
                                                        })
                                                    }
                                                >
                                                    Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                )}
                            </tr>
                        ))}
                        {clients.data.length === 0 && (
                            <tr>
                                <TableCell
                                    colSpan={canManage ? 4 : 2}
                                    className="px-4 py-12 text-center text-muted-foreground"
                                >
                                    {needsFirstClient ? (
                                        <div className="mx-auto grid max-w-xs justify-items-center gap-3">
                                            <p>
                                                Add a client to connect its
                                                Facebook Page and Instagram
                                                account.
                                            </p>
                                            <Button
                                                onClick={() =>
                                                    setAction({ type: 'add' })
                                                }
                                            >
                                                <Plus /> Add client
                                            </Button>
                                        </div>
                                    ) : hasFilters ? (
                                        'No clients match your filters.'
                                    ) : clients.total > 0 ? (
                                        'No clients on this page.'
                                    ) : (
                                        'No clients assigned to you yet.'
                                    )}
                                </TableCell>
                            </tr>
                        )}
                    </TableBody>
                </Table>
                <WorkspacePagination page={clients} />
            </div>

            <Dialog
                open={action !== null}
                onOpenChange={(open) => !open && setAction(null)}
            >
                {action?.type === 'delete' && (
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Delete client</DialogTitle>
                            <DialogDescription className="wrap-anywhere">
                                Delete {action.client.name} and remove its team
                                assignments?
                            </DialogDescription>
                        </DialogHeader>
                        <Form
                            {...destroy.form(action.client.id)}
                            onSuccess={() => setAction(null)}
                        >
                            {({ processing }) => (
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">
                                            Cancel
                                        </Button>
                                    </DialogClose>
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={processing}
                                    >
                                        Delete client
                                    </Button>
                                </DialogFooter>
                            )}
                        </Form>
                    </DialogContent>
                )}
                {action && action.type !== 'delete' && (
                    <ClientForm
                        client={
                            action.type === 'edit' ? action.client : undefined
                        }
                        onSaved={() => setAction(null)}
                    />
                )}
            </Dialog>
        </WorkspacePage>
    );
}

function ClientForm({
    client,
    onSaved,
}: {
    client?: Client;
    onSaved: () => void;
}) {
    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>
                    {client ? 'Edit client' : 'Add client'}
                </DialogTitle>
                <DialogDescription>
                    Set the client name and status.
                </DialogDescription>
            </DialogHeader>
            <Form
                {...(client ? update.form(client.id) : store.form())}
                onSuccess={onSaved}
                className="grid gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="client-name">Client name</Label>
                            <Input
                                id="client-name"
                                name="name"
                                defaultValue={client?.name}
                                required
                                maxLength={120}
                                aria-invalid={Boolean(errors.name)}
                            />
                            <InputError message={errors.name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="client-status">Status</Label>
                            <Select
                                name="is_active"
                                defaultValue={
                                    client?.is_active === false ? '0' : '1'
                                }
                            >
                                <SelectTrigger
                                    id="client-status"
                                    className="w-full"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">Active</SelectItem>
                                    <SelectItem value="0">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.is_active} />
                        </div>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button" variant="outline">
                                    Cancel
                                </Button>
                            </DialogClose>
                            <Button type="submit" disabled={processing}>
                                {client ? 'Save changes' : 'Add client'}
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </Form>
        </DialogContent>
    );
}

Clients.layout = { showDesktopHeader: false };
