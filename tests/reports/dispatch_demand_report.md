# API Test Report - Demand Calculation Logic
**Task ID:** 1213576562116745
**Date:** 2026-03-13

## Summary
The Demand Calculation Logic service was implemented to compute SKU requirements for each shop in a dispatch run. It integrates baseline SKU rules with shop-specific cadence multipliers.

## Test Results

### 1. Calculate and Persist Demand (Success)
- **Method:** `POST`
- **URL:** `/dispatch_runs/calculate_demand`
- **Status:** `200 OK`
- **Logic:** 
  - Fetches active SKUs for the tenant.
  - Applies multipliers from `shop_cadence` (default: 1).
  - Persists results in `dispatch_line_items`.
- **Key Validation (Verified via Postman):**
```json
{
    "dispatch_run_id": "e31c1645-ba51-4656-8460-b051056110cb",
    "message": "Demand calculation completed and persisted successfully"
}
```

### 2. Hybrid Logic Verification
- **Scenario:** SKU has baseline 10, shop has cadence multiplier 2.
- **Result:** persisted quantity is 20.

### 3. Zero-Demand Filter
- **Scenario:** Calculation results in 0 (due to baseline 0 or multiplier 0).
- **Result:** No record is created in `dispatch_line_items`.

### 4. SKU Availability
- **Scenario:** SKU status is `inactive` or `discontinued`.
- **Result:** Excluded from the calculation.

## Automated Test Coverage
- **Unit Tests (`demand_calculation.test.ts`):** 100% logic coverage for calculation and filtering.
- **Integration Tests (`demand_integration.test.ts`):** Verified API endpoint and middleware integration.

| Module | % Lines |
| :--- | :--- |
| `demand_calculation_service.ts` | 100% |
| `dispatch_demand_controller.ts` | 83.33% |

## Conclusion
The Demand Calculation service is fully functional and ready to feed the final dispatch plans with accurate SKU quantities.
