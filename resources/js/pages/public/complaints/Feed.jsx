import React, { useState, useEffect } from 'react';
import ComplaintCard from './components/ComplaintCard';
import MapView from '../components/MapView';
import { LayoutGrid, Map as MapIcon, Filter, Layers, Flame, Hammer, TreePine, Zap, RefreshCw, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../../../services/api';

export default function Feed({
  complaints,
  selectedCategory,
  setSelectedCategory,
  searchQuery: externalSearchQuery = '',
  onSelectComplaint,
  onToggleSupport,
  supportedIds
}) {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'in_progress' | 'resolved'
  const [localSearch, setLocalSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  const searchQuery = externalSearchQuery || localSearch;

  // Reset page when search or category filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, statusFilter, localSearch, externalSearchQuery]);

  // Category Icon Resolver
  const getCategoryIcon = (id) => {
    switch (id) {
      case 'bencana-alam': return <Flame className="w-3.5 h-3.5 text-rose-500" />;
      case 'infrastruktur': return <Hammer className="w-3.5 h-3.5 text-amber-500" />;
      case 'lingkungan-hidup': return <TreePine className="w-3.5 h-3.5 text-emerald-500" />;
      case 'fasilitas-umum': return <Zap className="w-3.5 h-3.5 text-sky-500" />;
      default: return <Layers className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  // Filter complaints based on Category, Status, and Search Query
  const filteredComplaints = complaints.filter((item) => {
    const matchCategory = selectedCategory === 'all' || item.category.slug === selectedCategory;
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchSearch =
      searchQuery.trim() === '' ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.ticket_code.toLowerCase().includes(searchQuery.toLowerCase());

    return matchCategory && matchStatus && matchSearch;
  });

  const totalPages = Math.ceil(filteredComplaints.length / ITEMS_PER_PAGE) || 1;
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedComplaints = filteredComplaints.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    const el = document.getElementById('pantauan-masalah');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const [dbCategories, setDbCategories] = useState([]);

  // Tab kategori diambil dari Master Data Kategori (hanya yang aktif)
  useEffect(() => {
    let isMounted = true;
    api.getPublicCategories()
      .then((list) => {
        if (isMounted && Array.isArray(list)) setDbCategories(list);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const categories = [
    { id: 'all', name: 'Semua Laporan' },
    ...(dbCategories.length > 0
      ? dbCategories.map((c) => ({ id: c.slug, name: c.name }))
      : [
          { id: 'bencana-alam', name: 'Bencana & Darurat' },
          { id: 'infrastruktur', name: 'Jalan & Jembatan' },
          { id: 'lingkungan-hidup', name: 'Kebersihan & Lingkungan' },
          { id: 'fasilitas-umum', name: 'Fasilitas & Listrik' },
        ]),
  ];

  return (
    <section id="pantauan-masalah" className="py-8 sm:py-14">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Pantauan Masalah Publik
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 font-normal">
              Laporan terverifikasi warga lengkap dengan dokumentasi dan penanganan dinas.
            </p>
          </div>

          {/* Switch View Mode (Grid vs Map) */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start sm:self-auto shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Daftar</span>
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Peta</span>
            </button>
          </div>
        </div>

        {/* Filter Navigation Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/60 mb-6">
          
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-teal-700 text-white'
                      : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200/80'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Controls: Search in list & Status Tabs */}
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto w-full sm:w-auto">
            {/* Local Search Input */}
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Cari di daftar..."
                className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200/90 rounded-lg text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-500 shadow-2xs"
              />
            </div>

            {/* Status Segmented Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium text-slate-600 shrink-0">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'all' ? 'bg-white text-slate-900 font-bold shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setStatusFilter('in_progress')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'in_progress' ? 'bg-white text-amber-700 font-bold shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                Diproses
              </button>
              <button
                onClick={() => setStatusFilter('resolved')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'resolved' ? 'bg-white text-emerald-700 font-bold shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                Selesai
              </button>
            </div>
          </div>

        </div>

        {/* Dynamic Content: Grid or Map */}
        {viewMode === 'map' ? (
          <MapView
            complaints={filteredComplaints}
            onSelectComplaint={onSelectComplaint}
          />
        ) : (
          <div>
            {filteredComplaints.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200 p-8">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <Filter className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800">Tidak ada pengaduan yang cocok</h4>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  Coba atur ulang kata kunci pencarian atau ganti filter kategori yang dipilih.
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setStatusFilter('all');
                  }}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset Filter
                </button>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
                  {paginatedComplaints.map((item) => (
                    <ComplaintCard
                      key={item.id}
                      complaint={item}
                      onSelect={onSelectComplaint}
                      onToggleSupport={onToggleSupport}
                      isSupported={supportedIds.includes(item.id)}
                    />
                  ))}
                </div>

                {/* Pagination Controls without page reload */}
                {totalPages > 1 && (
                  <div className="mt-8 pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-slate-500 font-medium">
                      Menampilkan <span className="font-bold text-slate-800">{startIndex + 1}</span>-
                      <span className="font-bold text-slate-800">{Math.min(startIndex + ITEMS_PER_PAGE, filteredComplaints.length)}</span> dari{' '}
                      <span className="font-bold text-slate-800">{filteredComplaints.length}</span> laporan
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Previous Button */}
                      <button
                        type="button"
                        onClick={() => handlePageChange(validCurrentPage - 1)}
                        disabled={validCurrentPage === 1}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          validCurrentPage === 1
                            ? 'bg-slate-100/60 text-slate-400 border-slate-200/60 cursor-not-allowed'
                            : 'bg-white text-slate-700 hover:text-teal-700 hover:bg-slate-50 border-slate-200 shadow-2xs'
                        }`}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Sebelumnya</span>
                      </button>

                      {/* Page Numbers */}
                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => handlePageChange(pageNum)}
                            className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                              validCurrentPage === pageNum
                                ? 'bg-teal-600 text-white shadow-2xs'
                                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200/80'
                            }`}
                          >
                            {pageNum}
                          </button>
                        ))}
                      </div>

                      {/* Next Button */}
                      <button
                        type="button"
                        onClick={() => handlePageChange(validCurrentPage + 1)}
                        disabled={validCurrentPage === totalPages}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          validCurrentPage === totalPages
                            ? 'bg-slate-100/60 text-slate-400 border-slate-200/60 cursor-not-allowed'
                            : 'bg-white text-slate-700 hover:text-teal-700 hover:bg-slate-50 border-slate-200 shadow-2xs'
                        }`}
                      >
                        <span>Berikutnya</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>
    </section>
  );
}
