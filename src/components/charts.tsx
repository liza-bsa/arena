import { useEffect, useMemo, useRef } from 'react';
import { createChart, type IChartApi, type ISeriesApi, type UTCTimestamp } from 'lightweight-charts';
import type { DemoCandle } from '../data/demo';
import { cx, fmtNum } from '../lib/format';

/* ----------------------------- PriceChart ----------------------------- */

export function PriceChart({
  candles,
  height = 320,
  mode = 'area',
  className,
}: {
  candles: DemoCandle[];
  height?: number;
  mode?: 'area' | 'candles';
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Area'> | ISeriesApi<'Candlestick'> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      height,
      layout: {
        background: { color: 'transparent' },
        textColor: '#8b96ab',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(148,163,184,0.07)' },
        horzLines: { color: 'rgba(148,163,184,0.07)' },
      },
      rightPriceScale: { borderColor: 'rgba(148,163,184,0.15)' },
      timeScale: { borderColor: 'rgba(148,163,184,0.15)', timeVisible: true, secondsVisible: false },
      crosshair: { mode: 0 },
      autoSize: false,
    });
    chartRef.current = chart;
    seriesRef.current = mode === 'candles' ? chart.addCandlestickSeries() : chart.addAreaSeries();

    const ro = new ResizeObserver((entries) => {
      const el = containerRef.current;
      if (!el) return;
      const { width } = entries[0].contentRect;
      chart.applyOptions({ width: Math.max(280, Math.floor(width)) });
    });
    ro.observe(containerRef.current);
    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [height, mode]);

  useEffect(() => {
    const chart = chartRef.current;
    const series = seriesRef.current;
    if (!chart || !series) return;
    if (!candles.length) {
      series.setData([]);
      return;
    }
    if (mode === 'candles') {
      (series as ISeriesApi<'Candlestick'>).setData(
        candles.map((c) => ({
          time: Math.floor(c.t / 1000) as UTCTimestamp,
          open: c.o,
          high: c.h,
          low: c.l,
          close: c.c,
        })),
      );
      (series as ISeriesApi<'Candlestick'>).applyOptions({
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
      });
    } else {
      (series as ISeriesApi<'Area'>).setData(
        candles.map((c) => ({ time: Math.floor(c.t / 1000) as UTCTimestamp, value: c.c })),
      );
      (series as ISeriesApi<'Area'>).applyOptions({
        lineColor: '#3d7bff',
        lineWidth: 2,
        topColor: 'rgba(61,123,255,0.22)',
        bottomColor: 'rgba(61,123,255,0.01)',
        priceLineVisible: true,
        priceLineColor: 'rgba(61,123,255,0.4)',
      });
    }
    chart.timeScale().fitContent();
  }, [candles, mode]);

  return <div ref={containerRef} className={cx('w-full', className)} style={{ minHeight: height }} />;
}

/* ---------------------------- Distribution ---------------------------- */

export function DistributionChart({
  bins,
  height = 180,
  target,
}: {
  bins: { bin: number; count: number }[];
  height?: number;
  target?: number;
}) {
  const max = Math.max(...bins.map((b) => b.count), 1);
  const min = bins.length ? bins[0].bin : 0;
  const maxX = bins.length ? bins[bins.length - 1].bin : 1;
  const range = maxX - min || 1;
  const targetPct = target !== undefined ? Math.min(100, Math.max(0, ((target - min) / range) * 100)) : null;
  return (
    <div className="relative w-full" style={{ height }}>
      <div className="flex h-full items-end gap-[2px]">
        {bins.map((b, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm bg-brand/70"
            style={{ height: `${(b.count / max) * 100}%`, opacity: 0.45 + 0.55 * (b.count / max) }}
            title={`${fmtNum(b.bin)} € : ${b.count} trajectoires`}
          />
        ))}
      </div>
      {targetPct !== null ? (
        <div className="absolute -top-1 bottom-0 w-px bg-warn" style={{ left: `${targetPct}%` }} />
      ) : null}
      {targetPct !== null ? (
        <div className="absolute -top-5 -translate-x-1/2 text-[10px] font-medium text-warn" style={{ left: `${targetPct}%` }}>
          objectif
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------- Donut ------------------------------- */

export function DonutChart({
  slices,
  size = 168,
}: {
  slices: { label: string; value: number; color: string }[];
  size?: number;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = size / 2 - 8;
  const cx0 = size / 2;
  const cy0 = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <circle cx={cx0} cy={cy0} r={r} fill="none" stroke="#1b2742" strokeWidth="14" />
        {slices.map((s, i) => {
          const frac = s.value / total;
          const dash = frac * circumference;
          const el = (
            <circle
              key={i}
              cx={cx0}
              cy={cy0}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="14"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx0} ${cy0})`}
            />
          );
          offset += dash;
          return el;
        })}
        <text x={cx0} y={cy0 - 4} textAnchor="middle" fill="#e8ecf4" fontSize="15" fontWeight="600">
          {fmtNum(total, 0)} €
        </text>
        <text x={cx0} y={cy0 + 14} textAnchor="middle" fill="#8b96ab" fontSize="10">
          total
        </text>
      </svg>
      <div className="space-y-1.5">
        {slices.map((s, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-ink-soft">{s.label}</span>
            <span className="ml-auto tabular-nums text-ink-muted">{((s.value / total) * 100).toFixed(1)} %</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Sparkline ---------------------------- */

export function Sparkline({ values, width = 96, height = 30, positive }: { values: number[]; width?: number; height?: number; positive?: boolean }) {
  const path = useMemo(() => {
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const step = width / (values.length - 1);
    return values
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(2)},${(height - 2 - ((v - min) / range) * (height - 4)).toFixed(2)}`)
      .join(' ');
  }, [values, width, height]);
  const tone = positive === undefined ? '#8b96ab' : positive ? '#22c55e' : '#ef4444';
  return (
    <svg width={width} height={height} className="shrink-0">
      <path d={path} fill="none" stroke={tone} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
