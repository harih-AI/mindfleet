import { supabase } from './src/lib/supabase';

async function checkData() {
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';
    
    console.log('--- Checking Staff ---');
    const { data: staff, error: staffError } = await supabase
        .from('staff_profiles')
        .select('*')
        .eq('tenant_id', tenantId);
    
    if (staffError) console.error(staffError);
    else console.log(JSON.stringify(staff, null, 2));

    console.log('\n--- Checking Shop Coordinates ---');
    const { data: shops, error: shopError } = await supabase
        .from('shops')
        .select('id, name, geo_lat, geo_lng')
        .eq('tenant_id', tenantId);
        
    if (shopError) console.error(shopError);
    else console.log(JSON.stringify(shops, null, 2));
}

checkData().catch(console.error);
