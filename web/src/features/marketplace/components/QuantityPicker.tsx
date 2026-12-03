"use client";

import { Minus, Plus } from "lucide-react";
import { formatNumber } from "@/src/lib/format";
import type { MarketplaceUnit } from "../types";

interface QuantityPickerProps {
  quantity: string;
  setQuantity: (value: string) => void;
  unit: MarketplaceUnit;
  stock: number;
  disabled: boolean;
}

const roundTo2 = (value: number) => Math.round(value * 100) / 100;
const unitLabel = (unit: MarketplaceUnit) => (unit === "kilo" ? "kg" : unit);

/** Quick amounts a buyer can tap. Kilos start at half a kilo; sacks and piles go by whole ones. */
function quickAmounts(unit: MarketplaceUnit) {
  return unit === "kilo" ? [0.5, 1, 1.5, 2, 3] : [1, 2, 3, 5];
}

function pillText(amount: number, unit: MarketplaceUnit) {
  if (unit === "kilo") return amount < 1 ? `${amount * 1000}g` : `${formatNumber(amount)}kg`;
  return `${formatNumber(amount)} ${unit}`;
}

export function QuantityPicker({ quantity, setQuantity, unit, stock, disabled }: QuantityPickerProps) {
  const step = unit === "kilo" ? 0.5 : 1;
  const smallest = Math.min(step, stock);
  const current = Number(quantity);
  const amounts = quickAmounts(unit).filter((amount) => amount <= stock);
  const move = (direction: 1 | -1) => {
    const base = Number.isFinite(current) ? current : 0;
    setQuantity(String(Math.min(stock, Math.max(smallest, roundTo2(base + direction * step)))));
  };
  const atMin = Number.isFinite(current) && current <= smallest;
  const atMax = Number.isFinite(current) && current >= stock;
  const control = "flex size-11 shrink-0 items-center justify-center text-agrivive-ink transition hover:bg-agrivive-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary/30 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="space-y-3">
      {amounts.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
          {amounts.map((amount) => {
            const selected = current === amount;
            return (
              <button
                key={amount}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => setQuantity(String(amount))}
                className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold tabular-nums transition disabled:opacity-50 ${
                  selected
                    ? "border-agrivive-primary bg-agrivive-mist text-agrivive-primary"
                    : "border-agrivive-line bg-white text-agrivive-ink hover:border-agrivive-primary/40"
                }`}
              >
                {pillText(amount, unit)}
              </button>
            );
          })}
        </div>
      ) : null}
      <div className="inline-flex items-center overflow-hidden rounded-xl border border-agrivive-line bg-white">
        <button type="button" aria-label="Take away one step" onClick={() => move(-1)} disabled={disabled || atMin} className={control}>
          <Minus className="size-4" />
        </button>
        <div className="flex items-center gap-1 border-x border-agrivive-line px-3">
          <input
            id="reservation-quantity"
            type="number"
            inputMode="decimal"
            min="0.01"
            max={stock}
            step="0.01"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            disabled={disabled}
            aria-label={`Quantity in ${unitLabel(unit)}`}
            className="h-11 w-16 bg-transparent text-center text-base font-semibold tabular-nums text-agrivive-ink outline-none disabled:opacity-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="text-sm text-muted-foreground">{unitLabel(unit)}</span>
        </div>
        <button type="button" aria-label="Add one step" onClick={() => move(1)} disabled={disabled || atMax} className={control}>
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}
