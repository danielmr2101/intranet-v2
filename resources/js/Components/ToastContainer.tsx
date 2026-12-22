import { useEffect } from 'react';
import { Toaster, toast } from 'sonner';

interface ToastContainerProps {
    success?: string | null;
    error?: string | null;
}

export default function ToastContainer({ success, error }: ToastContainerProps) {
    useEffect(() => {
        if (success) {
            toast.success(success);
        }
    }, [success]);

    useEffect(() => {
        if (error) {
            toast.error(error);
        }
    }, [error]);

    return (
        <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
                className: 'font-sans',
            }}
        />
    );
}
