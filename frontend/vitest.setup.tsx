import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Global mock for window.matchMedia
// Required because useIsMobile() reads matchMedia during render in Shell and Sidebar.
// Tests that need specific values can override this in their own beforeEach/afterEach.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Test setup for Vitest
// jest-dom matchers are automatically available via import above

/**
 * Mock recharts ResponsiveContainer to render children in JSDOM.
 * JSDOM has no layout engine, so ResponsiveContainer returns width=0
 * and never renders SVG children. This mock provides a fixed width.
 */
vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts')
  const MockResponsiveContainer = ({ children }: { children: React.ReactNode }) => (
    <div style={{ width: 600, height: 240 }}>
      {children}
    </div>
  )
  return {
    ...(actual as Record<string, unknown>),
    ResponsiveContainer: MockResponsiveContainer,
    // Recharts' default export includes ResponsiveContainer
    default: { ...(actual as Record<string, unknown>), ResponsiveContainer: MockResponsiveContainer },
  }
})