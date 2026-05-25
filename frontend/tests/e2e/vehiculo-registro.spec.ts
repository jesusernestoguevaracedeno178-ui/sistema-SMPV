import { test, expect } from '@playwright/test';

test.describe('Registro de Vehículos', () => {
  // Test user credentials
  const testUsers = [
    { username: 'director', password: 'testpass123', rol: 'DIRECTOR' },
    { username: 'operador', password: 'testpass123', rol: 'OPERADOR' },
    { username: 'tecnico', password: 'testpass123', rol: 'TECNICO' },
    { username: 'economico', password: 'testpass123', rol: 'ECONOMICO' }
  ];

  test.beforeEach(async ({ page }) => {
    // Clear local storage and cookies before each test
    await page.context().clearCookies();
    await page.context().clearPermissions();
  });

  testUsers.forEach(({ username, password, rol }) => {
    test(`${rol} puede acceder al formulario de registro`, async ({ page }) => {
      // Login first
      await page.goto('/login');
      await page.fill('input[name="username"]', username);
      await page.fill('input[name="password"]', password);
      await page.click('button[type="submit"]');
      
      // Wait for login to complete
      await page.waitForURL('/vehiculos');
      
      // Try to navigate to the nuevo page
      await page.goto('/vehiculos/nuevo');
      
      // Check if user can access the form based on role
      if (rol === 'DIRECTOR' || rol === 'OPERADOR') {
        // Should be able to access the form
        await expect(page).toHaveURL('/vehiculos/nuevo');
        await expect(page.locator('h1:has-text("Registrar Nuevo Vehículo")')).toBeVisible();
      } else {
        // Should be redirected to vehiculos list
        await expect(page).toHaveURL('/vehiculos');
        await expect(page.locator('h1:has-text("Gestión de Vehículos")')).toBeVisible();
      }
    });
  });

  test('OPERADOR puede crear un vehículo exitosamente', async ({ page }) => {
    // Login as operador
    await page.goto('/login');
    await page.fill('input[name="username"]', 'operador');
    await page.fill('input[name="password"]', 'testpass123');
    await page.click('button[type="submit"]');
    
    // Wait for login to complete
    await page.waitForURL('/vehiculos');
    
    // Navigate to nuevo page
    await page.goto('/vehiculos/nuevo');
    await expect(page).toHaveURL('/vehiculos/nuevo');
    
    // Fill the form
    await page.fill('input[id="matricula"]', 'E2E123');
    await page.fill('input[id="modelo"]', 'Toyota Hilux');
    await page.fill('input[id="anio"]', '2024');
    await page.selectOption('select[id="estado"]', 'activo');
    await page.fill('input[id="kilometraje_actual"]', '15000');
    
    // Select an operador (should be available from seed data)
    const operadorOption = page.locator('select[id="operador"] option').first();
    await expect(operadorOption).toHaveValue(/^\d+$/); // Should have a numeric value
    await operadorOption.click();
    
    // Submit the form
    await page.click('button[type="submit"]:has-text("Registrar Vehículo")');
    
    // Wait for success message and redirect
    await page.waitForTimeout(2000); // Wait for success message
    await expect(page).toHaveURL('/vehiculos');
    
    // Verify success message appears
    await expect(page.locator('text=Vehículo registrado correctamente')).toBeVisible();
  });

  test('Muestra error de validación al intentar crear vehículo con matrícula duplicada', async ({ page }) => {
    // Login as operador
    await page.goto('/login');
    await page.fill('input[name="username"]', 'operador');
    await page.fill('input[name="password"]', 'testpass123');
    await page.click('button[type="submit"]');
    
    // Wait for login to complete
    await page.waitForURL('/vehiculos');
    
    // Navigate to nuevo page
    await page.goto('/vehiculos/nuevo');
    await expect(page).toHaveURL('/vehiculos/nuevo');
    
    // Fill the form with a duplicate matricula (assuming ABC123 exists from seed data)
    await page.fill('input[id="matricula"]', 'ABC123');
    await page.fill('input[id="modelo"]', 'Ford Ranger');
    await page.fill('input[id="anio"]', '2023');
    await page.selectOption('select[id="estado"]', 'activo');
    await page.fill('input[id="kilometraje_actual"]', '5000');
    
    // Select an operador
    const operadorOption = page.locator('select[id="operador"] option').first();
    await operadorOption.click();
    
    // Submit the form
    await page.click('button[type="submit"]:has-text("Registrar Vehículo")');
    
    // Wait for error message
    await expect(page.locator('text=vehiculo with this matricula already exists')).toBeVisible();
    
    // Should stay on the same page
    await expect(page).toHaveURL('/vehiculos/nuevo');
  });

  test('El botón "Registrar Vehículo" solo es visible para DIRECTOR y OPERADOR', async ({ page }) => {
    testUsers.forEach(async ({ username, password, rol }) => {
      // Login
      await page.goto('/login');
      await page.fill('input[name="username"]', username);
      await page.fill('input[name="password"]', password);
      await page.click('button[type="submit"]');
      
      // Wait for login to complete
      await page.waitForURL('/vehiculos');
      
      // Check if the button is visible
      const button = page.locator('button:has-text("Registrar Vehículo")');
      
      if (rol === 'DIRECTOR' || rol === 'OPERADOR') {
        await expect(button).toBeVisible();
      } else {
        await expect(button).not.toBeVisible();
      }
    });
  });
});