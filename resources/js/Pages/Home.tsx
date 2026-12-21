import { Head } from '@inertiajs/react';

interface Props {
    appName: string;
    modules: string[];
}

export default function Home({ appName, modules }: Props) {
    return (
        <>
            <Head title="Inicio" />
            <div className="min-h-screen flex items-center justify-center p-6">
                <div className="max-w-2xl w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                    <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 mb-4">
                        Etapa 0 · Esqueleto Listo
                    </span>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">
                        {appName}
                    </h1>
                    <p className="text-slate-600 mb-6">
                        Laravel + Inertia.js + React + TypeScript + Tailwind CSS + Docker.
                    </p>

                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                        Dominios Modulares Configurados
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {modules.map((mod) => (
                            <div
                                key={mod}
                                className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700"
                            >
                                {mod}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}
