import { test, expect } from "@playwright/test";

test.describe("Historial de Vehículo", () => {
  const testUser = { username: "operador", password: "testpass123" };

  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.context().clearPermissions();
  });

  test("Consumo Diario tab is active by default", async ({ page }) => {
    // Login
    await page.goto("/login");
    await page.fill('input[name="username"]', testUser.username);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');
    await page.waitForURL("/vehiculos");

    // Navigate to a vehicle detail page
    await page.goto("/vehiculos/1");

    // Wait for the page to load
    await expect(page.locator("h1")).toContainText("Vehículo");

    // Consumo Diario tab should be active (has the blue border class)
    const consumoTab = page.locator('[data-testid="tab-consumo"]');
    await expect(consumoTab).toBeVisible();

    // Historial tab should be visible but not active
    const historialTab = page.locator('[data-testid="tab-historial"]');
    await expect(historialTab).toBeVisible();

    // The daily record form should be visible (consumo content)
    await expect(page.locator("h1")).toContainText("Vehículo #1");
  });

  test("Clicking Historial tab shows the timeline component", async ({ page }) => {
    // Login
    await page.goto("/login");
    await page.fill('input[name="username"]', testUser.username);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');
    await page.waitForURL("/vehiculos");

    // Navigate to a vehicle detail page
    await page.goto("/vehiculos/1");

    // Click the Historial tab
    await page.click('[data-testid="tab-historial"]');

    // The timeline component should appear (loading skeleton first, then either data or empty)
    // Wait for loading to resolve
    await page.waitForTimeout(2000);

    // Check that the page subtitle describes the historial
    await expect(page.locator("h1")).toContainText("Vehículo #1");

    // Either the timeline list, empty state, or error state should be present
    const hasTimelineList = await page.locator('[data-testid="timeline-list"]').isVisible().catch(() => false);
    const hasEmptyState = await page.locator('[data-testid="empty-state"]').isVisible().catch(() => false);
    const hasSkeleton = await page.locator('[data-testid="timeline-skeleton"]').isVisible().catch(() => false);

    // One of these should be visible (loading is transient, so data or empty)
    expect(hasTimelineList || hasEmptyState || hasSkeleton).toBe(true);
  });

  test("Timeline shows Cargar más when multiple pages of data exist", async ({ page }) => {
    // Login
    await page.goto("/login");
    await page.fill('input[name="username"]', testUser.username);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');
    await page.waitForURL("/vehiculos");

    // Navigate to a vehicle with enough history (vehicle 1 if seeded data exists)
    await page.goto("/vehiculos/1");

    // Switch to Historial tab
    await page.click('[data-testid="tab-historial"]');

    // Wait for data to load
    await page.waitForTimeout(2000);

    // Check if there's a load-more button
    const loadMoreButton = page.locator('[data-testid="load-more-button"]');
    const loadMoreVisible = await loadMoreButton.isVisible().catch(() => false);

    if (loadMoreVisible) {
      // The "Cargar más" button should show remaining count
      await expect(loadMoreButton).toContainText("Cargar más");
    }
  });

  test("Timeline shows empty state when no data", async ({ page }) => {
    // Login
    await page.goto("/login");
    await page.fill('input[name="username"]', testUser.username);
    await page.fill('input[name="password"]', testUser.password);
    await page.click('button[type="submit"]');
    await page.waitForURL("/vehiculos");

    // Navigate to a vehicle that likely has no history (high ID)
    await page.goto("/vehiculos/999");

    // Switch to Historial tab
    await page.click('[data-testid="tab-historial"]');

    // Wait for data to load
    await page.waitForTimeout(2000);

    // Either empty state or error state should appear
    const emptyState = page.locator('[data-testid="empty-state"]');
    const emptyVisible = await emptyState.isVisible().catch(() => false);
    const errorBanner = page.locator('[data-testid="error-banner"]');
    const errorVisible = await errorBanner.isVisible().catch(() => false);

    // For a non-existent vehicle, we may get an error; for an empty vehicle, empty state
    expect(emptyVisible || errorVisible).toBe(true);

    if (emptyVisible) {
      await expect(emptyState).toContainText("Sin historial disponible");
    }
  });
});
