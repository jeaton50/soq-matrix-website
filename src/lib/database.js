// src/lib/database.js
import { supabase } from './supabase'

// Get all consultants
export const getConsultants = async () => {
  try {
    const { data, error } = await supabase
      .from('consultants')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    
    // Transform data to match your existing format
    return data.map(consultant => ({
      id: consultant.id,
      hub: consultant.hub || false,
      firm: consultant.firm,
      contact: consultant.contact,
      email: consultant.email,
      phone: consultant.phone,
      service: consultant.service,
      regions: consultant.regions || [],
      isCustom: consultant.is_custom,
      createdAt: consultant.created_at
    }))
  } catch (error) {
    console.error('Error fetching consultants:', error)
    throw error
  }
}

// Add new consultant
export const addConsultant = async (consultant) => {
  try {
    const { data, error } = await supabase
      .from('consultants')
      .insert([{
        firm: consultant.firm,
        contact: consultant.contact,
        email: consultant.email,
        phone: consultant.phone || null,
        service: consultant.service,
        regions: consultant.regions || [],
        is_custom: true,
        created_by: null // You can add auth.uid() here if you implement authentication
      }])
      .select()
    
    if (error) throw error
    
    // Transform response to match existing format
    const newConsultant = data[0]
    return {
      id: newConsultant.id,
      hub: newConsultant.hub || false,
      firm: newConsultant.firm,
      contact: newConsultant.contact,
      email: newConsultant.email,
      phone: newConsultant.phone,
      service: newConsultant.service,
      regions: newConsultant.regions || [],
      isCustom: newConsultant.is_custom,
      createdAt: newConsultant.created_at
    }
  } catch (error) {
    console.error('Error adding consultant:', error)
    throw error
  }
}

// Update consultant
export const updateConsultant = async (id, consultant) => {
  try {
    const { data, error } = await supabase
      .from('consultants')
      .update({
        firm: consultant.firm,
        contact: consultant.contact,
        email: consultant.email,
        phone: consultant.phone || null,
        service: consultant.service,
        regions: consultant.regions || []
      })
      .eq('id', id)
      .select()
    
    if (error) throw error
    
    // Transform response to match existing format
    const updatedConsultant = data[0]
    return {
      id: updatedConsultant.id,
      hub: updatedConsultant.hub || false,
      firm: updatedConsultant.firm,
      contact: updatedConsultant.contact,
      email: updatedConsultant.email,
      phone: updatedConsultant.phone,
      service: updatedConsultant.service,
      regions: updatedConsultant.regions || [],
      isCustom: updatedConsultant.is_custom,
      createdAt: updatedConsultant.created_at
    }
  } catch (error) {
    console.error('Error updating consultant:', error)
    throw error
  }
}

// Delete consultant
export const deleteConsultant = async (id) => {
  try {
    const { error } = await supabase
      .from('consultants')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    return true
  } catch (error) {
    console.error('Error deleting consultant:', error)
    throw error
  }
}

// Real-time subscription for live updates
export const subscribeToConsultants = (callback) => {
  const subscription = supabase
    .channel('consultants-changes')
    .on('postgres_changes', 
      { event: '*', schema: 'public', table: 'consultants' }, 
      (payload) => {
        console.log('Database change detected:', payload)
        callback(payload)
      }
    )
    .subscribe()

  return subscription
}

// Migrate localStorage data to database (run once)
export const migrateLocalStorageData = async () => {
  try {
    const localData = localStorage.getItem('huckabee-custom-consultants')
    if (localData) {
      const consultants = JSON.parse(localData)
      console.log(`Migrating ${consultants.length} consultants from localStorage to database...`)
      
      for (const consultant of consultants) {
        try {
          await addConsultant(consultant)
          console.log(`Migrated: ${consultant.firm}`)
        } catch (error) {
          console.error(`Failed to migrate ${consultant.firm}:`, error)
        }
      }
      
      // Keep a backup before removing
      localStorage.setItem('huckabee-custom-consultants-backup', localData)
      localStorage.removeItem('huckabee-custom-consultants')
      
      console.log('Migration completed successfully!')
      return true
    }
    return false
  } catch (error) {
    console.error('Error during migration:', error)
    throw error
  }
}

// Get database status
// Get database status
export const getDatabaseStatus = async () => {
  try {
    // The correct way: no 'select' string, just '*' and count, with head: true
    const { count, error } = await supabase
      .from('consultants')
      .select('*', { count: 'exact', head: true });

    if (error) throw error;

    return {
      connected: true,
      count: count || 0
    };
  } catch (error) {
    return {
      connected: false,
      error: error.message
    };
  }
};
