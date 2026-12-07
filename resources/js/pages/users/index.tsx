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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    WorkspacePage,
    WorkspacePagination,
} from '@/components/workspace-page';
import type { PageData } from '@/components/workspace-page';
import { store } from '@/routes/users';
import { update } from '@/routes/users/clients';
import type { User } from '@/types';

type Client = { id: number; name: string };
type WorkspaceUser = Pick<User, 'id' | 'name' | 'email' | 'role'> & {
    assigned_clients: Client[];
};
type Props = { users: PageData<WorkspaceUser>; clients: Client[] };

export default function Users({ users, clients }: Props) {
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
                <table className="w-full table-fixed text-left text-sm">
                    <thead className="bg-muted/60 text-xs text-muted-foreground">
                        <tr>
                            <th scope="col" className="px-4 py-3 font-medium">
                                User
                            </th>
                            <th
                                scope="col"
                                className="w-16 px-2 py-3 font-medium sm:w-24 sm:px-3"
                            >
                                Role
                            </th>
                            <th
                                scope="col"
                                className="w-[31%] px-2 py-3 font-medium sm:w-auto sm:px-3"
                            >
                                Assigned clients
                            </th>
                            <th scope="col" className="w-12 sm:w-32">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {users.data.map((user) => (
                            <tr key={user.id}>
                                <th
                                    scope="row"
                                    className="max-w-64 px-4 py-3 text-left font-medium wrap-anywhere"
                                >
                                    <div>{user.name}</div>
                                    <div className="text-xs font-normal text-muted-foreground">
                                        {user.email}
                                    </div>
                                </th>
                                <td className="px-2 py-3 sm:px-3">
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
                                </td>
                                <td className="px-2 py-3 wrap-anywhere text-muted-foreground sm:px-3">
                                    {user.role === 'admin'
                                        ? 'All clients'
                                        : user.assigned_clients
                                              .map((client) => client.name)
                                              .join(', ') || 'None assigned'}
                                </td>
                                <td className="px-1.5 py-3 text-right sm:px-3">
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
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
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
                                                    className="flex min-h-9 cursor-pointer items-center gap-3 rounded px-2 py-1 hover:bg-accent"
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

Users.layout = { showDesktopHeader: false };
