import { render, screen, fireEvent } from "@testing-library/react";
import { MoodGrid } from "@/components/MoodGrid";
import { MOOD_CONFIGS } from "@/lib/mood-configs";

describe("MoodGrid", () => {
  const defaultProps = {
    selectedMood: "light" as const,
    onSelectMood: jest.fn(),
    disabled: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders all mood buttons except off", () => {
    render(<MoodGrid {...defaultProps} />);

    // All moods except "off" should be visible
    const moodsWithoutOff = MOOD_CONFIGS.filter((c) => c.name !== "off");
    for (const config of moodsWithoutOff) {
      expect(screen.getByText(config.label)).toBeInTheDocument();
    }
  });

  it("renders mood icons", () => {
    render(<MoodGrid {...defaultProps} />);

    // Check for some icons
    expect(screen.getByText("💡")).toBeInTheDocument(); // Light
    expect(screen.getByText("🔥")).toBeInTheDocument(); // Flame
    expect(screen.getByText("🌈")).toBeInTheDocument(); // Rainbow
  });

  it("highlights the selected mood", () => {
    render(<MoodGrid {...defaultProps} selectedMood="rainbow" />);

    const rainbowButton = screen.getByText("Rainbow").closest("button");
    expect(rainbowButton).toHaveClass("bg-blue-600");
  });

  it("calls onSelectMood when a mood is clicked", () => {
    render(<MoodGrid {...defaultProps} />);

    fireEvent.click(screen.getByText("Rainbow"));
    expect(defaultProps.onSelectMood).toHaveBeenCalledWith("rainbow");

    fireEvent.click(screen.getByText("Flame"));
    expect(defaultProps.onSelectMood).toHaveBeenCalledWith("flame");
  });

  it("disables buttons when disabled prop is true", () => {
    render(<MoodGrid {...defaultProps} disabled={true} />);

    const rainbowButton = screen.getByText("Rainbow").closest("button");
    expect(rainbowButton).toBeDisabled();
  });

  it("does not call onSelectMood when disabled", () => {
    render(<MoodGrid {...defaultProps} disabled={true} />);

    fireEvent.click(screen.getByText("Rainbow"));
    expect(defaultProps.onSelectMood).not.toHaveBeenCalled();
  });
});
