import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, MapPin, Mail, Building, Users, ChevronDown, ChevronUp, Download, FileText, Heart } from 'lucide-react';
import * as XLSX from 'xlsx';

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
  
  const itemsPerPage = 20;

  useEffect(() => {
    loadSampleData();
  }, []);

  const loadSampleData = () => {
    const sampleData = [
      {
        id: 1,
        firm: "Abadi Architecture and Accessibility (HUB)",
        contact: "Marcela Rhoads",
        email: "marhoads@abadiaccess.com",
        service: "ADA Review",
        regions: ["ESC 1", "ESC 2", "ESC 3", "ESC 4 (H)", "ESC 5", "ESC 6", "ESC 7", "ESC 8", "ESC 9", "ESC 10 (D)", "ESC 11 (FTW)", "ESC 12 (W)", "ESC 13 (A)", "ESC 14", "ESC 15", "ESC 16", "ESC 17", "ESC 18", "ESC 19", "ESC 20 SA", "Austin Higher Ed", "Dallas Higher Ed", "Fort Worth Higher Ed", "Houston Higher Ed", "San Antonio Higher Ed"]
      },
      {
        id: 2,
        firm: "Able to Access, Inc",
        contact: "Kathy-Ann Riley",
        email: "kariley@able2access.com",
        service: "ADA Review",
        regions: ["ESC 1", "ESC 2", "ESC 3", "ESC 4 (H)", "ESC 5", "ESC 6", "ESC 7", "ESC 8", "ESC 9", "ESC 10 (D)", "ESC 11 (FTW)", "ESC 12 (W)", "ESC 13 (A)", "ESC 14", "ESC 15", "ESC 16", "ESC 17", "ESC 18", "ESC 19", "ESC 20 SA"]
      },
      {
        id: 3,
        firm: "TechArch Engineering Solutions",
        contact: "John Smith",
        email: "jsmith@techarch.com",
        service: "Structural",
        regions: ["ESC 4 (H)", "ESC 10 (D)", "ESC 11 (FTW)", "Houston Higher Ed", "Dallas Higher Ed"]
      },
      {
        id: 4,
        firm: "Green Energy Consultants",
        contact: "Sarah Johnson",
        email: "sjohnson@greenenergy.com",
        service: "MEP",
        regions: ["ESC 1", "ESC 2", "ESC 3", "ESC 20 SA", "Austin Higher Ed", "San Antonio Higher Ed"]
      },
      {
        id: 5,
        firm: "Civil Works Group",
        contact: "Michael Davis",
        email: "mdavis@civilworks.com",
        service: "Civil",
        regions: ["ESC 5", "ESC 6", "ESC 7", "ESC 8", "ESC 9", "Fort Worth Higher Ed"]
      },
      {
        id: 6,
        firm: "Roof Systems Specialists",
        contact: "Emily Chen",
        email: "echen@roofsystems.com",
        service: "Roof/Envelope",
        regions: ["ESC 12 (W)", "ESC 13 (A)", "ESC 14", "ESC 15", "Austin Higher Ed"]
      },
      {
        id: 7,
        firm: "Capital Planning Associates",
        contact: "David Wilson",
        email: "dwilson@capitalplan.com",
        service: "Capital Planning",
        regions: ["ESC 1", "ESC 4 (H)", "ESC 10 (D)", "ESC 20 SA", "Dallas Higher Ed", "Houston Higher Ed", "San Antonio Higher Ed"]
      },
      {
        id: 8,
        firm: "Performance Engineering Corp",
        contact: "Lisa Rodriguez",
        email: "lrodriguez@perfeng.com",
        service: "Performance Engineering",
        regions: ["ESC 2", "ESC 3", "ESC 11 (FTW)", "ESC 12 (W)", "Fort Worth Higher Ed", "Austin Higher Ed"]
      },
      {
        id: 9,
        firm: "Interior Design Specialists",
        contact: "Amanda Taylor",
        email: "ataylor@interiorspec.com",
        service: "Interior Design/Decorating",
        regions: ["ESC 13 (A)", "ESC 20 SA", "Austin Higher Ed", "San Antonio Higher Ed"]
      },
      {
        id: 10,
        firm: "Survey Solutions LLC",
        contact: "Robert Garcia",
        email: "rgarcia@surveysolve.com",
        service: "Survey",
        regions: ["ESC 1", "ESC 2", "ESC 3", "ESC 4 (H)", "ESC 5", "Houston Higher Ed"]
      }
    ];
    
    setConsultants(sampleData);
    setLoading(false);
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.name.endsWith('.xlsx')) {
      setLoading(true);
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          
          const worksheet = workbook.Sheets["ESC REGIONS (FILTERED)"];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          
          const headers = jsonData[2];
          const processedConsultants = [];
          
          for (let i = 3; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (row && row[0] && row[0].trim() !== '') {
              const consultant = {
                id: i,
                firm: row[0] || '',
                contact: row[1] || '',
                email: row[2] || '',
                service: row[3] || '',
                regions: []
              };
              
              for (let j = 4; j < headers.length && j < row.length; j++) {
                if (row[j] && (row[j].toString().toLowerCase() === 'yes' || row[j].toString().toLowerCase() === 'x')) {
                  consultant.regions.push(headers[j]);
                }
              }
              
              processedConsultants.push(consultant);
            }
          }
          
          setConsultants(processedConsultants);
          setLoading(false);
          alert(`Successfully loaded ${processedConsultants.length} consultants!`);
        } catch (error) {
          console.error('Error reading Excel file:', error);
          alert('Error reading Excel file. Please check the file format.');
          setLoading(false);
        }
      };
      
      reader.readAsArrayBuffer(file);
    } else {
      alert('Please select an Excel (.xlsx) file');
    }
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
      
      return matchesSearch && matchesService && matchesRegion;
    });
  }, [consultants, searchTerm, selectedService, selectedRegion]);

  const totalPages = Math.ceil(filteredConsultants.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedConsultants = filteredConsultants.slice(startIndex, startIndex + itemsPerPage);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedService('');
    setSelectedRegion('');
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
  };

  const exportData = () => {
    const dataToExport = filteredConsultants.map(consultant => ({
      'Firm': consultant.firm,
      'Contact': consultant.contact,
      'Email': consultant.email,
      'Service': consultant.service,
      'Regions': consultant.regions.join(', ')
    }));
    
    const csvContent = [
      Object.keys(dataToExport[0]).join(','),
      ...dataToExport.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'huckabee_consultants.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading SOQ Matrix data...</p>
          <p className="text-gray-500 text-sm mt-2">Processing data and building database...</p>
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
              HUCKABEE Consultant Partnership Program
            </h1>
            <p className="text-xl text-gray-600 mb-4">Active Consultants SOQ Interest Matrix</p>
            
            <div className="mb-4">
              <input
                type="file"
                accept=".xlsx"
                onChange={handleFileUpload}
                className="hidden"
                id="excel-upload"
              />
              <label
                htmlFor="excel-upload"
                className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 cursor-pointer transition-colors"
              >
                <FileText className="w-4 h-4 mr-2" />
                Upload Your Excel File
              </label>
              <p className="text-sm text-gray-500 mt-2">
                Currently showing sample data. Upload your SOQ Matrix Excel file to see all consultants.
              </p>
            </div>
            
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
              
              <button
                onClick={exportData}
                disabled={filteredConsultants.length === 0}
                className="flex items-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="border-t border-gray-200 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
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
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Showing <strong>{filteredConsultants.length}</strong> of <strong>{consultants.length}</strong> consultants
                  {(searchTerm || selectedService || selectedRegion) && (
                    <span className="ml-2 text-blue-600 font-medium">(filtered)</span>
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

        {view === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedConsultants.map((consultant) => (
              <div key={consultant.id} className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 p-6 border border-gray-100 relative group">
                <button
                  onClick={() => toggleFavorite(consultant.id)}
                  className={`absolute top-4 right-4 p-1 rounded-full ${favorites.has(consultant.id) ? 'text-red-500' : 'text-gray-300 group-hover:text-gray-500'}`}
                >
                  <Heart className={`w-5 h-5 ${favorites.has(consultant.id) ? 'fill-current' : ''}`} />
                </button>

                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 pr-8">{consultant.firm}</h3>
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
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Firm</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Regions</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedConsultants.map((consultant) => (
                    <tr key={consultant.id} className="hover:bg-gray-50">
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
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{consultant.regions.length} regions</div>
                        <div className="text-xs text-gray-500">{consultant.regions.slice(0, 3).join(', ')}{consultant.regions.length > 3 && '...'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <a href={`mailto:${consultant.email}`} className="text-sm text-blue-600 hover:underline">
                          {consultant.email}
                        </a>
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
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl font-medium">No consultants found</p>
              <p className="text-gray-400">Try adjusting your search terms or filters</p>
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