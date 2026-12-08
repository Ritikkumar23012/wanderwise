import { ArrowLeftRight, Info, MapPinned } from 'lucide-react';
import type { LocalTransportOption, TransportOption, TransportPlan } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { durationLabel } from '@/utils/date';
import { perPersonMid } from '@/utils/transport';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface SelectedSummaryProps {
  plan: TransportPlan;
  going: TransportOption;
  returning: TransportOption;
  travelers: number;
}

export function SelectedTransportSummary({
  plan,
  going,
  returning,
  travelers,
}: SelectedSummaryProps) {
  const roundTrip = perPersonMid(going, travelers) + perPersonMid(returning, travelers);
  return (
    <Card>
      <CardHeader
        icon={<ArrowLeftRight className="h-5 w-5" aria-hidden="true" />}
        title="Your round trip"
        description={`${plan.origin} ↔ ${plan.destination.name} · about ${plan.distanceKm} km each way`}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          { label: 'Going', option: going },
          { label: 'Return', option: returning },
        ].map(({ label, option }) => (
          <div
            key={label}
            className="rounded-2xl border border-ink-900/[0.06] bg-sand-50/70 p-3 dark:border-white/10 dark:bg-white/[0.03]"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-700/70 dark:text-sand-100/70">
              {label}
            </p>
            <p className="mt-1 font-display text-base font-bold text-ink-900 dark:text-white">
              {option.label}
            </p>
            <p className="text-xs text-ink-700/70 dark:text-sand-100/70">
              {durationLabel(option.durationMinutes)} ·{' '}
              {formatCurrency(perPersonMid(option, travelers))} per person
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-brand-600 px-4 py-3 text-white">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/90">
            Round trip per person
          </p>
          <p className="font-display text-xl font-extrabold">{formatCurrency(roundTrip)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/90">
            For {travelers}
          </p>
          <p className="font-display text-xl font-extrabold">
            {formatCurrency(roundTrip * travelers)}
          </p>
        </div>
      </div>
    </Card>
  );
}

export function LocalTransportCard({
  local,
  cityNote,
}: {
  local: LocalTransportOption[];
  cityNote: string;
}) {
  return (
    <Card>
      <CardHeader
        icon={<MapPinned className="h-5 w-5" aria-hidden="true" />}
        title="Getting around locally"
        description={cityNote}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {local.map((option) => (
          <div
            key={option.id}
            className="rounded-2xl border border-ink-900/[0.06] p-3 dark:border-white/10"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold text-ink-900 dark:text-white">{option.name}</p>
              <Badge tone="outline">{option.fare}</Badge>
            </div>
            <ul className="mt-2 space-y-1">
              {option.tips.map((tip) => (
                <li
                  key={tip}
                  className="flex items-start gap-1.5 text-[11px] text-ink-700/70 dark:text-sand-100/70"
                >
                  <Info className="mt-0.5 h-3 w-3 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                  {tip}
                </li>
              ))}
            </ul>
            {option.apps.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {option.apps.map((app) => (
                  <Badge key={app} tone="neutral">
                    {app}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
}
