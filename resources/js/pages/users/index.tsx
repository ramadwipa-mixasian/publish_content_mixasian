import { Form } from '@inertiajs/react';
import { Plus, UsersRound } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
    WorkspacePage,
    WorkspacePagination,
} from '@/components/workspace-page';
import type { PageData } from '@/components/workspace-page';
import { useInitials } from '@/hooks/use-initials';
import { store } from '@/routes/users';
import { update } from '@/routes/users/clients';
import type { User } from '@/types';

type Client = { id: number; name: string };
type WorkspaceUser = Pick<User, 'id' | 'name' | 'email' | 'role'> & {
    assigned_clients: Client[];
};
type Props = { users: PageData<WorkspaceUser>; clients: Client[] };

export default function Users({ users, clients }: Props) {
    const getInitials = useInitials();
    const [adding, setAdding] = useState(false);
    const [member, setMember] = useState<WorkspaceUser | null>(null);

    return (
        <WorkspacePage
            title="User"
            action={
                <Button onClick={() => setAdding(true)}>
                    <Plus /> Add team member
                </Button>
            }
        >
            <div className="overflow-hidden rounded-lg border bg-card text-card-foreground">
                <Table>
                    <TableHeader>
                        <tr>
                            <TableHead>User</TableHead>
                            <TableHead className="w-20 sm:w-24">Role</TableHead>
                            <TableHead className="hidden w-[35%] sm:table-cell">
                                Assigned clients
                            </TableHead>
                            <TableHead className="w-14 text-right sm:w-36">
                                <span className="sr-only sm:not-sr-only">
                                    Actions
                                </span>
                            </TableHead>
                        </tr>
                    </TableHeader>
                    <TableBody>
                        {users.data.map((user) => (
                            <tr key={user.id}>
                                <TableRowHeader className="align-top">
                                    <div className="flex min-w-0 items-start gap-2.5">
                                        <span
                                            aria-hidden="true"
                                            className="hidden size-8 shrink-0 place-items-center rounded-full bg-accent text-xs sm:grid"
                                        >
                                            {getInitials(user.name)}
                                        </span>
                                        <div className="min-w-0 wrap-anywhere">
                                            <div>{user.name}</div>
                                            <div className="mt-0.5 text-xs font-normal text-muted-foreground">
                                                {user.email}
                                            </div>
                                            <div className="mt-2 text-xs font-normal sm:hidden">
                                                <span className="sr-only">
                                                    Assigned clients:{' '}
                                                </span>
                                                <AssignedClients user={user} />
                                            </div>
                                        </div>
                                    </div>
                                </TableRowHeader>
                                <TableCell className="align-top">
                                    <Badge
                                        variant={
                                            user.role === 'admin'
                                                ? 'secondary'
                                                : 'outline'
                                        }
                                    >
                                        {user.role === 'admin'
                                            ? 'Admin'
                                            : 'Team'}
                                    </Badge>
                                </TableCell>
                                <TableCell className="hidden align-top sm:table-cell">
                                    <AssignedClients user={user} />
                                </TableCell>
                                <TableCell className="text-right align-top max-sm:last:pr-2">
                                    {user.role === 'team' && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="max-sm:size-8 max-sm:p-0"
                                            onClick={() => setMember(user)}
                                            aria-label={
                                                'Assign clients to ' + user.name
                                            }
                                        >
                                            <UsersRound
                                                className="sm:hidden"
                                                aria-hidden="true"
                                            />
                                            <span className="hidden sm:inline">
                                                Assign clients
                                            </span>
                                        </Button>
                                    )}
                                </TableCell>
                            </tr>
                        ))}
                        {users.data.length === 0 && (
                            <tr>
                                <TableCell
                                    colSpan={4}
                                    className="py-12 text-center text-muted-foreground"
                                >
                                    No users on this page.
                                </TableCell>
                            </tr>
                        )}
                    </TableBody>
                </Table>
                <WorkspacePagination page={users} />
            </div>

            <Dialog open={adding} onOpenChange={setAdding}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add team member</DialogTitle>
                        <DialogDescription>
                            Create a Team account for a colleague.
                        </DialogDescription>
                    </DialogHeader>
                    <Form
                        {...store.form()}
                        onSuccess={() => setAdding(false)}
                        className="grid gap-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="team-name">Name</Label>
                                    <Input
                                        id="team-name"
                                        name="name"
                                        placeholder="Enter full name"
                                        autoComplete="off"
                                        required
                                        maxLength={255}
                                        aria-invalid={Boolean(errors.name)}
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="team-email">Email</Label>
                                    <Input
                                        id="team-email"
                                        name="email"
                                        placeholder="name@example.com"
                                        type="email"
                                        autoComplete="off"
                                        required
                                        maxLength={255}
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                    <InputError message={errors.email} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="team-password">
                                        Password
                                    </Label>
                                    <PasswordInput
                                        id="team-password"
                                        name="password"
                                        placeholder="Enter password"
                                        autoComplete="new-password"
                                        required
                                        aria-invalid={Boolean(errors.password)}
                                    />
                                    <InputError message={errors.password} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="team-password-confirmation">
                                        Confirm password
                                    </Label>
                                    <PasswordInput
                                        id="team-password-confirmation"
                                        name="password_confirmation"
                                        placeholder="Re-enter password"
                                        autoComplete="new-password"
                                        required
                                    />
                                </div>
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">
                                            Cancel
                                        </Button>
                                    </DialogClose>
                                    <Button type="submit" disabled={processing}>
                                        Create team account
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={member !== null}
                onOpenChange={(open) => !open && setMember(null)}
            >
                {member && (
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Assign clients</DialogTitle>
                            <DialogDescription className="wrap-anywhere">
                                Choose the clients {member.name} can access.
                            </DialogDescription>
                        </DialogHeader>
                        <Form
                            {...update.form(member.id)}
                            onSuccess={() => setMember(null)}
                            className="grid gap-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    {clients.length > 0 ? (
                                        <fieldset className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">
                                            <legend className="sr-only">
                                                Clients
                                            </legend>
                                            {clients.map((client) => (
                                                <Label
                                                    key={client.id}
                                                    className="flex min-h-9 cursor-pointer items-center gap-3 rounded px-2 py-1 transition-colors hover:bg-hover-surface hover:text-hover-foreground"
                                                >
                                                    <Checkbox
                                                        name="client_ids[]"
                                                        value={String(
                                                            client.id,
                                                        )}
                                                        defaultChecked={member.assigned_clients.some(
                                                            (assigned) =>
                                                                assigned.id ===
                                                                client.id,
                                                        )}
                                                    />
                                                    <span className="wrap-anywhere">
                                                        {client.name}
                                                    </span>
                                                </Label>
                                            ))}
                                        </fieldset>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            Add a client in Client Account to
                                            assign it here.
                                        </p>
                                    )}
                                    <InputError
                                        message={
                                            errors.client_ids ||
                                            Object.entries(errors).find(
                                                ([key]) =>
                                                    key.startsWith(
                                                        'client_ids.',
                                                    ),
                                            )?.[1]
                                        }
                                    />
                                    <DialogFooter>
                                        <DialogClose asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                            >
                                                Cancel
                                            </Button>
                                        </DialogClose>
                                        <Button
                                            type="submit"
                                            disabled={
                                                processing ||
                                                clients.length === 0
                                            }
                                        >
                                            Save assignments
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    </DialogContent>
                )}
            </Dialog>
        </WorkspacePage>
    );
}

function AssignedClients({ user }: { user: WorkspaceUser }) {
    if (user.role === 'admin' || user.assigned_clients.length === 0) {
        return (
            <span className="text-muted-foreground">
                {user.role === 'admin' ? 'All clients' : 'None assigned'}
            </span>
        );
    }

    return (
        <ul
            aria-label="Assigned clients"
            className="flex list-none flex-wrap gap-1.5"
        >
            {user.assigned_clients.map((client) => (
                <li key={client.id} className="max-w-full min-w-0">
                    <Badge
                        variant="outline"
                        className="max-w-full text-left wrap-anywhere whitespace-normal"
                    >
                        {client.name}
                    </Badge>
                </li>
            ))}
        </ul>
    );
}

Users.layout = { showDesktopHeader: false };
