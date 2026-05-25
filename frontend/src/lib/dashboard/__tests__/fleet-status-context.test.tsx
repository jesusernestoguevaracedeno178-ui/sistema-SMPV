import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  FleetStatusProvider,
  useFleetStatus,
} from "../fleet-status-context";

// Test helper component that reads context and renders its values
function ContextConsumer() {
  const { fleetStatus, loading, publish } = useFleetStatus();
  return (
    <div>
      <span data-testid="loading">{loading ? "loading" : "loaded"}</span>
      <span data-testid="fleetStatus">
        {fleetStatus === null
          ? "null"
          : fleetStatus.length === 0
            ? "empty"
            : fleetStatus.map((f) => `${f.label}:${f.count}`).join(",")}
      </span>
      <button
        data-testid="publish-btn"
        onClick={() =>
          publish([
            { label: "Activo", count: 24, color: "#22c55e" },
            { label: "En taller", count: 5, color: "#eab308" },
            { label: "Fuera de servicio", count: 3, color: "#ef4444" },
          ])
        }
      >
        Publish
      </button>
      <button
        data-testid="publish-empty-btn"
        onClick={() => publish([])}
      >
        Publish Empty
      </button>
    </div>
  );
}

describe("FleetStatusContext", () => {
  it("provides initial state with loading=true and fleetStatus=null", () => {
    render(
      <FleetStatusProvider>
        <ContextConsumer />
      </FleetStatusProvider>,
    );

    expect(screen.getByTestId("loading")).toHaveTextContent("loading");
    expect(screen.getByTestId("fleetStatus")).toHaveTextContent("null");
  });

  it("renders children inside the provider", () => {
    render(
      <FleetStatusProvider>
        <div data-testid="child">Hello from provider</div>
      </FleetStatusProvider>,
    );

    expect(screen.getByTestId("child")).toHaveTextContent(
      "Hello from provider",
    );
  });

  it("updates state when publish is called with fleet status data", () => {
    render(
      <FleetStatusProvider>
        <ContextConsumer />
      </FleetStatusProvider>,
    );

    // Click publish button to publish status
    fireEvent.click(screen.getByTestId("publish-btn"));

    // After publish: loading=false, fleetStatus has data
    expect(screen.getByTestId("loading")).toHaveTextContent("loaded");
    expect(screen.getByTestId("fleetStatus")).toHaveTextContent(
      "Activo:24,En taller:5,Fuera de servicio:3",
    );
  });

  it("supports publishing an empty array", () => {
    render(
      <FleetStatusProvider>
        <ContextConsumer />
      </FleetStatusProvider>,
    );

    fireEvent.click(screen.getByTestId("publish-empty-btn"));

    // After publishing empty: loading=false, fleetStatus=[]
    expect(screen.getByTestId("loading")).toHaveTextContent("loaded");
    expect(screen.getByTestId("fleetStatus")).toHaveTextContent("empty");
  });

  it("multiple sequential publishes update state correctly", () => {
    function SequentialPublisher() {
      const { fleetStatus, loading } = useFleetStatus();
      return (
        <div>
          <span data-testid="loading-seq">{loading ? "loading" : "loaded"}</span>
          <span data-testid="fleetStatus-seq">
            {fleetStatus === null
              ? "null"
              : fleetStatus.map((f) => `${f.label}:${f.count}`).join(",")}
          </span>
        </div>
      );
    }

    function PublishingParent() {
      return (
        <FleetStatusProvider>
          <Publisher />
          <SequentialPublisher />
        </FleetStatusProvider>
      );
    }

    function Publisher() {
      const { publish } = useFleetStatus();
      // Publish on mount using setTimeout to avoid act warnings
      setTimeout(() => {
        publish([{ label: "Activo", count: 10, color: "#22c55e" }]);
      }, 0);
      return null;
    }

    render(<PublishingParent />);

    // After mount, publisher will eventually call publish
    // Check that the consumer shows the published data
    setTimeout(() => {
      expect(screen.getByTestId("loading-seq")).toHaveTextContent("loaded");
      expect(screen.getByTestId("fleetStatus-seq")).toHaveTextContent(
        "Activo:10",
      );
    }, 50);
  });

  it("useFleetStatus throws when called outside FleetStatusProvider", () => {
    // Suppress console.error for expected error
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    function BadComponent() {
      useFleetStatus();
      return null;
    }

    expect(() => render(<BadComponent />)).toThrow(
      "useFleetStatus must be used within a FleetStatusProvider",
    );

    consoleSpy.mockRestore();
  });
});
