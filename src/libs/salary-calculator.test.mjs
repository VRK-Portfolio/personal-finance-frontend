import assert from "node:assert/strict";
import test from "node:test";
import { salaryDefaults, salaryEstimateSchema, salaryPreferencesSchema, salarySchema, salaryTaxSlabSchema, salaryValuesToForm } from "./salary-calculator.ts";

test("server slab rows accept the open-ended band and reject invalid monetary values", () => {
    const slab = { lowerBound: 2400000, upperBound: null, rate: 30, amount: 10000, tax: 3000, afterTax: 7000 };
    assert.deepEqual(salaryTaxSlabSchema.parse(slab), slab);
    for (const overrides of [{ amount: -1 }, { tax: Infinity }, { afterTax: -1 }, { rate: 101 }, { upperBound: Infinity }]) {
        assert.equal(salaryTaxSlabSchema.safeParse({ ...slab, ...overrides }).success, false);
    }
});

test("saved numeric API settings restore editable string inputs without changing their values", () => {
    const form = { ...salaryDefaults, gross: "1200000", bonus: "25", bonusMode: "percentage", pfMode: "actual", pfMonthly: "1800", esppPercent: "0", monthlyTaxMode: "actual", monthlyTds: "25000" };
    const inputs = salarySchema.parse(form);
    const preferences = salaryPreferencesSchema.parse({ financialYear: "2026-27", inputs, updatedAt: "2026-12-01T00:00:00.000Z" });
    assert.deepEqual(salaryValuesToForm(preferences.inputs), form);
    assert.deepEqual(salaryPreferencesSchema.nullable().parse(null), null);
});

test("legacy saved settings retain estimated monthly tax and invalid TDS is rejected", () => {
    const inputs = Object.fromEntries(Object.entries({ ...salaryDefaults, gross: "1200000" })
        .filter(([key]) => !["monthlyTaxMode", "monthlyTds"].includes(key)));
    const preferences = salaryPreferencesSchema.parse({ financialYear: "2026-27", inputs, updatedAt: "2026-12-01T00:00:00.000Z" });
    assert.equal(preferences.inputs.monthlyTaxMode, "estimated");
    assert.equal(preferences.inputs.monthlyTds, 0);
    for (const overrides of [{ monthlyTaxMode: "invalid" }, { monthlyTds: "-1" }, { monthlyTds: "0.001" }]) {
        assert.equal(salarySchema.safeParse({ ...salaryDefaults, gross: "1200000", ...overrides }).success, false);
    }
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
