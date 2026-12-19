// CONFIGURAÇÃO DO SUPABASE

const SUPABASE_URL = 'https://fkjnezcukyisarupcpcb.supabase.co/rest/v1/';

const SUPABASE_KEY = 'sb_publishable_AnjXZXu_yy4YX6RkDrSmcg_o0hRp57I';

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);