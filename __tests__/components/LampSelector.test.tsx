import { render, screen, fireEvent } from "@testing-library/react";
import { LampSelector } from "@/components/LampSelector";
import type { LampId, LampState } from "@/types/lamp";

const mockLamps: Record<LampId, LampState> = {
  ion: {
    id: "ion",
    name: "ion",
    status: "disconnected",
    currentMood: "off",
  },
  ion2: {
    id: "ion2",
    name: "ion2",
    status: "connected",
    currentMood: "light",
  },
};

const defaultProps = {
  lamps: mockLamps,
  enabledLamps: { ion: true, ion2: true },
  onToggleLamp: jest.fn(),
};

describe("LampSelector", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders lamp toggles for each lamp", () => {
    render(<LampSelector {...defaultProps} />);

    expect(screen.getByText("ion")).toBeInTheDocument();
    expect(screen.getByText("ion2")).toBeInTheDocument();
  });

  it("calls onToggleLamp when a lamp toggle is clicked", () => {
    render(<LampSelector {...defaultProps} />);

    const ionToggle = screen.getByRole("button", { name: "Disable ion" });
    fireEvent.click(ionToggle);

    expect(defaultProps.onToggleLamp).toHaveBeenCalledWith("ion", false);
  });

  it("shows correct status for connected lamp", () => {
    render(<LampSelector {...defaultProps} />);

    expect(screen.getByText("Connected")).toBeInTheDocument();
  });

  it("shows synced indicator when both lamps are enabled", () => {
    render(<LampSelector {...defaultProps} />);

    expect(screen.getByText("Synced")).toBeInTheDocument();
  });

  it("hides synced indicator when only one lamp is enabled", () => {
    render(
      <LampSelector
        {...defaultProps}
        enabledLamps={{ ion: true, ion2: false }}
      />
    );

    expect(screen.queryByText("Synced")).not.toBeInTheDocument();
  });

  it("shows waiting to connect for enabled but disconnected lamp", () => {
    render(<LampSelector {...defaultProps} />);

    expect(screen.getByText("Waiting to connect...")).toBeInTheDocument();
  });

  it("shows Off for disabled lamp", () => {
    render(
      <LampSelector
        {...defaultProps}
        enabledLamps={{ ion: false, ion2: true }}
      />
    );

    expect(screen.getByText("Off")).toBeInTheDocument();
  });
});
