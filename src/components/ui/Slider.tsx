"use client";

import { useState, useCallback, useRef, forwardRef } from "react";

// Shared slider styling classes
const SLIDER_BASE_CLASSES = `
  w-full h-2 rounded-lg appearance-none cursor-pointer
  [&::-webkit-slider-thumb]:appearance-none
  [&::-webkit-slider-thumb]:w-4
  [&::-webkit-slider-thumb]:h-4
  [&::-webkit-slider-thumb]:rounded-full
  [&::-webkit-slider-thumb]:cursor-grab
  [&::-webkit-slider-thumb]:active:cursor-grabbing
  [&::-moz-range-thumb]:w-4
  [&::-moz-range-thumb]:h-4
  [&::-moz-range-thumb]:rounded-full
  [&::-moz-range-thumb]:border-0
  [&::-moz-range-thumb]:cursor-grab
  [&::-moz-range-thumb]:active:cursor-grabbing
  disabled:opacity-50 disabled:cursor-not-allowed
`;

const THUMB_BLUE = `
  [&::-webkit-slider-thumb]:bg-blue-500
  [&::-webkit-slider-thumb]:transition-colors
  [&::-webkit-slider-thumb]:hover:bg-blue-400
  [&::-moz-range-thumb]:bg-blue-500
`;

const THUMB_WHITE = `
  [&::-webkit-slider-thumb]:bg-white
  [&::-webkit-slider-thumb]:border-2
  [&::-webkit-slider-thumb]:border-gray-400
  [&::-moz-range-thumb]:bg-white
  [&::-moz-range-thumb]:border-2
  [&::-moz-range-thumb]:border-gray-400
`;

export interface SliderProps {
  id?: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  disabled?: boolean;
  label?: string;
  showValue?: boolean;
  valueFormatter?: (value: number) => string;
  variant?: "blue" | "white";
  trackStyle?: React.CSSProperties;
  className?: string;
  "aria-label"?: string;
}

/**
 * Reusable slider component with drag support.
 * 
 * - `onChange` is called during dragging for visual feedback
 * - `onChangeEnd` is called when dragging ends (for API calls)
 * - If only `onChange` is provided, it's called on both drag and release
 */
export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  function Slider(
    {
      id,
      min,
      max,
      value: controlledValue,
      onChange,
      onChangeEnd,
      disabled = false,
      label,
      showValue = true,
      valueFormatter = (v) => String(v),
      variant = "blue",
      trackStyle,
      className = "",
      "aria-label": ariaLabel,
    },
    ref
  ) {
    const [localValue, setLocalValue] = useState(controlledValue);
    const isDragging = useRef(false);
    const pendingValue = useRef(controlledValue);

    // Sync local value when controlled value changes externally
    const displayValue = isDragging.current ? localValue : controlledValue;

    const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseInt(e.target.value, 10);
      setLocalValue(newValue);
      pendingValue.current = newValue;
      isDragging.current = true;
      onChange(newValue);
    }, [onChange]);

    const handlePointerUp = useCallback(() => {
      if (isDragging.current) {
        isDragging.current = false;
        if (onChangeEnd) {
          onChangeEnd(pendingValue.current);
        }
      }
    }, [onChangeEnd]);

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = parseInt(e.target.value, 10);
        setLocalValue(newValue);
        pendingValue.current = newValue;
        
        if (!isDragging.current) {
          onChange(newValue);
          if (onChangeEnd) {
            onChangeEnd(newValue);
          }
        }
      },
      [onChange, onChangeEnd]
    );

    const thumbClasses = variant === "white" ? THUMB_WHITE : THUMB_BLUE;
    const trackClasses = trackStyle ? "" : "bg-gray-700";

    return (
      <div className={`flex flex-col gap-2 ${className}`}>
        {(label || showValue) && (
          <div className="flex justify-between items-center">
            {label && (
              <label htmlFor={id} className="text-sm font-medium text-gray-300">
                {label}
              </label>
            )}
            {showValue && (
              <span className="text-sm text-gray-500">
                {valueFormatter(displayValue)}
              </span>
            )}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          type="range"
          min={min}
          max={max}
          value={displayValue}
          onInput={handleInput}
          onChange={handleChange}
          onPointerUp={handlePointerUp}
          onTouchEnd={handlePointerUp}
          disabled={disabled}
          aria-label={ariaLabel || label}
          className={`${SLIDER_BASE_CLASSES} ${trackClasses} ${thumbClasses}`}
          style={trackStyle}
        />
      </div>
    );
  }
);

// Convenience component for hue sliders with rainbow gradient
export type HueSliderProps = Omit<SliderProps, "min" | "max" | "variant" | "trackStyle" | "valueFormatter">;

export function HueSlider(props: HueSliderProps) {
  return (
    <Slider
      {...props}
      min={0}
      max={360}
      variant="white"
      valueFormatter={(v) => `${v}°`}
      trackStyle={{
        background:
          "linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)",
      }}
    />
  );
}

// Convenience component for saturation sliders
export type SaturationSliderProps = Omit<SliderProps, "min" | "max" | "valueFormatter">;

export function SaturationSlider(props: SaturationSliderProps) {
  return (
    <Slider
      {...props}
      min={0}
      max={255}
      valueFormatter={(v) => `${Math.round((v / 255) * 100)}%`}
    />
  );
}
