import { AssignmentResult } from './staff_assignment_service';

export interface RouteStop {
    shop_id: string;
    stop_order: number;
}

export interface AssignmentWithRoutes extends AssignmentResult {
    stops: RouteStop[];
    distance_est_km: number;
}

export class RouteGenerationService {
    /**
     * Generates ordered stops for each assignment.
     * In a real system, this would call an external routing engine (like OSRM, Google Maps, or a TSP solver).
     * For this implementation, we'll provide a deterministic ordering (e.g., by ID) and 
     * a mock distance calculation.
     */
    async generateRoutes(assignments: AssignmentResult[]): Promise<AssignmentWithRoutes[]> {
        return assignments.map(assignment => {
            // Sort shops alphabetically by ID to ensure deterministic "optimized" sequence for tests
            const orderedShops = [...assignment.shops].sort();

            const stops: RouteStop[] = orderedShops.map((shopId, index) => ({
                shop_id: shopId,
                stop_order: index + 1
            }));

            // Mock distance optimization: 2km per stop as a base estimate
            const distance_est_km = stops.length * 2.5;

            return {
                ...assignment,
                stops,
                distance_est_km
            };
        });
    }
}
