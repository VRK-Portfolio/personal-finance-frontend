import assert from "node:assert/strict";
import test from "node:test";
import { salaryDefaults, salaryEstimateSchema, salaryPreferencesSchema, salarySchema, salaryValuesToForm } from "./salary-calculator.ts";

test("saved numeric API settings restore editable string inputs without changing their values", () => {
    const form = { ...salaryDefaults, gross: "1200000", bonus: "25", bonusMode: "percentage", pfMode: "actual", pfMonthly: "1800", esppPercent: "0" };
    const inputs = salarySchema.parse(form);
    const preferences = salaryPreferencesSchema.parse({ financialYear: "2026-27", inputs, updatedAt: "2026-12-01T00:00:00.000Z" });
    assert.deepEqual(salaryValuesToForm(preferences.inputs), form);
    assert.deepEqual(salaryPreferencesSchema.nullable().parse(null), null);
});

test("invalid inputs and malformed server responses fail instead of displaying a local fallback", () => {
    for (const overrides of [{ gross: "0" }, { gross: "NaN" }, { bonusMode: "percentage", bonus: "100.01" }, { pfMode: "basic", basicMonthly: "100001" }, { professionalTax: "2501" }]) {
        assert.equal(salarySchema.safeParse({ ...salaryDefaults, gross: "1200000", ...overrides }).success, false);
    }
    assert.equal(salaryEstimateSchema.safeParse({ financialYear: "2026-27", currency: "INR", result: {}, comparison: {} }).success, false);
    const inputs = salarySchema.parse({ ...salaryDefaults, gross: "1200000" });
    for (const invalid of [{ financialYear: "2025-26", inputs }, { financialYear: "2026-27", inputs: { ...inputs, gross: -1 } }]) {
        assert.equal(salaryPreferencesSchema.safeParse({ ...invalid, updatedAt: "2026-12-01T00:00:00.000Z" }).success, false);
    }
});
