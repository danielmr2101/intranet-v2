import { useEffect, useState } from 'react';

export interface OnlineUser {
    id: number;
    name: string;
    role_label?: string;
}

export function useOnlinePresence(enabled: boolean): OnlineUser[] {
    const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);

    useEffect(() => {
        if (!enabled || !window.Echo) {
            return;
        }

        const presenceChannel = window.Echo.join('intranet');

        presenceChannel
            .here((users: OnlineUser[]) => {
                setOnlineUsers(users);
            })
            .joining((user: OnlineUser) => {
                setOnlineUsers((prev) =>
                    prev.some((u) => u.id === user.id) ? prev : [...prev, user],
                );
            })
            .leaving((user: OnlineUser) => {
                setOnlineUsers((prev) => prev.filter((u) => u.id !== user.id));
            });

        return () => {
            window.Echo?.leave('intranet');
        };
    }, [enabled]);

    return onlineUsers;
}
