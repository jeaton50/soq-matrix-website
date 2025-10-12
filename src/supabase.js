// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js';

// Set to null to disable Supabase and run in local-only mode
const supabaseUrl = null;
const supabaseKey = null;

// Validate credentials
const hasValidCredentials = supabaseUrl && supabaseKey;

// Create client only if we have valid credentials
export const supabase = hasValidCredentials 
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false
      }
    })
  : null;

// Export helper to check if Supabase is configured
export const isSupabaseConfigured = () => {
  return hasValidCredentials && supabase !== null;
};

// Test connection function
export const testConnection = async () => {
  if (!isSupabaseConfigured()) {
    console.log('📦 Running in local-only mode (no database connection)');
    return false;
  }

  try {
    const { error } = await supabase
      .from('consultants')
      .select('*', { count: 'exact', head: true });
    
    if (error) throw error;
    
    console.log('✅ Supabase connected successfully');
    return true;
  } catch (error) {
    console.error('❌ Supabase connection failed:', error.message);
    return false;
  }
};

// Log status
console.log('📦 Running in local-only mode - all data stored in browser localStorage');