import Chart from 'chart.js/auto';
import { useEffect, useRef } from 'react';
import { SimulationResult } from '../types/retirement';
import { formatAxisINR, formatIndianCompact } from '../utils/formatters';
import { AdSlot } from './AdSlot';

interface ChartsPanelProps {
  result: SimulationResult;
  retirementAge: number;
  enableStressTest: boolean;
  applyTaxDrag: boolean;
  currentMonthlyLifestyle: number;
  currentMonthlyMedical: number;
}

export function ChartsPanel({
  result,
  retirementAge,
  enableStressTest,
  applyTaxDrag,
  currentMonthlyLifestyle,
  currentMonthlyMedical,
}: ChartsPanelProps) {
  const trajectoryCanvasRef = useRef<HTMLCanvasElement>(null);
  const expenseCanvasRef = useRef<HTMLCanvasElement>(null);
  const trajectoryChartRef = useRef<Chart | null>(null);
  const expenseChartRef = useRef<Chart | null>(null);

  // 1. Your Money Journey (Line Chart)
  useEffect(() => {
    const canvas = trajectoryCanvasRef.current;
    if (!canvas) return;

    if (trajectoryChartRef.current) {
      trajectoryChartRef.current.destroy();
    }

    const labels = result.baselineRows.map((r) => `Age ${r.age}`);
    const baselineData = result.baselineRows.map((r) =>
      Math.round(r.closingBalance)
    );
    const stressData = result.stressRows
      ? result.stressRows.map((r) => Math.round(r.closingBalance))
      : null;

    const retirementIndex = result.baselineRows.findIndex(
      (r) => r.age === retirementAge
    );

    const retirementLinePlugin = {
      id: 'retirementMarker',
      afterDatasetsDraw(chart: Chart) {
        if (retirementIndex < 0) return;
        const { ctx, chartArea, scales } = chart;
        const xScale = scales.x;
        if (!xScale || !chartArea) return;

        const xPos = xScale.getPixelForValue(retirementIndex);
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.25;
        ctx.moveTo(xPos, chartArea.top);
        ctx.lineTo(xPos, chartArea.bottom);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#0f172a';
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = xPos > chartArea.right - 95 ? 'right' : 'left';
        const labelX = xPos > chartArea.right - 95 ? xPos - 6 : xPos + 6;
        ctx.fillText(`Retire Age ${retirementAge}`, labelX, chartArea.top + 14);
        ctx.restore();
      },
    };

    const datasets = [
      {
        label: 'Total Retirement Fund',
        data: baselineData,
        borderColor: '#059669',
        backgroundColor: 'rgba(5, 150, 105, 0.10)',
        borderWidth: 2.25,
        fill: true,
        tension: 0.25,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#059669',
      },
    ];

    if (enableStressTest && stressData) {
      datasets.push({
        label: 'After Market Crash',
        data: stressData,
        borderColor: '#e11d48',
        backgroundColor: 'rgba(225, 29, 72, 0.06)',
        borderWidth: 2,
        borderDash: [6, 4],
        fill: false,
        tension: 0.25,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#e11d48',
      } as typeof datasets[0]);
    }

    trajectoryChartRef.current = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            display: enableStressTest,
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              font: {
                family: '"Plus Jakarta Sans", sans-serif',
                size: 11,
                weight: 500,
              },
              color: '#334155',
            },
          },
          tooltip: {
            backgroundColor: '#0f172a',
            titleFont: {
              family: '"Plus Jakarta Sans", sans-serif',
              size: 12,
              weight: 600,
            },
            bodyFont: {
              family: '"IBM Plex Mono", monospace',
              size: 12,
            },
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              title(items) {
                const idx = items[0]?.dataIndex ?? 0;
                const row = result.baselineRows[idx];
                if (!row) return '';
                const phaseLabel =
                  row.phase === 'accumulation' ? 'Saving Years' : 'Spending Years';
                return `Age ${row.age} · ${phaseLabel}`;
              },
              label(ctx) {
                const val = Number(ctx.parsed.y ?? 0);
                return ` ${ctx.dataset.label}: ${formatIndianCompact(val)}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              autoSkip: true,
              autoSkipPadding: 14,
              maxRotation: 0,
              maxTicksLimit: 6,
              color: '#64748b',
              font: {
                family: '"IBM Plex Mono", monospace',
                size: 11,
              },
            },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: 'rgba(226, 232, 240, 0.7)' },
            ticks: {
              maxTicksLimit: 6,
              color: '#64748b',
              font: {
                family: '"IBM Plex Mono", monospace',
                size: 11,
              },
              callback(value) {
                return formatAxisINR(Number(value));
              },
            },
          },
        },
      },
      plugins: [retirementLinePlugin],
    });

    return () => {
      trajectoryChartRef.current?.destroy();
      trajectoryChartRef.current = null;
    };
  }, [result, retirementAge, enableStressTest]);

  // 2. Future Monthly Bill (Donut Chart)
  useEffect(() => {
    const canvas = expenseCanvasRef.current;
    if (!canvas) return;

    if (expenseChartRef.current) {
      expenseChartRef.current.destroy();
    }

    const { futureMonthlyLifestyle, futureMonthlyMedical, futureMonthlyTaxImpact } =
      result.summary;

    const labels = ['Home Expense', 'Medical Expense'];
    const values = [
      Math.round(futureMonthlyLifestyle),
      Math.round(futureMonthlyMedical),
    ];
    const colors = ['#0f172a', '#059669'];

    if (applyTaxDrag && futureMonthlyTaxImpact > 0) {
      labels.push('Tax');
      values.push(Math.round(futureMonthlyTaxImpact));
      colors.push('#d97706');
    }

    expenseChartRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderColor: '#ffffff',
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            bodyFont: {
              family: '"IBM Plex Mono", monospace',
              size: 12,
            },
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label(ctx) {
                const val = Number(ctx.parsed ?? 0);
                const total = values.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? ((val / total) * 100).toFixed(0) : '0';
                return ` ${ctx.label}: ${formatIndianCompact(val)}/mo (${pct}%)`;
              },
            },
          },
        },
      },
    });

    return () => {
      expenseChartRef.current?.destroy();
      expenseChartRef.current = null;
    };
  }, [result, applyTaxDrag]);

  const { futureMonthlyLifestyle, futureMonthlyMedical, futureMonthlyTaxImpact } =
    result.summary;
  const totalRetirementMonthlyOutflow =
    futureMonthlyLifestyle +
    futureMonthlyMedical +
    (applyTaxDrag ? futureMonthlyTaxImpact : 0);

  const breakdownRows = [
    {
      label: 'Home Expense',
      color: 'bg-slate-900',
      futureVal: futureMonthlyLifestyle,
      todayVal: currentMonthlyLifestyle,
      share:
        totalRetirementMonthlyOutflow > 0
          ? (futureMonthlyLifestyle / totalRetirementMonthlyOutflow) * 100
          : 0,
    },
    {
      label: 'Medical Expense',
      color: 'bg-emerald-600',
      futureVal: futureMonthlyMedical,
      todayVal: currentMonthlyMedical,
      share:
        totalRetirementMonthlyOutflow > 0
          ? (futureMonthlyMedical / totalRetirementMonthlyOutflow) * 100
          : 0,
    },
    {
      label: applyTaxDrag ? 'Tax' : 'Tax (Off)',
      color: applyTaxDrag ? 'bg-amber-600' : 'bg-slate-300',
      futureVal: applyTaxDrag ? futureMonthlyTaxImpact : 0,
      todayVal: null,
      share:
        applyTaxDrag && totalRetirementMonthlyOutflow > 0
          ? (futureMonthlyTaxImpact / totalRetirementMonthlyOutflow) * 100
          : 0,
    },
  ];

  return (
    <div id="projections" className="space-y-4 sm:space-y-5 w-full min-w-0">
      {/* Chart 1: Your Money Journey */}
      <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4 min-w-0">
          <h3 className="text-sm font-bold text-slate-900">
            Your Money Journey
          </h3>
          <span className="text-xs text-slate-500">
            Saving Years → Spending Years
          </span>
        </div>

        <div className="relative w-full h-[220px] sm:h-[280px] lg:h-[320px] min-w-0">
          <canvas ref={trajectoryCanvasRef} />
        </div>
      </div>

      {/* Slot 2: Fixed-Height AdSense-Safe Container (Zero CLS) */}
      <AdSlot variant="rectangle" />

      {/* Chart 2: Future Monthly Bill */}
      <div className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print-break-inside-avoid">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4 min-w-0">
          <h3 className="text-sm font-bold text-slate-900">
            Future Monthly Bill (Age {retirementAge})
          </h3>
          <span className="font-mono-num text-xs font-bold text-slate-900">
            {formatIndianCompact(totalRetirementMonthlyOutflow)} / mo
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center min-w-0">
          <div className="md:col-span-5 relative w-full h-[200px] sm:h-[220px] min-w-0 flex items-center justify-center">
            <canvas ref={expenseCanvasRef} />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-slate-500">
                Age {retirementAge}
              </span>
              <span className="font-mono-num text-sm font-bold text-slate-900">
                {formatIndianCompact(totalRetirementMonthlyOutflow)}
              </span>
            </div>
          </div>

          <div className="md:col-span-7 min-w-0 divide-y divide-slate-100">
            {breakdownRows.map((item) => (
              <div
                key={item.label}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 rounded-sm shrink-0 ${item.color}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">
                      {item.label}
                    </p>
                    {item.todayVal !== null && (
                      <p className="text-[11px] text-slate-500 font-mono-num">
                        Today: {formatIndianCompact(item.todayVal)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono-num text-xs font-bold text-slate-900">
                    {formatIndianCompact(item.futureVal)}/mo
                  </p>
                  <p className="font-mono-num text-[11px] text-slate-500">
                    {item.share.toFixed(0)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
