
import { createClient } from '@supabase/supabase-js';

// ------------------------------------------------------------------
// 🟢 การตั้งค่า Supabase (ใส่ Key ของคุณตรงนี้)
// ------------------------------------------------------------------

// 1. ใส่ URL ของ Supabase
const MANUAL_SUPABASE_URL = "https://ajofwwqvmfwzbfeejrbn.supabase.co"; 

// 2. ใส่ Anon Key
const MANUAL_SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFqb2Z3d3F2bWZ3emJmZWVqcmJuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkxMjg1NDEsImV4cCI6MjA3NDcwNDU0MX0.7hfjEizubv4PGnQ7TvqIXAvixcqaqGdx0T2Jo76evdk"; 

// ------------------------------------------------------------------

// ฟังก์ชันตรวจสอบ Environment Variable แบบปลอดภัย
const getEnvSafe = (key: string) => {
  try {
    // @ts-ignore
    return typeof process !== 'undefined' && process.env ? process.env[key] : undefined;
  } catch (e) {
    return undefined;
  }
};

// ลำดับการเลือก Key: 
// 1. ใช้ค่าจาก Manual Key ที่ใส่ไว้ในไฟล์นี้เป็นหลัก (เพื่อให้ทำงานได้ทันที)
// 2. ถ้าไม่มี ให้ลองหาจาก Environment Variable
const supabaseUrl = MANUAL_SUPABASE_URL || getEnvSafe('SUPABASE_URL');
const supabaseKey = MANUAL_SUPABASE_KEY || getEnvSafe('SUPABASE_KEY');

console.log("Initializing Supabase Client...", { 
  url: supabaseUrl ? "Set" : "Not Set", 
  keyLength: supabaseKey ? supabaseKey.length : 0 
});

// สร้าง Client
export const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      db: {
        schema: 'public',
      },
    }) 
  : null;

// ฟังก์ชันเช็คสถานะการเชื่อมต่อ
export const isSupabaseConnected = () => !!supabase;
