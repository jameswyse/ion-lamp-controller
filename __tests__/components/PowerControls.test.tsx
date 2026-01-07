import { render, screen, fireEvent } from "@testing-library/react";
import { PowerControls } from "@/components/PowerControls";

const defaultProps = {
  isOn: false,
  isConnected: true,
  activeLampCount: 1,
  onTurnOn: jest.fn(),
  onTurnOff: jest.fn(),
};

describe("PowerControls", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders power toggle with On and Off labels", () => {
    render(<PowerControls {...defaultProps} />);

    expect(screen.getByText("On")).toBeInTheDocument();
    expect(screen.getByText("Off")).toBeInTheDocument();
    expect(screen.getByText("Power")).toBeInTheDocument();
  });

  it("calls onTurnOn when toggle is clicked while off", () => {
    render(<PowerControls {...defaultProps} isOn={false} />);

    const toggle = screen.getByRole("button", { name: /turn on/i });
    fireEvent.click(toggle);
    expect(defaultProps.onTurnOn).toHaveBeenCalled();
  });

  it("calls onTurnOff when toggle is clicked while on", () => {
    render(<PowerControls {...defaultProps} isOn={true} />);

    const toggle = screen.getByRole("button", { name: /turn off/i });
    fireEvent.click(toggle);
    expect(defaultProps.onTurnOff).toHaveBeenCalled();
  });

  it("disables toggle when not connected", () => {
    render(<PowerControls {...defaultProps} isConnected={false} />);

    const toggle = screen.getByRole("button");
    expect(toggle).toBeDisabled();
  });

  it("shows singular 'Lamp on' when one lamp is active", () => {
    render(<PowerControls {...defaultProps} isOn={true} activeLampCount={1} />);
    expect(screen.getByText("Lamp on")).toBeInTheDocument();
  });

  it("shows plural 'Lamps on' when multiple lamps are active", () => {
    render(<PowerControls {...defaultProps} isOn={true} activeLampCount={2} />);
    expect(screen.getByText("Lamps on")).toBeInTheDocument();
  });

  it("shows singular 'Lamp off' when one lamp is active", () => {
    render(
      <PowerControls {...defaultProps} isOn={false} activeLampCount={1} />
    );
    expect(screen.getByText("Lamp off")).toBeInTheDocument();
  });

  it("shows plural 'Lamps off' when multiple lamps are active", () => {
    render(
      <PowerControls {...defaultProps} isOn={false} activeLampCount={2} />
    );
    expect(screen.getByText("Lamps off")).toBeInTheDocument();
  });

  it("shows 'Not connected' when not connected", () => {
    render(<PowerControls {...defaultProps} isConnected={false} />);
    expect(screen.getByText("Not connected")).toBeInTheDocument();
  });
});
