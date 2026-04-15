import { supabase } from './src/lib/supabase';

async function seedTestData() {
    const tenantId = '5f46e68a-9a13-42e8-b229-b80ee530b84d';

    console.log('1. Patching staff_profiles with role and max_stops...');
    const { error: staffError } = await supabase
        .from('staff_profiles')
        .update({ role: 'delivery_staff', max_stops: 20 })
        .eq('tenant_id', tenantId);
    
    if (staffError) console.error('Staff patch error:', staffError.message);
    else console.log('   ✓ Staff patched');

    console.log('2. Patching shop with real Chennai coordinates...');
    const { error: shopError } = await supabase
        .from('shops')
        .update({ geo_lat: 12.9141, geo_lng: 80.2267 })
        .eq('id', '85c7b3f3-88a8-4c00-b9a7-ae0fe7f6a015');
    
    if (shopError) console.error('Shop patch error:', shopError.message);
    else console.log('   ✓ Shop coordinates updated');

    console.log('\nFinal state:');

    const { data: staff } = await supabase
        .from('staff_profiles')
        .select('id, full_name, role, max_stops, status')
        .eq('tenant_id', tenantId);
    console.log('Staff:', JSON.stringify(staff, null, 2));

    const { data: shops } = await supabase
        .from('shops')
        .select('id, name, geo_lat, geo_lng')
        .eq('tenant_id', tenantId);
    console.log('Shops:', JSON.stringify(shops, null, 2));
}

seedTestData().catch(console.error);
