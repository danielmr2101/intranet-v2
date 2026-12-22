import { cn } from '@/lib/utils';
import * as React from 'react';

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn('animate-pulse rounded-lg bg-slate-200/80', className)}
            {...props}
        />
    );
}

export { Skeleton };
