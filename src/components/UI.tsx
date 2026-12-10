import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { getElementViewportRect, subscribeScroll } from '../utils/scrollHelper';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  revealOnScroll?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  revealOnScroll = true,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(!revealOnScroll);

  useEffect(() => {
    if (!revealOnScroll) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) {
      setVisible(true);
      return;
    }

    const checkVisible = (): boolean => {
      const { top, viewportHeight } = getElementViewportRect(el);
      if (top < viewportHeight * 0.96) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (checkVisible()) return;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setVisible(true);
              observer?.disconnect();
              break;
            }
          }
        },
        { threshold: 0.05, rootMargin: '0px 0px -24px 0px' }
      );
      observer.observe(el);
    }

    const unsubscribe = subscribeScroll(() => {
      if (checkVisible()) {
        observer?.disconnect();
        unsubscribe();
      }
    });

    return () => {
      observer?.disconnect();
      unsubscribe();
    };
  }, [revealOnScroll]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
    el.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
  };

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      onPointerEnter={(e) => {
        ref.current?.setAttribute('data-hovered', 'true');
        handlePointerMove(e);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        ref.current?.removeAttribute('data-hovered');
      }}
      className={`relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] ${
        revealOnScroll ? 'scroll-reveal-card' : 'transition-colors'
      } ${className}`}
    >
      {revealOnScroll && (
        <div
          aria-hidden="true"
          className="mirror-card-fx pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
        />
      )}
      {children}
    </div>
  );
};

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  action?: React.ReactNode;
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  title,
  subtitle,
  badge,
  action,
}) => (
  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <h3 className="text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">
          {title}
        </h3>
        {badge && (
          <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            {badge}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{subtitle}</p>
      )}
    </div>
    {action && <div className="flex items-center gap-2">{action}</div>}
  </div>
);

interface KPICardProps {
  label: string;
  value: string;
  helper?: string;
  accent?: 'default' | 'brand' | 'gold' | 'negative';
  icon?: React.ReactNode;
}

export const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  helper,
  accent = 'default',
  icon,
}) => {
  const valueColor =
    accent === 'gold'
      ? 'text-[#C4A46B]'
      : accent === 'negative'
      ? 'text-[var(--status-neg)]'
      : accent === 'brand'
      ? 'text-[var(--brand-primary)]'
      : 'text-[var(--text-primary)]';

  return (
    <Card className="px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-secondary)]">
          {label}
        </span>
        {icon && <span className="text-[var(--text-secondary)]">{icon}</span>}
      </div>
      <div
        className={`mt-2 text-[28px] font-semibold leading-tight tracking-tight tabular-nums ${valueColor}`}
      >
        {value}
      </div>
      {helper && (
        <p className="mt-1.5 text-[12px] text-[var(--text-secondary)]">{helper}</p>
      )}
    </Card>
  );
};

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-6 py-12 text-center">
    <AlertCircle className="h-7 w-7 text-[var(--text-secondary)]" />
    <h4 className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">{title}</h4>
    <p className="mt-1 max-w-md text-[13px] text-[var(--text-secondary)]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ChartTooltipCard: React.FC<{
  title: string;
  rows: Array<{ label: string; value: string; highlight?: boolean }>;
}> = ({ title, rows }) => (
  <div className="min-w-[200px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 shadow-sm">
    <div className="border-b border-[var(--border-subtle)] pb-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
      {title}
    </div>
    <div className="mt-1.5 space-y-1">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 text-[12px]">
          <span className="text-[var(--text-secondary)]">{r.label}</span>
          <span
            className={`font-medium tabular-nums ${
              r.highlight ? 'text-[#C4A46B]' : 'text-[var(--text-primary)]'
            }`}
          >
            {r.value}
          </span>
        </div>
      ))}
    </div>
  </div>
);
