import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/UserRepository';
import { MembershipRepository } from '../repositories/MembershipRepository';
import { StaffRepository } from '../repositories/StaffRepository';
import { EventJournalService } from './EventJournalService';
import { LoginResponse, JwtPayload } from '../types';
import { EventCategory } from '../constants/events';

import { AUTH_CONFIG } from '../constants/auth.constants';

const JWT_SECRET = AUTH_CONFIG.JWT_SECRET;
const JWT_EXPIRES_IN = AUTH_CONFIG.JWT_EXPIRES_IN;

export class AuthService {
    constructor(
        private userRepo: UserRepository,
        private membershipRepo: MembershipRepository,
        private staffRepo: StaffRepository,
        private eventJournal: EventJournalService
    ) { }

    async login(email: string, password: string): Promise<LoginResponse> {
        // 1. Fetch user by email
        const user = await this.userRepo.findByEmail(email);
        if (!user) {
            await this.eventJournal.logEvent({
                tenant_id: '00000000-0000-0000-0000-000000000000', // System tenant
                user_id: null,
                event_type: 'UserLoginFailed',
                event_category: EventCategory.Access,
                entity_type: 'user',
                entity_id: '00000000-0000-0000-0000-000000000000',
                metadata: { email, reason: 'user_not_found' }
            });
            throw new Error('Invalid credentials');
        }

        // 2. Verify password via bcrypt
        const passwordHash = user.password_hash || '';
        let passwordValid = false;
        try {
            passwordValid = await bcrypt.compare(password, passwordHash);
        } catch {
            passwordValid = false;
        }

        if (!passwordValid) {
            await this.eventJournal.logEvent({
                tenant_id: '00000000-0000-0000-0000-000000000000', // System tenant
                user_id: user.id,
                event_type: 'UserLoginFailed',
                event_category: EventCategory.Access,
                entity_type: 'user',
                entity_id: user.id || '00000000-0000-0000-0000-000000000000',
                metadata: { email, reason: 'invalid_password' }
            });
            throw new Error('Invalid credentials');
        }

        // 3. Fetch tenant memberships
        const memberships = await this.membershipRepo.findByUserId(user.id);

        // 4. Generate JWT
        const payload: JwtPayload = { user_id: user.id, email: user.email };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

        // 5. Log success event (per first membership's tenant if exists)
        await this.eventJournal.logEvent({
            tenant_id: memberships[0]?.tenant_id || '00000000-0000-0000-0000-000000000000',
            user_id: user.id,
            event_type: 'UserLoginSuccess',
            event_category: EventCategory.Access,
            entity_type: 'user',
            entity_id: user.id,
            metadata: { email, membership_count: memberships.length }
        });

        // 6. Return (strip password_hash)
        const safeUser = { ...user };
        delete (safeUser as any).password_hash;
        
        return {
            token,
            user: safeUser as any,
            memberships: memberships.map(m => ({ tenant_id: m.tenant_id, role: m.role }))
        } as any;
    }

    verifyToken(token: string): JwtPayload {
        try {
            return jwt.verify(token, JWT_SECRET) as JwtPayload;
        } catch {
            throw new Error('Invalid or expired token');
        }
    }
}
