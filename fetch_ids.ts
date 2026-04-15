import * as dotenv from 'dotenv';
dotenv.config();

import { supabase } from './src/lib/supabase';

async function fetchIds() {
    const tenantId = '285d3e2d-7e33-4176-a764-f8026cd50f62'; // From your previous payload
    
    console.log("Fetching real database UUIDs for your Onboarding...");
    
    const { data: skus, error: skuErr } = await supabase
        .from('skus')
        .select('id, name, sku_code')
        .eq('tenant_id', tenantId);
        
    if (skuErr) console.error("SKU Fetch Error:", skuErr);
    
    const { data: shops, error: shopErr } = await supabase
        .from('shops')
        .select('id, name')
        .eq('tenant_id', tenantId);
        
    if (shopErr) console.error("Shop Fetch Error:", shopErr);

    console.log("\n=============================");
    console.log(" SKUs (For /inventory/batches)");
    console.log("=============================");
    console.table(skus);

    console.log("\n=============================");
    console.log(" Shops (For /calculate_demand and /cluster_shops)");
    console.log("=============================");
    console.table(shops);
}

fetchIds().catch(console.error);
