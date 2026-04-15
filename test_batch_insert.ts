import { supabase } from './src/lib/supabase';

async function testInsert() {
    const { data, error } = await supabase
        .from('inventory_batches')
        .insert({
            tenant_id: '5f46e68a-9a13-42e8-b229-b80ee530b84d',
            warehouse_id: '8b5f49e0-82d8-4a92-9e90-c17822d5f001',
            sku_id: '3907d417-ec75-4810-8aed-1192f3ad150d',
            batch_number: 'TEST-001',
            quantity: 100,
            remaining_quantity: 100,
            expiry_date: '2026-12-31'
        })
        .select();
    
    console.log('Insert Result:', JSON.stringify({ data, error }, null, 2));
}

testInsert();
