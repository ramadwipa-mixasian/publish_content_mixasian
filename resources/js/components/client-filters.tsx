import { router, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index } from '@/routes/clients';

export type ClientFilters = {
    search: string;
    status: 'all' | 'active' | 'inactive';
};

const statuses = [
    { value: 'all', label: 'All statuses' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
] as const;

export function ClientFilterBar({ filters }: { filters: ClientFilters }) {
    const { errors } = usePage().props;
    const [draft, setDraft] = useState(filters);
    const applied = useRef(filters);
    const { search, status } = filters;
    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined,
    );

    useEffect(() => {
        return () => clearTimeout(searchTimer.current);
    }, []);

    useEffect(() => {
        if (
            applied.current.search === search &&
            applied.current.status === status
        )
            return;

        clearTimeout(searchTimer.current);
        applied.current = { search, status };
        setDraft({ search, status });
    }, [search, status]);

    function apply(next: ClientFilters) {
        clearTimeout(searchTimer.current);
        applied.current = { ...next, search: next.search.trim() };
        router.get(
            index.url(),
            {
                search: applied.current.search || undefined,
                status: next.status === 'all' ? undefined : next.status,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['clients', 'filters', 'errors'],
            },
        );
    }

    return (
        <form
            aria-label="Filter clients"
            className="border-b p-4"
            onSubmit={(event) => {
                event.preventDefault();
                apply(draft);
            }}
        >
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
                        maxLength={120}
                        value={draft.search}
                        onChange={(event) => {
                            const next = {
                                ...draft,
                                search: event.currentTarget.value,
                            };
                            setDraft(next);
                            clearTimeout(searchTimer.current);
                            searchTimer.current = setTimeout(
                                () => apply(next),
                                300,
                            );
                        }}
                    />
                </div>
                <Select
                    name="status"
                    value={draft.status}
                    onValueChange={(value) => {
                        const status = statuses.find(
                            (option) => option.value === value,
                        );
                        if (!status) return;

                        const next = { ...draft, status: status.value };
                        setDraft(next);
                        apply(next);
                    }}
                >
                    <SelectTrigger
                        aria-label="Filter by status"
                        className="min-w-32"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {statuses.map(({ value, label }) => (
                            <SelectItem key={value} value={value}>
                                {label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {(draft.search !== '' || draft.status !== 'all') && (
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            const cleared: ClientFilters = {
                                search: '',
                                status: 'all',
                            };
                            setDraft(cleared);
                            apply(cleared);
                        }}
                    >
                        Clear
                    </Button>
                )}
            </div>
            <InputError message={errors.search || errors.status} />
        </form>
    );
}
