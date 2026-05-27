import { describe, it, expect, beforeEach } from "vitest";
import { useSidebarStore } from "../sidebar";

describe("useSidebarStore", () => {
  beforeEach(() => {
    // Reset store state before each test
    useSidebarStore.setState({ isOpen: false });
  });

  it("initializes with isOpen set to false", () => {
    const { isOpen } = useSidebarStore.getState();
    expect(isOpen).toBe(false);
  });

  it("toggles isOpen from false to true", () => {
    useSidebarStore.getState().toggle();
    expect(useSidebarStore.getState().isOpen).toBe(true);
  });

  it("toggles isOpen from true back to false", () => {
    useSidebarStore.setState({ isOpen: true });
    useSidebarStore.getState().toggle();
    expect(useSidebarStore.getState().isOpen).toBe(false);
  });

  it("close() sets isOpen to false when it was true", () => {
    useSidebarStore.setState({ isOpen: true });
    useSidebarStore.getState().close();
    expect(useSidebarStore.getState().isOpen).toBe(false);
  });

  it("close() keeps isOpen false when it was already false", () => {
    useSidebarStore.getState().close();
    expect(useSidebarStore.getState().isOpen).toBe(false);
  });
});
