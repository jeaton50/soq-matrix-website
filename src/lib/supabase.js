import { createClient } from '@supabase/supabase-js'

// Replace these with your actual Supabase project credentials
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || 'https://mnvrlvievblxwxsclvcb.supabase.co'
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1udnJsdmlldmJseHd4c2NsdmNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA2MTAxMTMsImV4cCI6MjA2NjE4NjExM30.UkM3KLJVRRpfeIdpFiJ0ptHLJliPK-xRcxAolCRlbZg'

export const supabase = createClient(supabaseUrl, supabaseKey)

// Test connection function
export const testConnection = async () => {
  try {
    const { data, error } = await supabase.from('consultants').select('count').single()
    if (error) throw error
    console.log('✅ Supabase connected successfully')
    return true
  } catch (error) {
    console.error('❌ Supabase connection failed:', error.message)
    return false
  }
}