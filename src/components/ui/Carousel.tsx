import { useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

interface CarouselProps {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
  itemClassName?: string;
}

export function Carousel({ children, ariaLabel, className, itemClassName }: CarouselProps) {
  const scroller = useRef<HTMLDivElement>(null);

  const scroll = (direction: -1 | 1) => {
    const node = scroller.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.82, behavior: 'smooth' });
  };

  return (
    <div className={cn('relative', className)}>
      <div className="mb-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label={`Scroll ${ariaLabel} left`}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-900/10 bg-white text-ink-700 transition hover:border-brand-500 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-sand-100 dark:hover:border-brand-400"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label={`Scroll ${ariaLabel} right`}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-900/10 bg-white text-ink-700 transition hover:border-brand-500 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-sand-100 dark:hover:border-brand-400"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div
        ref={scroller}
        aria-label={ariaLabel}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
      >
        {Array.isArray(children)
          ? children.map((child, index) => (
              <div key={index} className={cn('snap-start shrink-0', itemClassName)}>
                {child}
              </div>
            ))
          : children}
      </div>
    </div>
  );
}
