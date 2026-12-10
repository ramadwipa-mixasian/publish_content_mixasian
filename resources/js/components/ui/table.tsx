import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Table({ className, ...props }: ComponentProps<'table'>) {
    return (
        <table
            data-slot="table"
            className={cn('w-full table-fixed text-left text-sm', className)}
            {...props}
        />
    );
}

export function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
    return (
        <thead
            data-slot="table-header"
            className={cn('border-b bg-muted/60 text-xs text-muted-foreground', className)}
            {...props}
        />
    );
}

export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
    return <tbody data-slot="table-body" className={cn('divide-y', className)} {...props} />;
}

export function TableHead({ className, ...props }: ComponentProps<'th'>) {
    return (
        <th
            scope="col"
            data-slot="table-head"
            className={cn('px-3 py-3 font-medium first:pl-4 last:pr-4', className)}
            {...props}
        />
    );
}

export function TableRowHeader({ className, ...props }: ComponentProps<'th'>) {
    return (
        <th
            scope="row"
            data-slot="table-row-header"
            className={cn('px-3 py-3 text-left font-medium first:pl-4', className)}
            {...props}
        />
    );
}

export function TableCell({ className, ...props }: ComponentProps<'td'>) {
    return (
        <td
            data-slot="table-cell"
            className={cn('px-3 py-3 first:pl-4 last:pr-4', className)}
            {...props}
        />
    );
}
