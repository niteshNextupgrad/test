
import {
    ArrowUpRight,
    ArrowDownRight,
} from 'lucide-react';

export default function StatCard({
    title,
    value = '—',
    description = 'Connect analytics API',
    icon: Icon,
    trend,
    trendLabel,
}) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">

            <div className="flex items-start justify-between gap-3">

                <div>
                    <p className="text-sm font-medium text-gray-500">
                        {title}
                    </p>

                    <h3 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                        {value}
                    </h3>
                </div>

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    {Icon && <Icon size={21} />}
                </div>

            </div>

            <div className="mt-5 flex items-center gap-2 text-xs">

                {trend !== undefined && trend !== null ? (
                    <span
                        className={`flex items-center gap-1 rounded-md px-2 py-1 font-semibold ${
                            trend >= 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-600'
                        }`}
                    >
                        {trend >= 0
                            ? <ArrowUpRight size={13} />
                            : <ArrowDownRight size={13} />
                        }

                        {Math.abs(trend)}%
                    </span>
                ) : null}

                <span className="text-gray-400">
                    {trendLabel || description}
                </span>

            </div>

        </div>
    );
}
