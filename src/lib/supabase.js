import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://slhnorjkfgrglxlsdpgk.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_RPs8ZeJvctRsIzFiDUeqAA_7Qa7qt5_';

export const supabase = createClient(supabaseUrl, supabaseKey);
export default supabase;
