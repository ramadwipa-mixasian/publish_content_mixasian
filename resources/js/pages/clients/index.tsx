import { Form, Link } from '@inertiajs/react';
import { Ellipsis, Plus, Search } from 'lucide-react';
import { useState } from 'react';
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
import { useInitials } from '@/hooks/use-initials';
import { destroy, index, store, update } from '@/routes/clients';

type Client = {
    id: number;
    name: string;
    is_active: boolean;
    team_members_count?: number;
};
type Props = {
    clients: PageData<Client>;
    filters: { search: string; status: 'all' | 'active' | 'inactive' };
    canManage: boolean;
    today: string;
};
type ClientAction =
    | { type: 'add' }
    | { type: 'edit' | 'delete'; client: Client };

export default function Clients({ clients, filters, canManage, today }: Props) {
    const [action, setAction] = useState<ClientAction | null>(null);
    const getInitials = useInitials();
    const hasFilters = filters.search !== '' || filters.status !== 'all';

    return (
        <WorkspacePage
            title="Client Account"
            subtitle={today}
            action={
                canManage && (
                    <Button onClick={() => setAction({ type: 'add' })}>
                        <Plus /> Add client
                    </Button>
                )
            }
        >
            <div className="overflow-hidden rounded-lg border bg-card text-card-foreground">
                <Form
                    key={JSON.stringify(filters)}
                    {...index.form()}
                    className="border-b p-4"
                    options={{ preserveScroll: true }}
                >
                    {({ errors, processing }) => (
                        <>
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative min-w-0 flex-1 basis-44 sm:mr-auto sm:max-w-xs">
                                    <Search
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground"
                                    />
                                    <Input
                                        aria-label="Search clients"
                                        className="pl-9"
                                        name="search"
                                        placeholder="Search clients"
                                        defaultValue={filters.search}
                                        maxLength={120}
                                    />
                                </div>
                                <Select
                                    name="status"
                                    defaultValue={filters.status}
                                >
                                    <SelectTrigger
                                        aria-label="Filter by status"
                                        className="min-w-32"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All statuses
                                        </SelectItem>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="inactive">
                                            Inactive
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={processing}
                                >
                                    Filter
                                </Button>
                                {hasFilters && (
                                    <Button asChild variant="ghost">
                                        <Link href={index()} preserveScroll>
                                            Clear
                                        </Link>
                                    </Button>
                                )}
                            </div>
                            <InputError
                                message={errors.search || errors.status}
                                className="mt-2"
                            />
                        </>
                    )}
                </Form>

                <table className="w-full table-fixed text-left text-sm">
                    <thead className="bg-muted/60 text-xs font-medium text-muted-foreground">
                        <tr>
                            <th scope="col" className="px-4 py-3 font-medium">
                                Client name
                            </th>
                            {canManage && (
                                <th
                                    scope="col"
                                    className="hidden w-24 px-3 py-3 font-medium sm:table-cell"
                                >
                                    Team
                                </th>
                            )}
                            <th
                                scope="col"
                                className="w-24 px-3 py-3 font-medium sm:w-32"
                            >
                                Status
                            </th>
                            {canManage && (
                                <th scope="col" className="w-14">
                                    <span className="sr-only">Actions</span>
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {clients.data.map((client) => (
                            <tr key={client.id}>
                                <th
                                    scope="row"
                                    className="px-4 py-3 font-medium"
                                >
                                    <div className="flex items-center gap-2.5 sm:gap-3">
                                        <span
                                            aria-hidden="true"
                                            className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs"
                                        >
                                            {getInitials(client.name)}
                                        </span>
                                        <span className="min-w-0 wrap-anywhere">
                                            {client.name}
                                        </span>
                                    </div>
                                </th>
                                {canManage && (
                                    <td className="hidden px-3 py-3 text-muted-foreground sm:table-cell">
                                        {client.team_members_count}
                                    </td>
                                )}
                                <td className="px-3 py-3">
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
                                </td>
                                {canManage && (
                                    <td className="px-2 py-2 text-right">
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
                                                    className="text-destructive"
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
                                    </td>
                                )}
                            </tr>
                        ))}
                        {clients.data.length === 0 && (
                            <tr>
                                <td
                                    colSpan={canManage ? 4 : 2}
                                    className="px-4 py-12 text-center text-muted-foreground"
                                >
                                    {hasFilters
                                        ? 'No clients match your filters.'
                                        : clients.total > 0
                                          ? 'No clients on this page.'
                                          : canManage
                                            ? 'No clients yet.'
                                            : 'No clients assigned to you yet.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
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
