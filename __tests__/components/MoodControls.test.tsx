import { render, screen, fireEvent } from "@testing-library/react";
import { MoodControls } from "@/components/MoodControls";

const defaultProps = {
  mood: "rainbow" as const,
  onConfigChange: jest.fn(),
  disabled: false,
};

describe("MoodControls", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders mood name and description", () => {
    render(<MoodControls {...defaultProps} />);

    expect(screen.getByText("Rainbow")).toBeInTheDocument();
    expect(screen.getByText("Smooth rainbow cycling")).toBeInTheDocument();
  });

  it("renders slider controls for rainbow mood", () => {
    render(<MoodControls {...defaultProps} />);

    expect(screen.getByLabelText("Speed")).toBeInTheDocument();
    expect(screen.getByLabelText("Brightness")).toBeInTheDocument();
  });

  it("renders toggle controls", () => {
    render(<MoodControls {...defaultProps} />);

    expect(screen.getByText("Reverse Direction")).toBeInTheDocument();
  });

  it("calls onConfigChange when slider changes", () => {
    render(<MoodControls {...defaultProps} />);

    const slider = screen.getByLabelText("Speed");
    fireEvent.change(slider, { target: { value: "100" } });

    expect(defaultProps.onConfigChange).toHaveBeenCalledWith("speed", 100);
  });

  it("calls onConfigChange when toggle is clicked", () => {
    render(<MoodControls {...defaultProps} />);

    const toggleButton = screen.getByText("Reverse Direction").closest("div")?.querySelector("button");
    if (toggleButton) {
      fireEvent.click(toggleButton);
      expect(defaultProps.onConfigChange).toHaveBeenCalledWith("reverse", 1);
    }
  });

  it("renders preset controls for light mood", () => {
    render(<MoodControls {...defaultProps} mood="light" />);

    expect(screen.getByText("Light Preset")).toBeInTheDocument();
    expect(screen.getByText("Candle")).toBeInTheDocument();
    expect(screen.getByText("Incandescent")).toBeInTheDocument();
    expect(screen.getByText("Warm 2700K")).toBeInTheDocument();
  });

  it("renders color controls for flame mood", () => {
    render(<MoodControls {...defaultProps} mood="flame" />);

    expect(screen.getByText("Flame Color")).toBeInTheDocument();
    expect(screen.getByLabelText("Flame Color Hue")).toBeInTheDocument();
    expect(screen.getByLabelText("Flame Color Saturation")).toBeInTheDocument();
  });

  it("disables controls when disabled prop is true", () => {
    render(<MoodControls {...defaultProps} disabled={true} />);

    const slider = screen.getByLabelText("Speed");
    expect(slider).toBeDisabled();
  });

  it("shows no controls message for off mood", () => {
    render(<MoodControls {...defaultProps} mood="off" />);

    expect(screen.getByText("No controls available for this mood")).toBeInTheDocument();
  });
});
