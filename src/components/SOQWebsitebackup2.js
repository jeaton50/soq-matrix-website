import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, MapPin, Mail, Building, Users, ChevronDown, ChevronUp, Download, FileText, Heart, Plus, X, Save, Phone, Edit, Trash2, AlertCircle, Database, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import * as XLSX from 'xlsx';
import consultantData from '../data/consultants';
import { 
  getConsultants, 
  addConsultant, 
  updateConsultant, 
  deleteConsultant, 
  subscribeToConsultants, 
  migrateLocalStorageData,
  getDatabaseStatus 
} from '../lib/database';

const sortConsultantsByFirm = (arr) =>
  arr.slice().sort((a, b) =>
    (a.firm || "").localeCompare(b.firm || "", undefined, { sensitivity: "base" })
  );

const SOQWebsite = () => {
  const [consultants, setConsultants] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [favorites, setFavorites] = useState(new Set());
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newConsultant, setNewConsultant] = useState({
    firm: '',
    contact: '',
    email: '',
    phone: '',
    service: '',
    regions: []
  });

  // NEW: Track both DB and Internal counts
  const [dbConnected, setDbConnected] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [supabaseCount, setSupabaseCount] = useState(0); // Shared DB
  const [internalCount, setInternalCount] = useState(0); // Built-in + local custom
  const [operationLoading, setOperationLoading] = useState(false);
  const [lastSync, setLastSync] = useState(null);

  // Edit/Delete functionality state
  const [editingConsultant, setEditingConsultant] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [consultantToDelete, setConsultantToDelete] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);


  const itemsPerPage = 20;

  // Check database connection and load data
  useEffect(() => {
    initializeApp();
  }, []);

  // Setup real-time subscriptions
  useEffect(() => {
    if (dbConnected) {
      const subscription = subscribeToConsultants((payload) => {
        loadData();
      });
      return () => {
        subscription.unsubscribe();
      };
    }
  }, [dbConnected]);

  // Load favorites from localStorage (favorites stay local per user)
  useEffect(() => {
    const savedFavorites = localStorage.getItem('huckabee-favorites');
    if (savedFavorites) {
      setFavorites(new Set(JSON.parse(savedFavorites)));
    }
  }, []);

  // Save favorites to localStorage whenever favorites change
  useEffect(() => {
    localStorage.setItem('huckabee-favorites', JSON.stringify(Array.from(favorites)));
  }, [favorites]);

  const initializeApp = async () => {
    setLoading(true);
    setDbError(null);
    try {
      const status = await getDatabaseStatus();
      setDbConnected(status.connected);

      // Always load internal data count, regardless of Supabase status
      loadInternalCount();

      if (status.connected) {
        const migrated = await migrateLocalStorageData();
        if (migrated) console.log('Successfully migrated localStorage data to database');
        await loadData();
      } else {
        throw new Error(status.error || 'Database connection failed');
      }
    } catch (error) {
      setDbError(error.message);
      setDbConnected(false);
      loadFallbackData();
    } finally {
      setLoading(false);
    }
  };

  // Count built-in + localStorage consultants
  const loadInternalCount = () => {
    let count = consultantData.length;
    const savedCustomConsultants = localStorage.getItem('huckabee-custom-consultants');
    if (savedCustomConsultants) {
      count += JSON.parse(savedCustomConsultants).length;
    }
    setInternalCount(count);
  };

  const loadData = async () => {
  try {
    // 1. Load from Supabase (database)
    const dbConsultants = await getConsultants();
    setSupabaseCount(dbConsultants.length);

    // 2. Load internal (built-in + custom from localStorage)
    let internalConsultants = [...consultantData];
    const savedCustomConsultants = localStorage.getItem('huckabee-custom-consultants');
    if (savedCustomConsultants) {
      internalConsultants = [...internalConsultants, ...JSON.parse(savedCustomConsultants)];
    }
    setInternalCount(internalConsultants.length);

    // 3. Merge all consultants (you can add a `_source` field if you want to mark them)
    const allConsultants = [
      ...dbConsultants.map(c => ({ ...c, _source: "database" })),
      ...internalConsultants.map(c => ({ ...c, _source: "internal" }))
    ];
    setConsultants(allConsultants);
    setLastSync(new Date());
  } catch (error) {
    setDbError('Failed to load consultants from database');
    loadFallbackData();
  }
};


  const loadFallbackData = () => {
    let allConsultants = [...consultantData];
    const savedCustomConsultants = localStorage.getItem('huckabee-custom-consultants');
    if (savedCustomConsultants) {
      const customConsultants = JSON.parse(savedCustomConsultants);
      allConsultants = [...allConsultants, ...customConsultants];
    }
    setConsultants(allConsultants);
    setInternalCount(allConsultants.length);    // Set internal count
  };

  // Database status component
  const DatabaseStatus = () => (
    <div className="flex items-center space-x-4 text-sm">
      {dbConnected ? (
        <div className="flex items-center space-x-2">
          <span className="flex items-center px-3 py-1 bg-green-100 text-green-800 rounded-full">
            <Database className="w-4 h-4 mr-2" />
            <Wifi className="w-4 h-4 mr-1" />
            Database Connected
          </span>
          {lastSync && (
            <span className="text-gray-500">
              Last sync: {lastSync.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => loadData()}
            disabled={operationLoading}
            className="flex items-center px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 mr-1 ${operationLoading ? 'animate-spin' : ''}`} />
            {operationLoading ? 'Syncing...' : 'Refresh'}
          </button>
        </div>
      ) : (
        <div className="flex items-center space-x-2">
          <span className="flex items-center px-3 py-1 bg-red-100 text-red-800 rounded-full">
            <WifiOff className="w-4 h-4 mr-2" />
            Database Offline
          </span>
          <button
            onClick={initializeApp}
            className="flex items-center px-3 py-1 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
          >
            <RefreshCw className="w-4 h-4 mr-1" />
            Retry Connection
          </button>
        </div>
      )}
      {dbError && (
        <span className="text-red-600 text-xs max-w-md truncate">
          {dbError}
        </span>
      )}
    </div>
  );

  // Get all available regions from existing data
   const allAvailableRegions = useMemo(() => {
    const regions = new Set();
    consultantData.forEach(consultant => {
      consultant.regions.forEach(region => regions.add(region));
    });
    return Array.from(regions).sort();
  }, []);

  // Get all available services from existing data
  const allAvailableServices = useMemo(() => {
    const services = new Set();
    consultantData.forEach(consultant => services.add(consultant.service));
    return Array.from(services).sort();
  }, []);

  const resetNewConsultantForm = () => {
    setNewConsultant({
      firm: '',
      contact: '',
      email: '',
      phone: '',
      service: '',
      regions: []
    });
  };

  // Start editing a consultant
  const startEditConsultant = (consultant) => {
    setEditingConsultant({
      ...consultant,
      regions: [...consultant.regions] // Create a copy of the regions array
    });
    setShowEditForm(true);
  };

  // Reset edit form
  const resetEditForm = () => {
    setEditingConsultant(null);
    setShowEditForm(false);
  };

  // Handle updating a consultant
  const handleUpdateConsultant = async () => {
  if (!editingConsultant.firm || !editingConsultant.contact || !editingConsultant.email || !editingConsultant.service) {
    alert('Please fill in all required fields (Firm, Contact, Email, Service)');
    return;
  }
  if (editingConsultant.regions.length === 0) {
    alert('Please select at least one coverage region');
    return;
  }
  setOperationLoading(true);
  try {
    if (dbConnected) {
      // Update in database
      const updatedConsultant = await updateConsultant(editingConsultant.id, editingConsultant);
      setConsultants(prevConsultants =>
        sortConsultantsByFirm(
          prevConsultants.map(consultant =>
            consultant.id === editingConsultant.id ? updatedConsultant : consultant
          )
        )
      );
      alert(`Successfully updated ${editingConsultant.firm} in database!`);
    } else {
      // Fallback to localStorage for custom consultants
      const updatedConsultants = sortConsultantsByFirm(
        consultants.map(consultant =>
          consultant.id === editingConsultant.id ? editingConsultant : consultant
        )
      );
      setConsultants(updatedConsultants);
      const customConsultants = updatedConsultants.filter(c => c.isCustom);
      localStorage.setItem('huckabee-custom-consultants', JSON.stringify(customConsultants));
      alert(`Successfully updated ${editingConsultant.firm} locally!`);
    }
    resetEditForm();
  } catch (error) {
    console.error('Error updating consultant:', error);
    alert('Failed to update consultant. Please try again.');
  } finally {
    setOperationLoading(false);
  }
};


  // Start delete confirmation
  const startDeleteConsultant = (consultant) => {
    setConsultantToDelete(consultant);
    setShowDeleteConfirm(true);
  };

  // Handle deleting a consultant
  const handleDeleteConsultant = async () => {
    if (!consultantToDelete) return;

    // Only allow deletion of custom consultants
    if (!consultantToDelete.isCustom) {
      alert('Built-in consultants cannot be deleted. You can only delete custom consultants.');
      setShowDeleteConfirm(false);
      setConsultantToDelete(null);
      return;
    }

    setOperationLoading(true);
    
    try {
      if (dbConnected) {
        // Delete from database
        await deleteConsultant(consultantToDelete.id);
        
        // Update local state
        setConsultants(prevConsultants => 
          prevConsultants.filter(consultant => consultant.id !== consultantToDelete.id)
        );
        
        alert(`Successfully deleted ${consultantToDelete.firm} from database!`);
      } else {
        // Fallback to localStorage
        const updatedConsultants = consultants.filter(consultant => consultant.id !== consultantToDelete.id);
        setConsultants(updatedConsultants);

        const customConsultants = updatedConsultants.filter(c => c.isCustom);
        localStorage.setItem('huckabee-custom-consultants', JSON.stringify(customConsultants));
        
        alert(`Successfully deleted ${consultantToDelete.firm} locally!`);
      }

      // Remove from favorites if it was favorited
      const newFavorites = new Set(favorites);
      newFavorites.delete(consultantToDelete.id);
      setFavorites(newFavorites);

      setShowDeleteConfirm(false);
      setConsultantToDelete(null);
    } catch (error) {
      console.error('Error deleting consultant:', error);
      alert('Failed to delete consultant. Please try again.');
    } finally {
      setOperationLoading(false);
    }
  };

  // Toggle region selection for editing
  const toggleEditRegionSelection = (region) => {
    setEditingConsultant(prev => ({
      ...prev,
      regions: prev.regions.includes(region)
        ? prev.regions.filter(r => r !== region)
        : [...prev.regions, region]
    }));
  };

  const handleAddConsultant = async () => {
  if (!newConsultant.firm || !newConsultant.contact || !newConsultant.email || !newConsultant.service) {
    alert('Please fill in all required fields (Firm, Contact, Email, Service)');
    return;
  }
  if (newConsultant.regions.length === 0) {
    alert('Please select at least one coverage region');
    return;
  }
  setOperationLoading(true);
  try {
    if (dbConnected) {
      // Add to database
      const addedConsultant = await addConsultant(newConsultant);
      // Alphabetize after adding
      setConsultants(prevConsultants =>
        sortConsultantsByFirm([addedConsultant, ...prevConsultants])
      );
      alert(`Successfully added ${newConsultant.firm} to database!`);
    } else {
      // Fallback to localStorage
      const consultant = {
        ...newConsultant,
        id: Date.now(),
        isCustom: true,
        _source: "internal"
      };
      const updatedConsultants = sortConsultantsByFirm([...consultants, consultant]);
      setConsultants(updatedConsultants);
      const customConsultants = updatedConsultants.filter(c => c.isCustom);
      localStorage.setItem('huckabee-custom-consultants', JSON.stringify(customConsultants));
      alert(`Successfully added ${consultant.firm} locally!`);
    }
    resetNewConsultantForm();
    setShowAddForm(false);
  } catch (error) {
    console.error('Error adding consultant:', error);
    alert('Failed to add consultant. Please try again.');
  } finally {
    setOperationLoading(false);
  }
};


  const toggleRegionSelection = (region) => {
    setNewConsultant(prev => ({
      ...prev,
      regions: prev.regions.includes(region)
        ? prev.regions.filter(r => r !== region)
        : [...prev.regions, region]
    }));
  };

  const uniqueServices = useMemo(() => {
    const services = new Set();
    consultants.forEach(consultant => services.add(consultant.service));
    return Array.from(services).sort();
  }, [consultants]);

  const uniqueRegions = useMemo(() => {
    const regions = new Set();
    consultants.forEach(consultant => {
      consultant.regions.forEach(region => regions.add(region));
    });
    return Array.from(regions).sort();
  }, [consultants]);

  const filteredConsultants = useMemo(() => {
    return consultants.filter(consultant => {
      const matchesSearch = searchTerm === '' || 
        consultant.firm.toLowerCase().includes(searchTerm.toLowerCase()) ||
        consultant.contact.toLowerCase().includes(searchTerm.toLowerCase()) ||
        consultant.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
        consultant.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesService = selectedService === '' || consultant.service === selectedService;
      const matchesRegion = selectedRegion === '' || consultant.regions.includes(selectedRegion);
      const matchesFavorites = !showFavoritesOnly || favorites.has(consultant.id);
      
      return matchesSearch && matchesService && matchesRegion && matchesFavorites;
    });
  }, [consultants, searchTerm, selectedService, selectedRegion, showFavoritesOnly, favorites]);

  const totalPages = Math.ceil(filteredConsultants.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedConsultants = filteredConsultants.slice(startIndex, startIndex + itemsPerPage);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedService('');
    setSelectedRegion('');
    setShowFavoritesOnly(false);
    setCurrentPage(1);
  };

  const toggleFavorite = (consultantId) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(consultantId)) {
      newFavorites.delete(consultantId);
    } else {
      newFavorites.add(consultantId);
    }
    setFavorites(newFavorites);
    
    // Show feedback
    const consultant = consultants.find(c => c.id === consultantId);
    if (consultant) {
      const action = newFavorites.has(consultantId) ? 'added to' : 'removed from';
      const notification = document.createElement('div');
      notification.innerHTML = `
        <div class="fixed top-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg z-50 transition-opacity">
          ${consultant.firm} ${action} favorites
        </div>
      `;
      document.body.appendChild(notification);
      setTimeout(() => {
        notification.remove();
      }, 2000);
    }
  };

  const clearAllFavorites = () => {
    if (favorites.size > 0 && window.confirm(`Remove all ${favorites.size} favorites?`)) {
      setFavorites(new Set());
      setShowFavoritesOnly(false);
    }
  };

  const exportData = () => {
    // Prepare data for Excel export
    const dataToExport = filteredConsultants.map(consultant => ({
      'Firm': consultant.firm,
      'Contact': consultant.contact,
      'Email': consultant.email,
      'Phone': consultant.phone || '',
      'Service': consultant.service,
      'Regions': consultant.regions.join(', '),
      'Region Count': consultant.regions.length,
      'Favorite': favorites.has(consultant.id) ? 'Yes' : 'No',
      'Type': consultant.isCustom ? 'Custom' : 'Built-in',
      'Source': dbConnected ? 'Database' : 'Local Storage'
    }));

    // Create a new workbook
    const wb = XLSX.utils.book_new();
    
    // Convert data to worksheet
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    
    // Set column widths for better readability
    const colWidths = [
      { wch: 40 }, // Firm
      { wch: 25 }, // Contact
      { wch: 30 }, // Email
      { wch: 18 }, // Phone
      { wch: 20 }, // Service
      { wch: 50 }, // Regions
      { wch: 12 }, // Region Count
      { wch: 10 }, // Favorite
      { wch: 12 }, // Type
      { wch: 15 }  // Source
    ];
    ws['!cols'] = colWidths;
    
    // Add the worksheet to the workbook
    const sheetName = showFavoritesOnly ? 'Favorite Consultants' : 'All Consultants';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    
    // Generate filename
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `HUCKABEE_Consultants${showFavoritesOnly ? '_Favorites' : ''}_${timestamp}.xlsx`;
    
    // Save the file
    XLSX.writeFile(wb, filename);
  };

 if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading SOQ Matrix data...</p>
          <p className="text-gray-500 text-sm mt-2">Connecting to database...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-lg border-b-4 border-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Huckabee - Texas Consultant Partnership Program
            </h1>
            <p className="text-xl text-gray-600 mb-4">Active Consultants SOQ Interest Matrix</p>
           {/* Admin Access Toggle */}
<div className="flex justify-center mb-4">
  <button
    onClick={() => setShowAdmin((v) => !v)}
    className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors shadow-md"
  >
    {showAdmin ? "Hide Admin Access" : "Admin Access"}
  </button>
</div>

{/* Show admin info only if toggled on */}
{showAdmin && (
  <div>
    <div className="flex flex-wrap gap-2 justify-center mb-4">
      <div className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
        <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
        Shared Database: <strong className="ml-1">{supabaseCount}</strong>
      </div>
      <div className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">
        <span className="w-2 h-2 bg-gray-400 rounded-full mr-2"></span>
        Internal (Built-in + Local): <strong className="ml-1">{internalCount}</strong>
      </div>
      <div className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
        <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
        Showing: <strong className="ml-1">{consultants.length}</strong>
      </div>
    </div>
    <div className="mb-4">
      <DatabaseStatus />
    </div>
  </div>
)}

            
            <div className="flex justify-center space-x-8 text-sm text-gray-500">
              <span className="flex items-center bg-blue-50 px-3 py-1 rounded-full">
                <Building className="w-4 h-4 mr-1" />
                <strong className="text-blue-700">{consultants.length}</strong> Consultant Firms
              </span>
              <span className="flex items-center bg-green-50 px-3 py-1 rounded-full">
                <Users className="w-4 h-4 mr-1" />
                <strong className="text-green-700">{uniqueServices.length}</strong> Service Categories
              </span>
              <span className="flex items-center bg-purple-50 px-3 py-1 rounded-full">
                <MapPin className="w-4 h-4 mr-1" />
                <strong className="text-purple-700">{uniqueRegions.length}</strong> Coverage Areas
              </span>
              {favorites.size > 0 && (
                <span className="flex items-center bg-red-50 px-3 py-1 rounded-full">
                  <Heart className="w-4 h-4 mr-1 fill-current text-red-500" />
                  <strong className="text-red-700">{favorites.size}</strong> Favorites
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 border border-gray-200">
          <div className="flex flex-col lg:flex-row gap-4 items-center mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search firms, contacts, services, or emails..."
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-700"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
                {showFilters ? <ChevronUp className="w-4 h-4 ml-2" /> : <ChevronDown className="w-4 h-4 ml-2" />}
              </button>
              
              {favorites.size > 0 && (
                <button
                  onClick={() => {
                    setShowFavoritesOnly(!showFavoritesOnly);
                    setCurrentPage(1);
                  }}
                  className={`flex items-center px-4 py-3 rounded-lg transition-colors shadow-md ${
                    showFavoritesOnly 
                      ? 'bg-red-600 text-white hover:bg-red-700' 
                      : 'bg-red-100 text-red-700 hover:bg-red-200'
                  }`}
                >
                  <Heart className={`w-4 h-4 mr-2 ${showFavoritesOnly ? 'fill-current' : ''}`} />
                  {showFavoritesOnly ? 'Show All' : `Favorites (${favorites.size})`}
                </button>
              )}
              
              <button
                onClick={() => setShowAddForm(true)}
                className="flex items-center px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors shadow-md"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Consultant
              </button>
              
              <button
                onClick={exportData}
                disabled={filteredConsultants.length === 0}
                className="flex items-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4 mr-2" />
                Export to Excel
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="border-t border-gray-200 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Service/Discipline</label>
                  <select
                    value={selectedService}
                    onChange={(e) => {
                      setSelectedService(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">All Services ({uniqueServices.length})</option>
                    {uniqueServices.map(service => (
                      <option key={service} value={service}>{service}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Coverage Region</label>
                  <select
                    value={selectedRegion}
                    onChange={(e) => {
                      setSelectedRegion(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">All Regions ({uniqueRegions.length})</option>
                    {uniqueRegions.map(region => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    onClick={clearFilters}
                    className="w-full px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    Clear All Filters
                  </button>
                </div>

                {favorites.size > 0 && (
                  <div className="flex items-end">
                    <button
                      onClick={clearAllFavorites}
                      className="w-full px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                    >
                      Clear Favorites ({favorites.size})
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Showing <strong>{filteredConsultants.length}</strong> of <strong>{consultants.length}</strong> consultants
                  {(searchTerm || selectedService || selectedRegion || showFavoritesOnly) && (
                    <span className="ml-2 text-blue-600 font-medium">(filtered)</span>
                  )}
                  {showFavoritesOnly && (
                    <span className="ml-2 text-red-600 font-medium">- Favorites only</span>
                  )}
                </div>
                
                <div className="flex bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setView('grid')}
                    className={`px-3 py-1 rounded text-sm ${view === 'grid' ? 'bg-white shadow text-blue-600' : 'text-gray-600'}`}
                  >
                    Grid View
                  </button>
                  <button
                    onClick={() => setView('table')}
                    className={`px-3 py-1 rounded text-sm ${view === 'table' ? 'bg-white shadow text-blue-600' : 'text-gray-600'}`}
                  >
                    Table View
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Edit Consultant Modal */}
        {showEditForm && editingConsultant && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Edit Consultant: {editingConsultant.firm}
                  </h2>
                  <button
                    onClick={resetEditForm}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={(e) => {
                  e.preventDefault();
                  handleUpdateConsultant();
                }} className="space-y-4">
                  
                  {/* Firm Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Firm Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editingConsultant.firm}
                      onChange={(e) => setEditingConsultant(prev => ({ ...prev, firm: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter firm name"
                      required
                    />
                  </div>

                  {/* Contact Person */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Person <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editingConsultant.contact}
                      onChange={(e) => setEditingConsultant(prev => ({ ...prev, contact: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter contact person name"
                      required
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={editingConsultant.email}
                      onChange={(e) => setEditingConsultant(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter email address"
                      required
                    />
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={editingConsultant.phone || ''}
                      onChange={(e) => setEditingConsultant(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter phone number (e.g., (555) 123-4567)"
                    />
                  </div>

                  {/* Service */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Service/Discipline <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={editingConsultant.service}
                      onChange={(e) => setEditingConsultant(prev => ({ ...prev, service: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select a service</option>
                      {allAvailableServices.map(service => (
                        <option key={service} value={service}>{service}</option>
                      ))}
                      <option value="Other">Other (specify in firm name)</option>
                    </select>
                  </div>

                  {/* Regions */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Coverage Regions <span className="text-red-500">*</span>
                      <span className="text-gray-500 text-xs ml-1">
                        (Select all regions where this consultant provides services)
                      </span>
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-3">
                      {allAvailableRegions.map(region => (
                        <label key={region} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                          <input
                            type="checkbox"
                            checked={editingConsultant.regions.includes(region)}
                            onChange={() => toggleEditRegionSelection(region)}
                            className="text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">{region}</span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-2 text-sm text-gray-600">
                      Selected: {editingConsultant.regions.length} regions
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="flex justify-end space-x-3 pt-4 border-t">
                    <button
                      type="button"
                      onClick={resetEditForm}
                      className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={operationLoading}
                      className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {operationLoading ? 'Updating...' : 'Update Consultant'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && consultantToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <AlertCircle className="w-8 h-8 text-red-500 mr-3" />
                  <h2 className="text-xl font-bold text-gray-900">
                    Confirm Deletion
                  </h2>
                </div>
                
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete <strong>{consultantToDelete.firm}</strong>? This action cannot be undone.
                </p>

                {!consultantToDelete.isCustom && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                    <p className="text-yellow-800 text-sm">
                      <strong>Note:</strong> This is a built-in consultant and cannot be deleted. Only custom consultants can be deleted.
                    </p>
                  </div>
                )}
                
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setConsultantToDelete(null);
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteConsultant}
                    disabled={!consultantToDelete.isCustom || operationLoading}
                    className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    {operationLoading ? 'Deleting...' : consultantToDelete.isCustom ? 'Delete' : 'Cannot Delete'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add Consultant Modal */}
        {showAddForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Add New Consultant
                  </h2>
                  <button
                    onClick={() => {
                      setShowAddForm(false);
                      resetNewConsultantForm();
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={(e) => {
                  e.preventDefault();
                  handleAddConsultant();
                }} className="space-y-4">
                  
                  {/* Firm Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Firm Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newConsultant.firm}
                      onChange={(e) => setNewConsultant(prev => ({ ...prev, firm: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      placeholder="Enter firm name"
                      required
                    />
                  </div>

                  {/* Contact Person */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Person <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newConsultant.contact}
                      onChange={(e) => setNewConsultant(prev => ({ ...prev, contact: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      placeholder="Enter contact person name"
                      required
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={newConsultant.email}
                      onChange={(e) => setNewConsultant(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      placeholder="Enter email address"
                      required
                    />
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={newConsultant.phone}
                      onChange={(e) => setNewConsultant(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      placeholder="Enter phone number (e.g., (555) 123-4567)"
                    />
                  </div>

                  {/* Service */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Service/Discipline <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={newConsultant.service}
                      onChange={(e) => setNewConsultant(prev => ({ ...prev, service: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      required
                    >
                      <option value="">Select a service</option>
                      {allAvailableServices.map(service => (
                        <option key={service} value={service}>{service}</option>
                      ))}
                      <option value="Other">Other (specify in firm name)</option>
                    </select>
                  </div>

                  {/* Regions */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Coverage Regions <span className="text-red-500">*</span>
                      <span className="text-gray-500 text-xs ml-1">
                        (Select all regions where this consultant provides services)
                      </span>
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto border border-gray-200 rounded-lg p-3">
                      {allAvailableRegions.map(region => (
                        <label key={region} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                          <input
                            type="checkbox"
                            checked={newConsultant.regions.includes(region)}
                            onChange={() => toggleRegionSelection(region)}
                            className="text-purple-600 focus:ring-purple-500"
                          />
                          <span className="text-sm text-gray-700">{region}</span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-2 text-sm text-gray-600">
                      Selected: {newConsultant.regions.length} regions
                    </div>
                  </div>

                  {/* Form Actions */}
                  <div className="flex justify-end space-x-3 pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        resetNewConsultantForm();
                      }}
                      className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={operationLoading}
                      className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {operationLoading ? 'Adding...' : 'Add Consultant'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {view === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedConsultants.map((consultant) => (
              <div key={consultant.id} className={`bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 p-6 border relative group ${
                favorites.has(consultant.id) ? 'border-red-200 bg-red-50' : 'border-gray-100'
              }`}>
                <div className="absolute top-4 right-4 flex space-x-1">
                  {/* Edit button - only show for custom consultants */}
                  {consultant.isCustom && (
                    <button
                      onClick={() => startEditConsultant(consultant)}
                      className="p-2 rounded-full text-gray-300 group-hover:text-blue-500 hover:bg-blue-100 transition-all duration-200"
                      title="Edit consultant"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                  {/* Delete button - only show for custom consultants */}
                  {consultant.isCustom && (
                    <button
                      onClick={() => startDeleteConsultant(consultant)}
                      className="p-2 rounded-full text-gray-300 group-hover:text-red-500 hover:bg-red-100 transition-all duration-200"
                      title="Delete consultant"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => toggleFavorite(consultant.id)}
                    className={`p-2 rounded-full transition-all duration-200 ${
                      favorites.has(consultant.id) 
                        ? 'text-red-500 bg-red-100 hover:bg-red-200 scale-110' 
                        : 'text-gray-300 group-hover:text-gray-500 hover:bg-gray-100'
                    }`}
                    title={favorites.has(consultant.id) ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Heart className={`w-5 h-5 ${favorites.has(consultant.id) ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="mb-4">
                  <div className="flex items-center mb-2">
                    <h3 className="text-lg font-semibold text-gray-900 pr-24">{consultant.firm}</h3>
                    {consultant.isCustom && (
                      <span className="inline-block bg-purple-100 text-purple-800 text-xs font-medium px-2 py-1 rounded-full ml-2">
                        Custom
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center text-gray-600">
                      <Users className="w-4 h-4 mr-2 flex-shrink-0" />
                      <span className="text-sm">{consultant.contact}</span>
                    </div>
                    <div className="flex items-center text-gray-600">
                      <Mail className="w-4 h-4 mr-2 flex-shrink-0" />
                      <a href={`mailto:${consultant.email}`} className="text-sm text-blue-600 hover:underline truncate">
                        {consultant.email}
                      </a>
                    </div>
                    {consultant.phone && (
                      <div className="flex items-center text-gray-600">
                        <Phone className="w-4 h-4 mr-2 flex-shrink-0" />
                        <a href={`tel:${consultant.phone}`} className="text-sm text-blue-600 hover:underline">
                          {consultant.phone}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="mb-4">
                  <span className="inline-block bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">
                    {consultant.service}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Coverage Areas ({consultant.regions.length}):</h4>
                  <div className="flex flex-wrap gap-1">
                    {consultant.regions.slice(0, 4).map((region, idx) => (
                      <span key={idx} className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded border">
                        {region}
                      </span>
                    ))}
                    {consultant.regions.length > 4 && (
                      <span className="inline-block bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded font-medium">
                        +{consultant.regions.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Firm</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Regions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedConsultants.map((consultant) => (
                    <tr key={consultant.id} className={`hover:bg-gray-50 ${favorites.has(consultant.id) ? 'bg-red-50' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex space-x-2">
                          {/* Edit button - only show for custom consultants */}
                          {consultant.isCustom && (
                            <button
                              onClick={() => startEditConsultant(consultant)}
                              className="p-1 rounded-full text-gray-400 hover:text-blue-500 hover:bg-blue-100 transition-colors"
                              title="Edit consultant"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}
                          {/* Delete button - only show for custom consultants */}
                          {consultant.isCustom && (
                            <button
                              onClick={() => startDeleteConsultant(consultant)}
                              className="p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-100 transition-colors"
                              title="Delete consultant"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => toggleFavorite(consultant.id)}
                            className={`p-1 rounded-full transition-colors ${
                              favorites.has(consultant.id) 
                                ? 'text-red-500 hover:bg-red-100' 
                                : 'text-gray-300 hover:text-gray-500 hover:bg-gray-100'
                            }`}
                            title={favorites.has(consultant.id) ? 'Remove from favorites' : 'Add to favorites'}
                          >
                            <Heart className={`w-4 h-4 ${favorites.has(consultant.id) ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-sm font-medium text-gray-900">{consultant.firm}</div>
                          {consultant.isCustom && (
                            <span className="ml-2 inline-block bg-purple-100 text-purple-800 text-xs font-medium px-2 py-1 rounded-full">
                              Custom
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{consultant.contact}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {consultant.service}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {consultant.phone ? (
                          <a href={`tel:${consultant.phone}`} className="text-sm text-blue-600 hover:underline">
                            {consultant.phone}
                          </a>
                        ) : (
                          <span className="text-sm text-gray-400">No phone</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <a href={`mailto:${consultant.email}`} className="text-sm text-blue-600 hover:underline">
                          {consultant.email}
                        </a>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{consultant.regions.length} regions</div>
                        <div className="text-xs text-gray-500">{consultant.regions.slice(0, 3).join(', ')}{consultant.regions.length > 3 && '...'}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium ${
                      page === currentPage
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {filteredConsultants.length === 0 && (
          <div className="text-center py-16 bg-white rounded-xl shadow-lg">
            <div className="text-gray-500 mb-6">
              {showFavoritesOnly ? (
                <>
                  <Heart className="w-16 h-16 mx-auto mb-4 opacity-50 text-red-400" />
                  <p className="text-xl font-medium">No favorites found</p>
                  <p className="text-gray-400">Click the heart icon on consultants to add them to favorites</p>
                </>
              ) : (
                <>
                  <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-xl font-medium">No consultants found</p>
                  <p className="text-gray-400">Try adjusting your search terms or filters</p>
                </>
              )}
            </div>
            <button
              onClick={clearFilters}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      <footer className="bg-gray-900 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">HUCKABEE Partnership Program</h3>
              <p className="text-gray-300 text-sm">
                Connecting educational institutions with qualified consultants across Texas and beyond.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#" className="hover:text-white">Program Information</a></li>
                <li><a href="#" className="hover:text-white">Become a Partner</a></li>
                <li><a href="#" className="hover:text-white">Contact Us</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Statistics</h3>
              <div className="text-sm text-gray-300 space-y-1">
                <p>{consultants.length} Partner Firms</p>
                <p>{uniqueServices.length} Service Categories</p>
                <p>{uniqueRegions.length} Coverage Areas</p>
                {favorites.size > 0 && <p>{favorites.size} Favorites Saved</p>}
                <p>Database: {dbConnected ? 'Connected' : 'Offline'}</p>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400 text-sm">
            <p>© 2025 HUCKABEE Consultant Partnership Program. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SOQWebsite;