import { useEffect, useState } from 'react';
import {
  formatIndianCommas,
  formatIndianCompact,
  parseIndianNumber,
} from '../utils/formatters';
import { InfoTooltip } from './InfoTooltip';

interface CurrencySliderInputProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  tooltip?: { title: string; content: string };
  disabled?: boolean;
  helperText?: string;
}

export function CurrencySliderInput({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  tooltip,
  disabled = false,
  helperText,
}: CurrencySliderInputProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(() => formatIndianCommas(value));

  useEffect(() => {
    if (!isEditing) {
      setDraft(formatIndianCommas(value));
    }
  }, [value, isEditing]);

  const sliderPercent = Math.min(
    100,
    Math.max(0, ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100)
  );

  return (
    <div className="space-y-1 min-w-0 w-full">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <label
          htmlFor={id}
          className="flex items-center gap-1 text-sm sm:text-base font-medium text-slate-700 min-w-0"
        >
          <span className="leading-snug break-words">{label}</span>
          {tooltip && <InfoTooltip title={tooltip.title} content={tooltip.content} />}
        </label>

        <div className="relative flex items-center w-28 sm:w-32 shrink-0">
          <span className="pointer-events-none absolute left-2.5 text-sm font-medium text-slate-500">
            ₹
          </span>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            disabled={disabled}
            value={isEditing ? draft : formatIndianCommas(value)}
            onFocus={(e) => {
              setIsEditing(true);
              setDraft(String(Math.round(value)));
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              const parsed = parseIndianNumber(raw);
              onChange(Math.min(max * 10, Math.max(0, parsed)));
            }}
            onBlur={() => {
              setIsEditing(false);
              const parsed = parseIndianNumber(draft);
              const clamped = Math.max(min, Math.round(parsed));
              onChange(clamped);
              setDraft(formatIndianCommas(clamped));
            }}
            className={`font-mono-num min-h-[44px] w-full rounded-lg border border-slate-200 bg-white py-2 pl-6 pr-2 text-right text-base sm:text-sm font-medium text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none ${
              disabled ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''
            }`}
          />
        </div>
      </div>

      {/* Touch hit-area for smooth finger dragging */}
      <div className="min-h-[40px] flex items-center w-full">
        <input
          type="range"
          aria-label={`${label} slider`}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={Math.min(max, Math.max(min, value))}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{
            background: `linear-gradient(to right, #0f172a 0%, #0f172a ${sliderPercent}%, #e2e8f0 ${sliderPercent}%, #e2e8f0 100%)`,
          }}
          className="fintech-slider"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 gap-2">
        <span className="font-mono-num">{formatIndianCompact(min)}</span>
        <span className="font-mono-num font-medium text-slate-700">
          {helperText ?? formatIndianCompact(value)}
        </span>
        <span className="font-mono-num">{formatIndianCompact(max)}</span>
      </div>
    </div>
  );
}

interface NumberSliderInputProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
  tooltip?: { title: string; content: string };
  decimals?: number;
  helperNote?: string;
}

export function NumberSliderInput({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  tooltip,
  decimals = 0,
  helperNote,
}: NumberSliderInputProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    if (!isEditing) {
      setDraft(decimals > 0 ? value.toFixed(decimals) : String(Math.round(value)));
    }
  }, [value, isEditing, decimals]);

  const sliderPercent = Math.min(
    100,
    Math.max(0, ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100)
  );

  return (
    <div className="space-y-1 min-w-0 w-full">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <label
          htmlFor={id}
          className="flex items-center gap-1 text-sm sm:text-base font-medium text-slate-700 min-w-0"
        >
          <span className="leading-snug break-words">{label}</span>
          {tooltip && <InfoTooltip title={tooltip.title} content={tooltip.content} />}
        </label>

        <div className="flex items-center justify-end gap-1.5 w-28 sm:w-32 shrink-0">
          <input
            id={id}
            type="number"
            inputMode={decimals > 0 ? 'decimal' : 'numeric'}
            min={min}
            max={max}
            step={step}
            value={isEditing ? draft : decimals > 0 ? value.toFixed(decimals) : Math.round(value)}
            onFocus={(e) => {
              setIsEditing(true);
              setDraft(String(value));
              e.currentTarget.select();
            }}
            onChange={(e) => {
              setDraft(e.target.value);
              const parsed = Number.parseFloat(e.target.value);
              if (Number.isFinite(parsed)) {
                onChange(Math.min(max, Math.max(min, parsed)));
              }
            }}
            onBlur={() => {
              setIsEditing(false);
              const parsed = Number.parseFloat(draft);
              const clamped = Number.isFinite(parsed)
                ? Math.min(max, Math.max(min, parsed))
                : value;
              onChange(clamped);
            }}
            className="font-mono-num min-h-[44px] w-20 rounded-lg border border-slate-200 bg-white py-2 px-2 text-right text-base sm:text-sm font-medium text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none"
          />
          <span className="text-xs font-medium text-slate-500 shrink-0">{unit}</span>
        </div>
      </div>

      {/* Touch hit-area for smooth finger dragging */}
      <div className="min-h-[40px] flex items-center w-full">
        <input
          type="range"
          aria-label={`${label} slider`}
          min={min}
          max={max}
          step={step}
          value={Math.min(max, Math.max(min, value))}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{
            background: `linear-gradient(to right, #0f172a 0%, #0f172a ${sliderPercent}%, #e2e8f0 ${sliderPercent}%, #e2e8f0 100%)`,
          }}
          className="fintech-slider"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 gap-2">
        <span className="font-mono-num">
          {min} {unit}
        </span>
        {helperNote && (
          <span className="font-mono-num text-slate-600 text-center">{helperNote}</span>
        )}
        <span className="font-mono-num">
          {max} {unit}
        </span>
      </div>
    </div>
  );
}
