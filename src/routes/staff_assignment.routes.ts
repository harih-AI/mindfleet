import { FastifyInstance } from 'fastify';
import { StaffAssignmentController } from '../controllers/staff_assignment_controller.js';
import { StaffAssignmentService } from '../services/staff_assignment_service.js';
import { StaffRepository } from '../repositories/StaffRepository.js';

export async function staffAssignmentRoutes(fastify: FastifyInstance) {
    const staffRepo = new StaffRepository();
    const assignmentService = new StaffAssignmentService(staffRepo);
    const assignmentController = new StaffAssignmentController(assignmentService);

    fastify.post('/dispatch_runs/assign_staff', assignmentController.assignStaff.bind(assignmentController));
    fastify.post('/dispatch-runs/assign-staff', assignmentController.assignStaff.bind(assignmentController));
}
