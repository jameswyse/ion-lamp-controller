import {
  MOOD_CONFIGS,
  getMoodConfig,
  getAllMoodNames,
} from "@/lib/mood-configs";
import { MOOD_NAMES } from "@/lib/ionode";

describe("mood-configs", () => {
  describe("MOOD_CONFIGS", () => {
    it("should have configurations for all moods", () => {
      const configNames = MOOD_CONFIGS.map((c) => c.name);
      for (const moodName of MOOD_NAMES) {
        expect(configNames).toContain(moodName);
      }
    });

    it("should have required properties for each mood config", () => {
      for (const config of MOOD_CONFIGS) {
        expect(config).toHaveProperty("name");
        expect(config).toHaveProperty("label");
        expect(config).toHaveProperty("icon");
        expect(config).toHaveProperty("description");
        expect(config).toHaveProperty("controls");
        expect(Array.isArray(config.controls)).toBe(true);
      }
    });

    it("should have valid control types", () => {
      const validTypes = ["slider", "color", "toggle", "preset"];
      for (const config of MOOD_CONFIGS) {
        for (const control of config.controls) {
          expect(validTypes).toContain(control.type);
        }
      }
    });

    it("slider controls should have min, max, and label", () => {
      for (const config of MOOD_CONFIGS) {
        for (const control of config.controls) {
          if (control.type === "slider") {
            expect(control).toHaveProperty("min");
            expect(control).toHaveProperty("max");
            expect(control).toHaveProperty("label");
            expect(typeof control.min).toBe("number");
            expect(typeof control.max).toBe("number");
            expect(control.max).toBeGreaterThan(control.min);
          }
        }
      }
    });

    it("preset controls should have options array with id and label", () => {
      for (const config of MOOD_CONFIGS) {
        for (const control of config.controls) {
          if (control.type === "preset") {
            expect(control).toHaveProperty("options");
            expect(Array.isArray(control.options)).toBe(true);
            expect(control.options.length).toBeGreaterThan(0);
            for (const option of control.options) {
              expect(option).toHaveProperty("id");
              expect(option).toHaveProperty("label");
            }
          }
        }
      }
    });
  });

  describe("getMoodConfig", () => {
    it("should return config for valid mood name", () => {
      const config = getMoodConfig("rainbow");
      expect(config).toBeDefined();
      expect(config?.name).toBe("rainbow");
      expect(config?.label).toBe("Rainbow");
    });

    it("should return undefined for invalid mood name", () => {
      // @ts-expect-error Testing invalid input
      const config = getMoodConfig("invalid_mood");
      expect(config).toBeUndefined();
    });

    it("should return config with controls for light mood", () => {
      const config = getMoodConfig("light");
      expect(config).toBeDefined();
      expect(config?.controls.length).toBeGreaterThan(0);

      // Light should have preset, brightness, and lowglow controls
      const controlNames = config?.controls.map((c) => c.name);
      expect(controlNames).toContain("preset");
      expect(controlNames).toContain("brightness");
      expect(controlNames).toContain("lowglow");
    });

    it("should return config with no controls for off mood", () => {
      const config = getMoodConfig("off");
      expect(config).toBeDefined();
      expect(config?.controls.length).toBe(0);
    });

    it("should have unified presets with firmware, color, and custom options for light", () => {
      const config = getMoodConfig("light");
      const presetControl = config?.controls.find((c) => c.name === "preset");
      expect(presetControl).toBeDefined();
      expect(presetControl?.type).toBe("preset");

      if (presetControl?.type === "preset") {
        // Should have firmware presets (with configValue), color presets (with hue/saturation), and custom
        const firmwarePresets = presetControl.options.filter(
          (o) => o.configValue !== undefined
        );
        const colorPresets = presetControl.options.filter(
          (o) => o.hue !== undefined && o.saturation !== undefined
        );
        const customOption = presetControl.options.find((o) => o.isCustom === true);
        
        expect(firmwarePresets.length).toBeGreaterThan(0);
        expect(colorPresets.length).toBeGreaterThan(0);
        expect(customOption).toBeDefined();
        expect(customOption?.id).toBe("custom");
      }
    });
  });

  describe("getAllMoodNames", () => {
    it("should return all mood names", () => {
      const names = getAllMoodNames();
      expect(names.length).toBe(MOOD_CONFIGS.length);
      expect(names).toContain("off");
      expect(names).toContain("light");
      expect(names).toContain("rainbow");
      expect(names).toContain("flame");
    });

    it("should return names in same order as MOOD_CONFIGS", () => {
      const names = getAllMoodNames();
      for (let i = 0; i < MOOD_CONFIGS.length; i++) {
        expect(names[i]).toBe(MOOD_CONFIGS[i].name);
      }
    });
  });
});
