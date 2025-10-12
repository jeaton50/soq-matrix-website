import { createClient } from '@supabase/supabase-js';
import consultantData from './src/data/consultants.js';

const supabaseUrl = 'https://cdaskgxnyxqjorqyhjaq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNkYXNrZ3hueXhxam9ycXloamFxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAyMzMxMzIsImV4cCI6MjA3NTgwOTEzMn0.Xh1bwr5Sugzr5nb6m8zfC403NjlJr5jQPVq_Pd5tpzM';

const supabase = createClient(supabaseUrl, supabaseKey);

async function importConsultants() {
  console.log(`Starting import of ${consultantData.length} consultants...`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const consultant of consultantData) {
    try {
      const { error } = await supabase
        .from('consultants')
        .insert([{
          firm: consultant.firm,
          contact: consultant.contact,
          email: consultant.email,
          phone: consultant.phone || null,
          service: consultant.service,
          regions: consultant.regions,
          is_custom: false
        }]);
      
      if (error) {
        console.error(`❌ Failed: ${consultant.firm} - ${error.message}`);
        errorCount++;
      } else {
        console.log(`✅ Imported: ${consultant.firm}`);
        successCount++;
      }
    } catch (err) {
      console.error(`❌ Error: ${consultant.firm} - ${err.message}`);
      errorCount++;
    }
  }
  
  console.log(`\n✨ Import complete!`);
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Errors: ${errorCount}`);
}

importConsultants();