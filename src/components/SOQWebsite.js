import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Filter, MapPin, Mail, Building, Users, ChevronDown, ChevronUp, Download, FileText, Heart, Plus, X, Save, Phone, Edit, Trash2, AlertCircle, RefreshCw
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  getConsultants, 
  addConsultant, 
  updateConsultant, 
  deleteConsultant, 
  subscribeToConsultants, 
  migrateLocalStorageData,
  getDatabaseStatus 
} from '../lib/database';

// -----------------------
// Shared constants/helpers
// -----------------------
const REGION_COLUMNS = [
  'ESC 1','ESC 2','ESC 3','ESC 4 (H)','ESC 5','ESC 6','ESC 7','ESC 8',
  'ESC 9','ESC 10 (D)','ESC 11 (FTW)','ESC 12 (W)','ESC 13 (A)','ESC 14',
  'ESC 15','ESC 16','ESC 17','ESC 18','ESC 19','ESC 20',
  'SA Austin','Austin Higher Ed','Dallas Higher Ed','Fort Worth Higher Ed',
  'Houston Higher Ed','San Antonio Higher Ed','Colorado','California','Kentucky'
];

const norm = (v) => (v ?? '').toString().trim();
const isYes = (v) => /^y(es)?|true|1$/i.test(norm(v));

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
    hub: false,
    firm: '',
    contact: '',
    email: '',
    phone: '',
    service: '',
    regions: []
  });
  const [operationLoading, setOperationLoading] = useState(false);
  const [editingConsultant, setEditingConsultant] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [consultantToDelete, setConsultantToDelete] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState([]);
  const [importStats, setImportStats] = useState({ total: 0, duplicates: 0, valid: 0, invalid: 0 });

  const itemsPerPage = 20;

  // Initial load of data
  useEffect(() => {
    loadData();
  }, []);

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

  const loadData = async () => {
    setLoading(true);
    try {
      const dbConsultants = await getConsultants();
      setConsultants(sortConsultantsByFirm(dbConsultants));
    } catch (error) {
      alert('Failed to load consultants: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetNewConsultantForm = () => {
    setNewConsultant({
      hub: false,
      firm: '',
      contact: '',
      email: '',
      phone: '',
      service: '',
      regions: []
    });
  };

  const startEditConsultant = (consultant) => {
    setEditingConsultant({
      ...consultant,
      hub: consultant.hub || false,
      regions: [...(consultant.regions || [])]
    });
    setShowEditForm(true);
  };

  const resetEditForm = () => {
    setEditingConsultant(null);
    setShowEditForm(false);
  };

  // Add Consultant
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
      const addedConsultant = await addConsultant(newConsultant);
      setConsultants(prev => sortConsultantsByFirm([addedConsultant, ...prev]));
      alert(`Successfully added ${newConsultant.firm} to database!`);
      resetNewConsultantForm();
      setShowAddForm(false);
    } catch (error) {
      alert('Failed to add consultant. Please try again.');
    } finally {
      setOperationLoading(false);
    }
  };

  // Update Consultant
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
      const updatedConsultant = await updateConsultant(editingConsultant.id, editingConsultant);
      setConsultants(prev =>
        sortConsultantsByFirm(
          prev.map(c =>
            c.id === editingConsultant.id ? updatedConsultant : c
          )
        )
      );
      alert(`Successfully updated ${editingConsultant.firm}!`);
      resetEditForm();
    } catch (error) {
      alert('Failed to update consultant. Please try again.');
    } finally {
      setOperationLoading(false);
    }
  };

  // Delete Consultant
  const handleDeleteConsultant = async () => {
    if (!consultantToDelete) return;
    setOperationLoading(true);
    try {
      await deleteConsultant(consultantToDelete.id);
      setConsultants(prev => prev.filter(c => c.id !== consultantToDelete.id));
      alert(`Successfully deleted ${consultantToDelete.firm}!`);
      setShowDeleteConfirm(false);
      setConsultantToDelete(null);
    } catch (error) {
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

  const toggleRegionSelection = (region) => {
    setNewConsultant(prev => ({
      ...prev,
      regions: prev.regions.includes(region)
        ? prev.regions.filter(r => r !== region)
        : [...prev.regions, region]
    }));
  };

  // Filters
  const uniqueServices = useMemo(() => {
    const services = new Set();
    consultants.forEach(consultant => services.add(consultant.service));
    return Array.from(services).sort();
  }, [consultants]);

  const uniqueRegions = useMemo(() => {
    const regions = new Set();
    consultants.forEach(consultant => {
      (consultant.regions || []).forEach(region => regions.add(region));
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
      const matchesRegion = selectedRegion === '' || (consultant.regions || []).includes(selectedRegion);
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

  // Export full data to Excel
  const exportData = () => {
    const dataToExport = filteredConsultants.map(consultant => {
      const row = {
        'HUB': consultant.hub ? 'Yes' : '',
        'Consultant Firm': consultant.firm,
        'Corporate Point of Contact': consultant.contact,
        'CPOC Email': consultant.email,
        'Phone': consultant.phone || '',
        'Service/ Discipline': consultant.service
      };

      // Add region columns with X marking covered regions
      REGION_COLUMNS.forEach(region => {
        row[region] = (consultant.regions || []).includes(region) ? 'X' : '';
      });

      // Add summary columns
      row['Region Count'] = (consultant.regions || []).length;
      row['Favorite'] = favorites.has(consultant.id) ? 'Yes' : 'No';

      return row;
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    
    // Set column widths
    const colWidths = [
      { wch: 10 }, // HUB
      { wch: 40 }, // Consultant Firm
      { wch: 25 }, // Corporate Point of Contact
      { wch: 30 }, // CPOC Email
      { wch: 18 }, // Phone
      { wch: 20 }  // Service/ Discipline
    ];
    // Add widths for region columns (smaller)
    REGION_COLUMNS.forEach(() => colWidths.push({ wch: 8 }));
    // Add widths for summary columns
    colWidths.push({ wch: 12 }, { wch: 10 });
    
    ws['!cols'] = colWidths;
    XLSX.utils.book_append_sheet(wb, ws, 'Consultants');
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `HUCKABEE_Consultants_${timestamp}.xlsx`;
    XLSX.writeFile(wb, filename);
  };

  // Export contacts only (simplified)
  const exportContacts = () => {
    const dataToExport = filteredConsultants.map(consultant => ({
      'HUB': consultant.hub ? 'Yes' : '',
      'Consultant Firm': consultant.firm,
      'Corporate Point of Contact': consultant.contact,
      'CPOC Email': consultant.email,
      'Phone': consultant.phone || ''
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    ws['!cols'] = [
      { wch: 10 }, { wch: 40 }, { wch: 25 }, { wch: 30 }, { wch: 18 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Contacts');
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `HUCKABEE_Contacts_${timestamp}.xlsx`;
    XLSX.writeFile(wb, filename);
  };

  // -----------------------------------
  // Excel Import (merged & fully wired)
  // -----------------------------------
  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImportFile(file);
    setOperationLoading(true);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);

      // Use the first sheet by default
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      // Let XLSX infer headers; we’ll normalize below
      const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      // Build a fast lookup of existing emails for duplicate detection
      const existingEmails = new Set(consultants.map(c => norm(c.email).toLowerCase()));

      const validData = [];
      const duplicates = [];
      let invalid = 0;

      rows.forEach((row, index) => {
        // Normalize core fields with reasonable fallbacks
        const hub     = row.HUB ?? row.Hub ?? row.hub ?? '';
        const firm    = row['Consultant Firm'] ?? row.Firm ?? row.firm ?? '';
        const contact = row['Corporate Point of Contact'] ?? row.Contact ?? row.contact ?? '';
        const email   = row['CPOC Email'] ?? row.Email ?? row.email ?? '';
        const phone   = row.Phone ?? row.phone ?? '';
        const service = row['Service/ Discipline'] ?? row.Service ?? row.service ?? '';

        // Validate requireds
        if (![firm, contact, email, service].every(v => norm(v) !== '')) {
          invalid += 1;
          // Optional: console detail to help debugging which row failed
          console.warn(`Row ${index + 2} skipped: missing required field(s).`, { firm, contact, email, service });
          return;
        }

        // Build regions from any non-empty mark in known columns
        const regions = [];
        REGION_COLUMNS.forEach((col) => {
          const mark = row[col];
          if (norm(mark) !== '') regions.push(col);
        });

        const candidate = {
          hub: isYes(hub) || norm(hub).toLowerCase() === 'hub' || norm(hub).toLowerCase() === 'yes',
          firm: norm(firm),
          contact: norm(contact),
          email: norm(email),
          phone: norm(phone),
          service: norm(service),
          regions
        };

        // Duplicate by email (case-insensitive)
        if (existingEmails.has(candidate.email.toLowerCase())) {
          duplicates.push(candidate);
        } else {
          validData.push(candidate);
        }
      });

      setImportPreview(validData);
      setImportStats({
        total: rows.length,
        duplicates: duplicates.length,
        valid: validData.length,
        invalid
      });

      setShowImportModal(true);
    } catch (error) {
      console.error('Excel import error:', error);
      alert(`Error reading Excel file: ${error.message}\n\nPlease ensure the file is a valid .xlsx or .xls file.`);
    } finally {
      setOperationLoading(false);
    }
  };

  // Execute bulk import
  const executeBulkImport = async () => {
    if (importPreview.length === 0) {
      alert('No valid data to import');
      return;
    }

    setOperationLoading(true);
    let successCount = 0;
    let errorCount = 0;

    try {
      for (const consultant of importPreview) {
        try {
          await addConsultant(consultant);
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(`Failed to import ${consultant.firm}:`, error);
        }
      }

      // Reload data
      await loadData();
      
      alert(`Import complete!
✅ Successfully imported: ${successCount}
❌ Failed: ${errorCount}
⚠️ Duplicates skipped (by email): ${importStats.duplicates}`);
      
      // Reset import state
      setShowImportModal(false);
      setImportFile(null);
      setImportPreview([]);
      setImportStats({ total: 0, duplicates: 0, valid: 0, invalid: 0 });
    } catch (error) {
      alert('Import failed. Please try again.');
    } finally {
      setOperationLoading(false);
    }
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

            <div className="flex justify-center mb-4">
              <button
                onClick={() => setShowAdmin((v) => !v)}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition-colors shadow-md"
              >
                {showAdmin ? "Hide Admin Access" : "Admin Access"}
              </button>
            </div>

            {showAdmin && (
              <div className="mb-4 flex justify-center">
                <button
                  onClick={loadData}
                  disabled={operationLoading}
                  className="flex items-center px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 mr-1 ${operationLoading ? 'animate-spin' : ''}`} />
                  {operationLoading ? 'Syncing...' : 'Refresh'}
                </button>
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

            <div className="flex flex-wrap gap-2">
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
                onClick={exportContacts}
                disabled={filteredConsultants.length === 0}
                className="flex items-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Contacts
              </button>

              <button
                onClick={exportData}
                disabled={filteredConsultants.length === 0}
                className="flex items-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Full Data
              </button>

              <label className="flex items-center px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors shadow-md cursor-pointer">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Download className="w-4 h-4 mr-2 rotate-180" />
                Import from Excel
              </label>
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

        {/* Import Modal */}
        {showImportModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Import Consultants from Excel
                  </h2>
                  <button
                    onClick={() => {
                      setShowImportModal(false);
                      setImportFile(null);
                      setImportPreview([]);
                      setImportStats({ total: 0, duplicates: 0, valid: 0, invalid: 0 });
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {/* Import Statistics */}
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-blue-700">{importStats.total}</div>
                    <div className="text-sm text-blue-600">Total Rows</div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-green-700">{importStats.valid}</div>
                    <div className="text-sm text-green-600">Ready to Import</div>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-700">{importStats.duplicates}</div>
                    <div className="text-sm text-yellow-600">Duplicates (Skipped)</div>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-red-700">{importStats.invalid}</div>
                    <div className="text-sm text-red-600">Invalid Rows</div>
                  </div>
                </div>

                {/* Preview Table */}
                {importPreview.length > 0 && (
                  <>
                    <h3 className="text-lg font-semibold mb-3">Preview - First 10 Consultants</h3>
                    <div className="overflow-x-auto mb-6 border border-gray-200 rounded-lg">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">HUB</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Firm</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Regions</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {importPreview.slice(0, 10).map((item, idx) => (
                            <tr key={idx}>
                              <td className="px-4 py-2 text-sm text-gray-900">{item.hub ? 'Yes' : 'No'}</td>
                              <td className="px-4 py-2 text-sm text-gray-900">{item.firm}</td>
                              <td className="px-4 py-2 text-sm text-gray-900">{item.contact}</td>
                              <td className="px-4 py-2 text-sm text-gray-600">{item.email}</td>
                              <td className="px-4 py-2 text-sm">
                                <span className="inline-flex px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                                  {item.service}
                                </span>
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-600">{item.regions.length} regions</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {importPreview.length > 10 && (
                      <p className="text-sm text-gray-500 mb-4">
                        ...and {importPreview.length - 10} more consultants
                      </p>
                    )}
                  </>
                )}

                {/* Warning Messages */}
                {importStats.invalid > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <div className="flex">
                      <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0" />
                      <div className="text-sm text-red-800">
                        <strong>{importStats.invalid} row(s) skipped</strong> due to missing required fields. 
                        Check the browser console (F12) for details about which fields are missing.
                        Required fields: Consultant Firm, Corporate Point of Contact, CPOC Email, Service/ Discipline
                      </div>
                    </div>
                  </div>
                )}
                
                {importStats.duplicates > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <div className="flex">
                      <AlertCircle className="w-5 h-5 text-yellow-600 mr-2 flex-shrink-0" />
                      <div className="text-sm text-yellow-800">
                        <strong>{importStats.duplicates} duplicate(s) detected</strong> and will be skipped. 
                        Duplicates are identified by matching email addresses.
                      </div>
                    </div>
                  </div>
                )}

                {/* Import Instructions */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <h4 className="font-semibold text-blue-900 mb-2">Excel Format Requirements:</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Required columns: <strong>Consultant Firm, Corporate Point of Contact, CPOC Email, Service/ Discipline</strong></li>
                    <li>• Optional column: <strong>Phone</strong></li>
                    <li>• HUB column: Mark with "Yes" to indicate HUB certification (case-insensitive)</li>
                    <li>• Region columns: Mark with "X" or any value to indicate coverage (ESC 1, ESC 2, etc.)</li>
                    <li>• All ESC regions and Higher Ed locations are supported</li>
                  </ul>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowImportModal(false);
                      setImportFile(null);
                      setImportPreview([]);
                      setImportStats({ total: 0, duplicates: 0, valid: 0, invalid: 0 });
                    }}
                    className="px-6 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={executeBulkImport}
                    disabled={operationLoading || importPreview.length === 0}
                    className="flex items-center px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4 mr-2 rotate-180" />
                    {operationLoading ? 'Importing...' : `Import ${importPreview.length} Consultants`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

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
                  
                  {/* HUB */}
                  <div>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingConsultant.hub || false}
                        onChange={(e) => setEditingConsultant(prev => ({ ...prev, hub: e.target.checked }))}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        HUB Certified
                      </span>
                    </label>
                  </div>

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
                      Phone Number <span className="text-gray-500 text-xs">(optional)</span>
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
                      {uniqueServices.map(service => (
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
                      {uniqueRegions.map(region => (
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
                    disabled={operationLoading}
                    className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    {operationLoading ? 'Deleting...' : 'Delete'}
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
                  
                  {/* HUB */}
                  <div>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newConsultant.hub}
                        onChange={(e) => setNewConsultant(prev => ({ ...prev, hub: e.target.checked }))}
                        className="w-4 h-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        HUB Certified
                      </span>
                    </label>
                  </div>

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
                      Phone Number <span className="text-gray-500 text-xs">(optional)</span>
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
                      {uniqueServices.map(service => (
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
                      {uniqueRegions.map(region => (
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
                  <button
                    onClick={() => startEditConsultant(consultant)}
                    className="p-2 rounded-full text-gray-300 group-hover:text-blue-500 hover:bg-blue-100 transition-all duration-200"
                    title="Edit consultant"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setConsultantToDelete(consultant);
                      setShowDeleteConfirm(true);
                    }}
                    className="p-2 rounded-full text-gray-300 group-hover:text-red-500 hover:bg-red-100 transition-all duration-200"
                    title="Delete consultant"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
                  </div>
                  {consultant.hub && (
                    <div className="mb-2">
                      <span className="inline-block bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded">
                        HUB Certified
                      </span>
                    </div>
                  )}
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
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Coverage Areas ({(consultant.regions || []).length}):</h4>
                  <div className="flex flex-wrap gap-1">
                    {(consultant.regions || []).slice(0, 4).map((region, idx) => (
                      <span key={idx} className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded border">
                        {region}
                      </span>
                    ))}
                    {(consultant.regions || []).length > 4 && (
                      <span className="inline-block bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded font-medium">
                        +{(consultant.regions || []).length - 4} more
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
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">HUB</th>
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
                          <button
                            onClick={() => startEditConsultant(consultant)}
                            className="p-1 rounded-full text-gray-400 hover:text-blue-500 hover:bg-blue-100 transition-colors"
                            title="Edit consultant"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setConsultantToDelete(consultant);
                              setShowDeleteConfirm(true);
                            }}
                            className="p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-100 transition-colors"
                            title="Delete consultant"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
                        {consultant.hub ? (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                            HUB
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{consultant.firm}</div>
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
                        <div className="text-sm text-gray-900">{(consultant.regions || []).length} regions</div>
                        <div className="text-xs text-gray-500">{(consultant.regions || []).slice(0, 3).join(', ')}{(consultant.regions || []).length > 3 && '...'}</div>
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
