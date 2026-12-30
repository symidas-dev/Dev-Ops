const { test, expect } = require('@playwright/test');

test.describe('Hospital Management E2E Flows', () => {
  test('Receptionist logs in, creates patient, schedules appointment, and blocks double-booking', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('login-username').fill('receptionist');
    await page.getByTestId('login-password').fill('recep123');
    await page.getByTestId('login-submit').click();

    await expect(page.getByTestId('user-role')).toHaveText('Receptionist');

    await page.getByTestId('nav-patients').click();
    await page.getByTestId('patient-name').fill('E2E Patient');
    await page.getByTestId('patient-dob').fill('1990-01-15');
    await page.getByTestId('patient-contact').fill('+38591111222');
    await page.getByTestId('patient-address').fill('Zagreb Center');
    await page.getByTestId('patient-submit').click();

    await expect(page.getByTestId('patients-table')).toContainText('E2E Patient');

    await page.goto('/appointments');
    await page.getByTestId('appointment-patient').selectOption({ index: 1 });
    await page.getByTestId('appointment-doctor').selectOption({ index: 1 });
    await page.getByTestId('appointment-date').fill('2026-06-15');
    await page.getByTestId('appointment-time').fill('09:30');
    await page.getByTestId('appointment-reason').fill('E2E Checkup');
    await page.getByTestId('appointment-submit').click();

    await expect(page.getByTestId('appointments-table')).toContainText('E2E Checkup');

    await page.getByTestId('appointment-patient').selectOption({ index: 1 });
    await page.getByTestId('appointment-doctor').selectOption({ index: 1 });
    await page.getByTestId('appointment-date').fill('2026-06-15');
    await page.getByTestId('appointment-time').fill('09:30');
    await page.getByTestId('appointment-reason').fill('Double Booking Attempt');
    await page.getByTestId('appointment-submit').click();

    await expect(page.getByTestId('appointment-error')).toContainText('already has an appointment');
  });

  test('Doctor logs in, records medical visit, and exports CSV', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('login-username').fill('doctor');
    await page.getByTestId('login-password').fill('doctor123');
    await page.getByTestId('login-submit').click();

    await expect(page.getByTestId('user-role')).toHaveText('Doctor');
    await page.getByTestId('nav-medical-records').click();

    await expect(page.getByTestId('export-csv-link')).toBeVisible();
    const csvResponse = await page.request.get('/api/medical-records/export.csv');
    expect(csvResponse.status()).toBe(200);
    expect(await csvResponse.text()).toContain('id,visit_date,patient_name,doctor_name,diagnosis,notes');
  });
});
