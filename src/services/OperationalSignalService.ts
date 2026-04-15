import { EventJournalRepository } from '../repositories/EventJournalRepository.js';
import { OperationalSignalItem, SignalSeverity, SignalStatus, EventJournal } from '../types/index.js';

export class OperationalSignalService {
    constructor(private eventJournalRepo: EventJournalRepository) {}

    /**
     * Fetches operational signals for a given tenant.
     * Combines system events and potentially AI-detected anomalies.
     */
    async listSignals(tenantId: string, search?: string, severity?: string): Promise<OperationalSignalItem[]> {
        // 1. Fetch relevant events from Journal
        // In a more mature implementation, we would have a 'signals' table.
        // For now, we filter EventJournal for relevant categories.
        const events = await this.eventJournalRepo.findWithFilters({
            tenant_id: tenantId,
            event_category: 'SYSTEM'
        });

        // 2. Map Journal events to Signal Items
        let signals: OperationalSignalItem[] = events.map((event: EventJournal) => ({
            id: event.id,
            signal_id: `SIG-${event.id.slice(0, 4)}`,
            title: event.event_type.replace(/([A-Z])/g, ' $1').trim(),
            severity: (event.metadata?.severity || 'info').toLowerCase() as SignalSeverity,
            message: event.metadata?.message || 'System flagged an operational risk',
            description: event.metadata?.description,
            time: new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
            created_at: event.created_at,
            entityReference: {
                label: event.entity_type || 'System',
                id: event.entity_id
            },
            suggestedAction: event.metadata?.suggested_action || 'Review event journal',
            status: (event.metadata?.status || 'SURFACED') as SignalStatus,
            href: event.metadata?.href || '#'
        }));

        // 3. Add Mock signals for missing data (as per SPEC-UX-SIG-001) to ensure the Command Center is functional
        if (signals.length === 0) {
            signals = [
                {
                    id: 'sig-mock-001',
                    signal_id: 'SIG-MOCK-001',
                    title: 'Inventory Critical: Cola 500ml',
                    severity: 'critical',
                    message: 'Cola 500ml stock below 15% threshold in Warehouse A.',
                    description: 'Autonomous inventory scan detected stock levels for Cola 500ml fell below the safety threshold.',
                    time: '10:15',
                    created_at: new Date().toISOString(),
                    entityReference: { label: 'Inventory', id: 'sku-col-500' },
                    suggestedAction: 'Create Restock Batch',
                    href: '/coo/inventory',
                    status: 'SURFACED'
                },
                {
                    id: 'sig-mock-002',
                    signal_id: 'SIG-MOCK-002',
                    title: 'Dispatch Delay: Route B',
                    severity: 'warning',
                    message: 'Route B running 20 min behind schedule.',
                    description: 'Real-time vehicle telemetry indicates vehicle MH-12-AS-9878 is delayed due to unexpected traffic on Highway 4.',
                    time: '11:20',
                    created_at: new Date().toISOString(),
                    entityReference: { label: 'Dispatch', id: 'run-b' },
                    suggestedAction: 'Notify Customer',
                    href: '/coo/dispatch-monitor',
                    status: 'SURFACED'
                }
            ];
        }

        // 4. Apply filters
        if (severity && severity !== 'all') {
            const filterSeverity = severity.toLowerCase();
            signals = signals.filter(s => {
                const sSeverity = (typeof s.severity === 'string' ? s.severity : 'info').toLowerCase();
                return sSeverity === filterSeverity;
            });
        }

        if (search) {
            const q = search.toLowerCase();
            signals = signals.filter(s => 
                s.title.toLowerCase().includes(q) || 
                s.message.toLowerCase().includes(q)
            );
        }

        return signals;
    }

    /**
     * Acknowledges a signal.
     * Records the acknowledgement event in the journal.
     */
    async acknowledgeSignal(tenantId: string, userId: string, signalId: string): Promise<boolean> {
        // Log acknowledgement to the journal for traceability
        await this.eventJournalRepo.create({
            tenant_id: tenantId,
            user_id: userId,
            event_type: 'SignalAcknowledged',
            event_category: 'SYSTEM',
            entity_type: 'SIGNAL',
            entity_id: signalId,
            metadata: {
                acknowledged_at: new Date().toISOString(),
                acknowledged_by: userId
            }
        });

        return true;
    }
}
