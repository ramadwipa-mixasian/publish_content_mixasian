import { Form } from '@inertiajs/react';
import { Link2, RefreshCw, Unlink } from 'lucide-react';
import InputError from '@/components/input-error';
import { ClientMetaAccounts } from '@/components/client-meta-accounts';
import { Button } from '@/components/ui/button';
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
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { check, destroy, start, store } from '@/routes/clients/meta';
import type { MetaManagement } from '@/types/client-content';

export function ClientMetaManagement({
    client,
    configured,
    choices,
    connection,
}: MetaManagement & { client: { id: number; name: string } }) {
    return (
        <div className="grid gap-4">
            <ClientMetaAccounts
                connection={connection}
                emptyMessage="Select a Facebook Page and the Instagram Business account linked to it."
            >
                {!configured && (
                    <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
                        Set up the Meta App configuration to connect or verify
                        accounts.
                    </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Form {...start.form(client.id)}>
                        {({ processing }) => (
                            <Button
                                type="submit"
                                disabled={processing || !configured}
                            >
                                <Link2 />{' '}
                                {connection || choices.length
                                    ? 'Reconnect Meta'
                                    : 'Connect Meta'}
                            </Button>
                        )}
                    </Form>
                    {connection && (
                        <>
                            <Form {...check.form(client.id)}>
                                {({ processing }) => (
                                    <Button
                                        type="submit"
                                        variant="outline"
                                        disabled={processing || !configured}
                                    >
                                        <RefreshCw /> Check token
                                    </Button>
                                )}
                            </Form>
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="outline">
                                        <Unlink /> Disconnect
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>
                                            Disconnect Meta accounts
                                        </DialogTitle>
                                        <DialogDescription className="wrap-anywhere">
                                            Remove this Facebook Page and
                                            Instagram account from {client.name}{' '}
                                            in Mixasian?
                                        </DialogDescription>
                                    </DialogHeader>
                                    <Form {...destroy.form(client.id)}>
                                        {({ processing }) => (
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
                                                    variant="destructive"
                                                    disabled={processing}
                                                >
                                                    Disconnect
                                                </Button>
                                            </DialogFooter>
                                        )}
                                    </Form>
                                </DialogContent>
                            </Dialog>
                        </>
                    )}
                </div>
            </ClientMetaAccounts>

            {configured && choices.length > 0 && (
                <section
                    aria-labelledby="choose-accounts"
                    className="w-full max-w-2xl rounded-lg border bg-card p-4 sm:p-5"
                >
                    <h2 id="choose-accounts" className="font-semibold">
                        Choose accounts to connect
                    </h2>
                    <Form
                        {...store.form(client.id)}
                        className="mt-4 grid gap-3"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="meta-page">
                                        Facebook Page and Instagram account
                                    </Label>
                                    <Select
                                        name="page_id"
                                        required
                                        defaultValue={
                                            choices.length === 1
                                                ? choices[0].facebook_page_id
                                                : undefined
                                        }
                                    >
                                        <SelectTrigger
                                            id="meta-page"
                                            className="w-full"
                                            aria-invalid={Boolean(
                                                errors.page_id,
                                            )}
                                        >
                                            <SelectValue placeholder="Select accounts" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {choices.map((pair) => (
                                                <SelectItem
                                                    key={pair.facebook_page_id}
                                                    value={
                                                        pair.facebook_page_id
                                                    }
                                                >
                                                    {pair.facebook_page_name} ·
                                                    @{pair.instagram_username}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={errors.page_id}
                                        role="alert"
                                    />
                                </div>
                                <div>
                                    <Button type="submit" disabled={processing}>
                                        Save connection
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </section>
            )}
        </div>
    );
}
