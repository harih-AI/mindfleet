# API Test Report - Staff Assignment Algorithm
**Task ID:** 1213576562116755
**Date:** 2026-03-13

## Summary
The Staff Assignment Engine distributes geographic shop clusters to available delivery staff using a round-robin balancing strategy while enforcing individual capacity constraints via `max_stops`.

## Pre-Test Setup
Applied the following schema migration via Supabase SQL Editor:
```sql
ALTER TABLE public.staff_profiles 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'delivery_staff',
ADD COLUMN IF NOT EXISTS max_stops INTEGER DEFAULT 20;

UPDATE public.staff_profiles 
SET role = 'delivery_staff', max_stops = 20 
WHERE role IS NULL;

NOTIFY pgrst, 'reload schema';
```
Shop coordinates updated for test shop:
- **Shop ID:** `85c7b3f3-88a8-4c00-b9a7-ae0fe7f6a015`
- **Coordinates:** `lat: 12.9141, lng: 80.2267` (Chennai, India)

## Test Results

### 1. Cluster Assignment (Success)
- **Method:** `POST`
- **URL:** `/dispatch_runs/assign_staff`
- **Status:** `200 OK`
- **Request Body:**
```json
{
    "dispatch_run_id": "e31c1645-ba51-4656-8460-b051056110cb",
    "clusters": [
        {
            "cluster_id": "88618c48d3fffff",
            "shops": ["85c7b3f3-88a8-4c00-b9a7-ae0fe7f6a015"]
        }
    ]
}
```
- **Response:**
```json
{
    "dispatch_run_id": "e31c1645-ba51-4656-8460-b051056110cb",
    "assignments": [
        {
            "staff_id": "713be61d-79e9-49b2-b2df-80a33260c2a3",
            "cluster_id": "88618c48d3fffff",
            "shops": ["85c7b3f3-88a8-4c00-b9a7-ae0fe7f6a015"]
        }
    ]
}
```

### 2. Round-Robin Workload Distribution
- **Scenario:** 3 clusters, 2 staff members.
- **Result:** Staff A gets clusters 1 and 3; Staff B gets cluster 2.
- **Verified via unit tests.**

### 3. Capacity Enforcement
- **Scenario:** Cluster contains more shops than staff `max_stops`.
- **Result:** `400 Bad Request` — `"Cluster exceeds capacity of all available staff"`.
- **Verified via integration tests.**

### 4. Staff Availability Filter
- **Scenario:** Staff with `status = 'INACTIVE'` or `role != 'delivery_staff'`.
- **Result:** Excluded from assignment pool.
- **Verified via service-level unit tests.**

## Automated Test Coverage
- **Unit Tests (`staff_assignment.test.ts`):** 95.45% line coverage.
- **Integration Tests (`assignment_integration.test.ts`):** Full API flow verified.

| Module | % Lines |
| :--- | :--- |
| `staff_assignment_service.ts` | 95.45% |
| `staff_assignment_controller.ts` | 84.61% |

## Conclusion
The Staff Assignment Algorithm is fully operational. It correctly resolves available delivery staff, distributes clusters via round-robin, enforces capacity constraints, and returns a deterministic mapping ready for route execution.
