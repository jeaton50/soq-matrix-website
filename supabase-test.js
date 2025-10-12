const { createClient } = require('@supabase/supabase-js');

// Replace these values with your Supabase URL and API Key
const SUPABASE_URL = 'https://mnvrlvievblxwxsclvcb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1udnJsdmlldmJseHd4c2NsdmNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA2MTAxMTMsImV4cCI6MjA2NjE4NjExM30.UkM3KLJVRRpfeIdpFiJ0ptHLJliPK-xRcxAolCRlbZg';

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Replace 'consultants' with your table name if different
const TABLE_NAME = 'consultants';

// Test functions
async function testConnection() {
  console.log('Testing Supabase connection...\n');

  // Check connection and retrieve data
  try {
    const { data, error } = await supabase.from(TABLE_NAME).select('*').limit(1);

    if (error) throw error;

    console.log('✅ Connection successful. Data retrieved:', data);
  } catch (error) {
    console.error('❌ Failed to connect or retrieve data:', error.message);
    return;
  }

  // Insert test record
  const testRecord = {
    firm: 'Test Firm',
    contact: 'Test Contact',
    email: 'test@example.com',
    phone: '123-456-7890',
    service: 'Test Service',
    regions: ['Test Region'],
    isCustom: true
  };

  let insertedRecord;
  try {
    const { data, error } = await supabase.from(TABLE_NAME).insert(testRecord).select();

    if (error) throw error;

    insertedRecord = data[0];
    console.log('✅ Record inserted successfully:', insertedRecord);
  } catch (error) {
    console.error('❌ Failed to insert record:', error.message);
    return;
  }

  // Update test record
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .update({ firm: 'Updated Test Firm' })
      .eq('id', insertedRecord.id)
      .select();

    if (error) throw error;

    console.log('✅ Record updated successfully:', data[0]);
  } catch (error) {
    console.error('❌ Failed to update record:', error.message);
    return;
  }

  // Delete test record
  try {
    const { error } = await supabase.from(TABLE_NAME).delete().eq('id', insertedRecord.id);

    if (error) throw error;

    console.log('✅ Record deleted successfully.');
  } catch (error) {
    console.error('❌ Failed to delete record:', error.message);
    return;
  }

  console.log('\n🎉 All CRUD operations successful. Your Supabase connection works correctly!');
}

// Run the tests
testConnection();
