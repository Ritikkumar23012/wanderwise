import { NavLink } from 'react-router-dom';
import { CalendarDays, Home, MapPin, MapPinned, Route, Wallet } from 'lucide-react';
import { cn } from '@/utils/cn';

const ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/explore', label: 'Explore', icon: MapPinned },
  { to: '/trip/transport', label: 'Reach', icon: Route },
  { to: '/trip/budget', label: 'Budget', icon: Wallet },
  { to: '/trip/places', label: 'Places', icon: MapPin },
  { to: '/trip/itinerary', label: 'Plan', icon: CalendarDays },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-900/[0.08] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/95 md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-between px-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-bold transition',
                  isActive
                    ? 'text-brand-700 dark:text-brand-300'
                    : 'text-ink-700/70 hover:text-ink-900 dark:text-sand-100/70 dark:hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-7 w-10 items-center justify-center rounded-full transition',
                      isActive && 'bg-brand-50 dark:bg-brand-500/15',
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
