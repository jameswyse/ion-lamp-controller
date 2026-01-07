"use client";

import { useState, useCallback } from "react";
import { getMoodConfig, type MoodControl, type PresetOption } from "@/lib/mood-configs";
import { Slider, HueSlider, SaturationSlider } from "@/components/ui/Slider";
import type { MoodName } from "@/lib/ionode";

interface MoodControlsProps {
  mood: MoodName;
  onConfigChange: (
    option: string,
    value?: number,
    hue?: number,
    saturation?: number
  ) => void;
  disabled?: boolean;
}

interface ColorValue {
  hue: number;
  saturation: number;
}

function SliderControl({
  control,
  onChange,
  disabled,
}: {
  control: Extract<MoodControl, { type: "slider" }>;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(control.defaultValue ?? control.min);

  return (
    <Slider
      id={`slider-${control.name}`}
      min={control.min}
      max={control.max}
      value={value}
      onChange={setValue}
      onChangeEnd={onChange}
      disabled={disabled}
      label={control.label}
    />
  );
}

function ColorControl({
  control,
  onChange,
  disabled,
}: {
  control: Extract<MoodControl, { type: "color" }>;
  onChange: (hue: number, saturation: number) => void;
  disabled?: boolean;
}) {
  const [color, setColor] = useState<ColorValue>({ hue: 0, saturation: 255 });

  const handleHueChange = useCallback((hue: number) => {
    setColor((prev) => ({ ...prev, hue }));
  }, []);

  const handleHueChangeEnd = useCallback(
    (hue: number) => {
      onChange(hue, color.saturation);
    },
    [onChange, color.saturation]
  );

  const handleSatChange = useCallback((saturation: number) => {
    setColor((prev) => ({ ...prev, saturation }));
  }, []);

  const handleSatChangeEnd = useCallback(
    (saturation: number) => {
      onChange(color.hue, saturation);
    },
    [onChange, color.hue]
  );

  const previewColor = `hsl(${color.hue}, ${Math.round((color.saturation / 255) * 100)}%, 50%)`;

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-300">
        {control.label}
      </label>

      <div
        className="w-full h-8 rounded-lg border border-gray-600"
        style={{ backgroundColor: previewColor }}
      />

      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-center">
          <label htmlFor={`${control.name}-hue`} className="text-xs text-gray-400">
            Hue
          </label>
          <span className="text-xs text-gray-500">{color.hue}°</span>
        </div>
        <HueSlider
          id={`${control.name}-hue`}
          value={color.hue}
          onChange={handleHueChange}
          onChangeEnd={handleHueChangeEnd}
          disabled={disabled}
          aria-label={`${control.label} Hue`}
          showValue={false}
        />
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex justify-between items-center">
          <label htmlFor={`${control.name}-saturation`} className="text-xs text-gray-400">
            Saturation
          </label>
          <span className="text-xs text-gray-500">
            {Math.round((color.saturation / 255) * 100)}%
          </span>
        </div>
        <SaturationSlider
          id={`${control.name}-saturation`}
          value={color.saturation}
          onChange={handleSatChange}
          onChangeEnd={handleSatChangeEnd}
          disabled={disabled}
          aria-label={`${control.label} Saturation`}
          showValue={false}
        />
      </div>
    </div>
  );
}

function ToggleControl({
  control,
  onChange,
  disabled,
}: {
  control: Extract<MoodControl, { type: "toggle" }>;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
}) {
  const [enabled, setEnabled] = useState(control.defaultValue ?? false);

  const handleToggle = useCallback(() => {
    const newValue = !enabled;
    setEnabled(newValue);
    onChange(newValue);
  }, [enabled, onChange]);

  return (
    <div className="flex items-center justify-between">
      <label className="text-sm font-medium text-gray-300">
        {control.label}
      </label>
      <button
        onClick={handleToggle}
        disabled={disabled}
        className={`
          relative w-12 h-6 rounded-full transition-all
          ${enabled ? "bg-blue-600" : "bg-gray-600"}
          ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
        `}
      >
        <span
          className={`
            absolute top-1 w-4 h-4 rounded-full bg-white transition-all
            ${enabled ? "left-7" : "left-1"}
          `}
        />
      </button>
    </div>
  );
}

function PresetControl({
  control,
  onPresetChange,
  onColorChange,
  disabled,
}: {
  control: Extract<MoodControl, { type: "preset" }>;
  onPresetChange: (value: number) => void;
  onColorChange: (hue: number, saturation: number) => void;
  disabled?: boolean;
}) {
  // Don't pre-select any option - wait for user interaction
  const [selected, setSelected] = useState<string | null>(null);
  // Custom color state
  const [customColor, setCustomColor] = useState<ColorValue>({ hue: 0, saturation: 255 });

  const selectedOption = control.options.find((o) => o.id === selected);
  const isCustomSelected = selectedOption?.isCustom === true;

  const handleSelect = useCallback(
    (option: PresetOption) => {
      setSelected(option.id);

      // If it's a firmware preset (has configValue), use preset API
      if (option.configValue !== undefined) {
        onPresetChange(option.configValue);
      }
      // If it's a color preset (has hue/saturation), use color API
      else if (option.hue !== undefined && option.saturation !== undefined) {
        onColorChange(option.hue, option.saturation);
      }
      // If it's custom, don't send anything until sliders are adjusted
    },
    [onPresetChange, onColorChange]
  );

  const handleHueChange = useCallback((hue: number) => {
    setCustomColor((prev) => ({ ...prev, hue }));
  }, []);

  const handleHueChangeEnd = useCallback(
    (hue: number) => {
      onColorChange(hue, customColor.saturation);
    },
    [onColorChange, customColor.saturation]
  );

  const handleSatChange = useCallback((saturation: number) => {
    setCustomColor((prev) => ({ ...prev, saturation }));
  }, []);

  const handleSatChangeEnd = useCallback(
    (saturation: number) => {
      onColorChange(customColor.hue, saturation);
    },
    [onColorChange, customColor.hue]
  );

  const previewColor = `hsl(${customColor.hue}, ${Math.round((customColor.saturation / 255) * 100)}%, 50%)`;

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-300">
        {control.label}
      </label>
      <div className="flex flex-wrap gap-2">
        {control.options.map((option) => (
          <button
            key={option.id}
            onClick={() => handleSelect(option)}
            disabled={disabled}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all
              ${
                selected === option.id
                  ? "bg-blue-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }
              ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
            `}
          >
            {option.cssColor && !option.isCustom && (
              <span
                className="w-3 h-3 rounded-full border border-white/30"
                style={{ backgroundColor: option.cssColor }}
              />
            )}
            {option.isCustom && (
              <span
                className="w-3 h-3 rounded-full border border-white/30"
                style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }}
              />
            )}
            {option.label}
          </button>
        ))}
      </div>

      {/* Custom color sliders - only shown when Custom is selected */}
      {isCustomSelected && (
        <div className="flex flex-col gap-3 mt-2 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
          <div
            className="w-full h-8 rounded-lg border border-gray-600"
            style={{ backgroundColor: previewColor }}
          />

          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <label htmlFor="custom-hue" className="text-xs text-gray-400">
                Hue
              </label>
              <span className="text-xs text-gray-500">{customColor.hue}°</span>
            </div>
            <HueSlider
              id="custom-hue"
              value={customColor.hue}
              onChange={handleHueChange}
              onChangeEnd={handleHueChangeEnd}
              disabled={disabled}
              aria-label="Custom Hue"
              showValue={false}
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <label htmlFor="custom-saturation" className="text-xs text-gray-400">
                Saturation
              </label>
              <span className="text-xs text-gray-500">
                {Math.round((customColor.saturation / 255) * 100)}%
              </span>
            </div>
            <SaturationSlider
              id="custom-saturation"
              value={customColor.saturation}
              onChange={handleSatChange}
              onChangeEnd={handleSatChangeEnd}
              disabled={disabled}
              aria-label="Custom Saturation"
              showValue={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function MoodControls({
  mood,
  onConfigChange,
  disabled,
}: MoodControlsProps) {
  const config = getMoodConfig(mood);

  if (!config || config.controls.length === 0) {
    return (
      <div className="text-center text-gray-500 py-8">
        No controls available for this mood
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="text-3xl">{config.icon}</span>
        <div>
          <h3 className="text-lg font-semibold text-white">{config.label}</h3>
          <p className="text-sm text-gray-400">{config.description}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {config.controls.map((control) => {
          switch (control.type) {
            case "slider":
              return (
                <SliderControl
                  key={control.name}
                  control={control}
                  onChange={(value) => onConfigChange(control.name, value)}
                  disabled={disabled}
                />
              );
            case "color":
              return (
                <ColorControl
                  key={control.name}
                  control={control}
                  onChange={(hue, saturation) =>
                    onConfigChange(control.name, undefined, hue, saturation)
                  }
                  disabled={disabled}
                />
              );
            case "toggle":
              return (
                <ToggleControl
                  key={control.name}
                  control={control}
                  onChange={(enabled) =>
                    onConfigChange(control.name, enabled ? 1 : 0)
                  }
                  disabled={disabled}
                />
              );
            case "preset":
              return (
                <PresetControl
                  key={control.name}
                  control={control}
                  onPresetChange={(value) => onConfigChange(control.name, value)}
                  onColorChange={(hue, saturation) =>
                    onConfigChange(control.name, undefined, hue, saturation)
                  }
                  disabled={disabled}
                />
              );
            default:
              return null;
          }
        })}
      </div>
    </div>
  );
}
