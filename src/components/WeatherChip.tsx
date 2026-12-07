"use client";

import { ChevronDown, CloudOff, CloudRain, Loader2, SlidersHorizontal, Sun } from "lucide-react";
import { useCallback, useState } from "react";
import { copy } from "@/copy/es-AR";
import type { WeatherController } from "@/lib/weather/useWeather";
import { Sheet } from "./Sheet";
import { WeatherCard, locationLabel } from "./WeatherCard";

/**
 * Compact weather summary for the Studio header. Tapping it opens the full
 * weather card (city search, manual mode) in a sheet.
 */
export function WeatherChip({ weather }: { weather: WeatherController }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { status, manualMode } = weather;
  const w = weather.weather;
  const loading = (status === "locating" || status === "loading") && !manualMode;

  let icon = <Loader2 className="size-4 animate-spin" />;
  let label: string = copy.weather.chip.loading;
  let detail: string | null = null;
  let tone = "bg-surface ring-line";

  if (!loading && w) {
    const rainy = w.precipitationProbability >= 30;
    icon = rainy ? <CloudRain className="size-4" /> : <Sun className="size-4" />;
    label = `${w.temperatureNow}°`;
    if (weather.useManual) {
      icon = status === "error" ? <CloudOff className="size-4" /> : <SlidersHorizontal className="size-4" />;
      detail = status === "error" ? copy.weather.chip.noForecast : copy.weather.chip.manual;
      tone = status === "error" ? "bg-warning-bg ring-warning/30 text-warning" : tone;
    } else {
      detail = `${w.precipitationProbability} %`;
    }
  }
  const place = !loading && !weather.useManual ? locationLabel(weather, true) : "";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex max-w-[12rem] shrink-0 items-center whitespace-nowrap gap-1.5 rounded-full px-3 py-2 text-sm ring-1 transition hover:bg-sand ${tone}`}
        aria-label={copy.weather.chip.open}
        aria-haspopup="dialog"
      >
        {icon}
        <span className="font-medium">{label}</span>
        {detail && <span className="text-xs opacity-75">{detail}</span>}
        {place && <span className="hidden truncate text-xs text-muted min-[380px]:inline">· {place}</span>}
        <ChevronDown className="size-3.5 shrink-0 opacity-60" />
      </button>
      <Sheet open={open} onClose={close} title={copy.weather.title}>
        <WeatherCard weather={weather} plain />
      </Sheet>
    </>
  );
}
