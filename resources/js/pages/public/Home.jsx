import React, { useState } from 'react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import AlertBanner from '../../components/ui/AlertBanner';
import Hero from './components/Hero';
import StatsSection from './components/StatsSection';
import Feed from './complaints/Feed';
import HowItWorks from './components/HowItWorks';
import EmergencyHotlines from './components/EmergencyHotlines';
import CreateComplaintModal from './complaints/components/CreateComplaintModal';
import TrackTicketModal from '../../components/ui/TrackTicketModal';
import ComplaintDetailModal from '../../components/ui/ComplaintDetailModal';
import CitizenAuthModal from '../../components/ui/CitizenAuthModal';
import { api, CITIZEN_TOKEN_KEY, CITIZEN_USER_KEY } from '../../services/api';

function readStoredCitizenUser() {
  if (typeof window === 'undefined') return null;
  try {
    const storedUser = localStorage.getItem(CITIZEN_USER_KEY);
    return storedUser && localStorage.getItem(CITIZEN_TOKEN_KEY) ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
}

export default function Home({
  complaints,
  setComplaints,
  stats,
  setStats,
  navigateToAdmin,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [supportedIds, setSupportedIds] = useState([]);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [initialTrackCode, setInitialTrackCode] = useState('');
  const [detailModalComplaint, setDetailModalComplaint] = useState(null);

  // Akun warga: wajib login sebelum membuat pengaduan
  const [citizenUser, setCitizenUser] = useState(readStoredCitizenUser);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleOpenCreateModal = () => {
    if (citizenUser) {
      setIsCreateModalOpen(true);
    } else {
      setIsAuthModalOpen(true);
    }
  };

  const handleCitizenAuthenticated = (user, token) => {
    localStorage.setItem(CITIZEN_USER_KEY, JSON.stringify(user));
    localStorage.setItem(CITIZEN_TOKEN_KEY, token);
    setCitizenUser(user);
    setIsAuthModalOpen(false);
    setIsCreateModalOpen(true);
  };

  const clearCitizenSession = () => {
    localStorage.removeItem(CITIZEN_USER_KEY);
    localStorage.removeItem(CITIZEN_TOKEN_KEY);
    setCitizenUser(null);
  };

  const handleCitizenLogout = async () => {
    try {
      await api.logoutCitizen();
    } catch {
      // Token mungkin sudah kedaluwarsa; sesi lokal tetap dibersihkan.
    }
    clearCitizenSession();
  };

  // Dipanggil saat API menolak token (401) ketika mengirim aduan
  const handleCitizenSessionExpired = () => {
    clearCitizenSession();
    setIsCreateModalOpen(false);
    setIsAuthModalOpen(true);
  };

  // Handle open tracking modal with specific code
  const handleOpenTrackWithCode = (code = '') => {
    setInitialTrackCode(code);
    setIsTrackModalOpen(true);
  };

  // Active Disaster Alert for header banner
  const activeAlert = complaints.find((c) => c.is_emergency && c.status !== 'resolved') || complaints[0];

  // Scroll smoothly to section
  const handleScrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Add new complaint from modal
  const handleAddComplaint = (newComplaint) => {
    setComplaints([newComplaint, ...complaints]);
    setStats?.((prev) => ({
      ...prev,
      total: prev.total + 1,
      in_progress: prev.in_progress + 1,
      disaster_cases: newComplaint.category.is_disaster ? prev.disaster_cases + 1 : prev.disaster_cases,
    }));
  };

  // Toggle citizen support ("Saya Terdampak")
  const handleToggleSupport = (complaintId) => {
    const isAlreadySupported = supportedIds.includes(complaintId);
    setSupportedIds((prev) =>
      isAlreadySupported ? prev.filter((id) => id !== complaintId) : [...prev, complaintId]
    );

    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id === complaintId) {
          return {
            ...c,
            support_count: isAlreadySupported ? c.support_count - 1 : c.support_count + 1,
          };
        }
        return c;
      })
    );

    if (detailModalComplaint && detailModalComplaint.id === complaintId) {
      setDetailModalComplaint((prev) => ({
        ...prev,
        support_count: isAlreadySupported ? prev.support_count - 1 : prev.support_count + 1,
      }));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70 text-slate-800">
      {/* Top Navbar */}
      <Navbar
        onOpenCreateModal={handleOpenCreateModal}
        onOpenTrackModal={() => handleOpenTrackWithCode('')}
        onScrollToSection={handleScrollToSection}
        onOpenAdmin={navigateToAdmin}
        citizenUser={citizenUser}
        onOpenCitizenAuth={() => setIsAuthModalOpen(true)}
        onCitizenLogout={handleCitizenLogout}
      />

      {/* Disaster Alert Banner */}
      <AlertBanner
        activeAlert={activeAlert}
        onSelectComplaint={(complaint) => setDetailModalComplaint(complaint)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Hero Section with Ticket Code Tracker */}
        <Hero
          onOpenCreateModal={handleOpenCreateModal}
          onTrackTicket={handleOpenTrackWithCode}
        />

        {/* Live Metrics Statistics */}
        <StatsSection stats={stats} />

        {/* Public Complaints & Disaster Monitor Feed */}
        <Feed
          complaints={complaints}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onSelectComplaint={(complaint) => setDetailModalComplaint(complaint)}
          onToggleSupport={handleToggleSupport}
          supportedIds={supportedIds}
        />

        {/* 4-Step Mechanism & How It Works */}
        <HowItWorks onOpenCreateModal={handleOpenCreateModal} />

        {/* Emergency Contacts & Rescue Hotlines */}
        <EmergencyHotlines />
      </main>

      {/* Footer */}
      <Footer
        onScrollToSection={handleScrollToSection}
        onOpenCreateModal={handleOpenCreateModal}
        onOpenTrackModal={() => handleOpenTrackWithCode('')}
      />

      {/* Modals */}
      <CitizenAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthenticated={handleCitizenAuthenticated}
      />

      <CreateComplaintModal
        isOpen={isCreateModalOpen && !!citizenUser}
        onClose={() => setIsCreateModalOpen(false)}
        onAddComplaint={handleAddComplaint}
        citizenUser={citizenUser}
        onSessionExpired={handleCitizenSessionExpired}
      />

      <TrackTicketModal
        isOpen={isTrackModalOpen}
        onClose={() => {
          setIsTrackModalOpen(false);
          setInitialTrackCode('');
        }}
        complaints={complaints}
        initialCode={initialTrackCode}
        onSelectComplaint={(complaint) => setDetailModalComplaint(complaint)}
      />

      <ComplaintDetailModal
        complaint={detailModalComplaint}
        onClose={() => setDetailModalComplaint(null)}
        onToggleSupport={handleToggleSupport}
        isSupported={detailModalComplaint ? supportedIds.includes(detailModalComplaint.id) : false}
      />
    </div>
  );
}
