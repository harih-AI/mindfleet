import { supabase } from './src/lib/supabase';
import fs from 'fs';
import path from 'path';

async function applyInventoryMigration() {
    const migrationPath = path.join(__dirname, 'supabase', 'migrations', '20260313_inventory_ledger_schema.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    console.log('Applying inventory ledger migration...');
    const { error } = await supabase.rpc('exec_sql', {
        query: `
            ${sql}
            NOTIFY pgrst, 'reload schema';
        `
    });

    if (error) {
        console.error('Failed to apply migration:', error.message);
    } else {
        console.log('✓ Migration applied successfully. Schema cache refreshed.');
    }
}

applyInventoryMigration();
