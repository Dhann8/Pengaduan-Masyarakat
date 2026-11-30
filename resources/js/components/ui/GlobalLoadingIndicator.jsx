import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck } from 'lucide-react';
import { subscribeLoading } from '../../utils/loadingBus';

const OVERLAY_SHOW_DELAY_MS = 100;
const OVERLAY_MIN_VISIBLE_MS = 320;
const TOPBAR_MIN_VISIBLE_MS = 220;

/**
 * GlobalLoadingIndicator
 * Indikator animasi loading production-grade untuk seluruh aplikasi SIPEMAS:
 * 1. Top Progress Bar (non-blocking) untuk seluruh proses GET / muat data.
 * 2. Processing Overlay (dual-ring spinner + status kontekstual) untuk proses
 *    mutasi data (POST/PUT/PATCH/DELETE), dilengkapi anti-flicker delay & min-duration.
 */
export default function GlobalLoadingIndicator() {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState({
    isFetching: false,
    isProcessing: false,
    label: 'Memproses data...'
  });

  const [showTopBar, setShowTopBar] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [displayLabel, setDisplayLabel] = useState('Memproses data...');

  const topBarShownAtRef = useRef(0);
  const overlayShownAtRef = useRef(0);
  const showOverlayTimerRef = useRef(null);
  const hideOverlayTimerRef = useRef(null);
  const hideTopBarTimerRef = useRef(null);

  useEffect(() => {
    setMounted(true);
    return subscribeLoading((snapshot) => {
      setState(snapshot);
      if (snapshot.label) {
        setDisplayLabel(snapshot.label);
      }
    });
  }, []);

  // Kelola Top Progress Bar (anti-flicker minimum visible time)
  useEffect(() => {
    if (hideTopBarTimerRef.current) {
      clearTimeout(hideTopBarTimerRef.current);
      hideTopBarTimerRef.current = null;
    }

    if (state.isFetching) {
      if (!showTopBar) {
        topBarShownAtRef.current = Date.now();
        setShowTopBar(true);
      }
    } else if (showTopBar) {
      const elapsed = Date.now() - topBarShownAtRef.current;
      const remaining = Math.max(0, TOPBAR_MIN_VISIBLE_MS - elapsed);
      hideTopBarTimerRef.current = setTimeout(() => {
        setShowTopBar(false);
      }, remaining);
    }

    return () => {
      if (hideTopBarTimerRef.current) {
        clearTimeout(hideTopBarTimerRef.current);
      }
    };
  }, [state.isFetching, showTopBar]);

  // Kelola Processing Overlay (delay saat mulai + minimum visible saat tampil)
  useEffect(() => {
    if (showOverlayTimerRef.current) {
      clearTimeout(showOverlayTimerRef.current);
      showOverlayTimerRef.current = null;
    }
    if (hideOverlayTimerRef.current) {
      clearTimeout(hideOverlayTimerRef.current);
      hideOverlayTimerRef.current = null;
    }

    if (state.isProcessing) {
      if (!showOverlay) {
        showOverlayTimerRef.current = setTimeout(() => {
          overlayShownAtRef.current = Date.now();
          setShowOverlay(true);
        }, OVERLAY_SHOW_DELAY_MS);
      }
    } else if (showOverlay) {
      const elapsed = Date.now() - overlayShownAtRef.current;
      const remaining = Math.max(0, OVERLAY_MIN_VISIBLE_MS - elapsed);
      hideOverlayTimerRef.current = setTimeout(() => {
        setShowOverlay(false);
      }, remaining);
    }

    return () => {
      if (showOverlayTimerRef.current) clearTimeout(showOverlayTimerRef.current);
      if (hideOverlayTimerRef.current) clearTimeout(hideOverlayTimerRef.current);
    };
  }, [state.isProcessing, showOverlay]);

  if (!mounted || typeof document === 'undefined' || (!showTopBar && !showOverlay)) {
    return null;
  }

  return createPortal(
    <>
      {/* 1. TOP INDETERMINATE PROGRESS BAR (NON-BLOCKING) */}
      {showTopBar && (
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-[11000] h-[3px] bg-teal-500/15 dark:bg-emerald-500/15 overflow-hidden pointer-events-none"
        >
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-teal-500 via-emerald-400 to-sky-500 dark:from-[#00c984] dark:via-[#00f59b] dark:to-[#38efaa] shadow-[0_0_12px_rgba(16,185,129,0.7)] loading-top-bar" />
        </div>
      )}

      {/* 2. PRODUCTION DATA PROCESSING OVERLAY (SAAT MUTASI / PROSES DATA) */}
      {showOverlay && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="fixed inset-0 z-[10900] bg-slate-950/35 dark:bg-black/60 backdrop-blur-[3px] flex items-center justify-center p-4 modal-backdrop-enter"
        >
          <div className="w-full max-w-xs bg-white/95 dark:bg-gray-900/95 border border-slate-200/90 dark:border-gray-800 rounded-3xl shadow-2xl ring-1 ring-black/5 dark:ring-white/5 px-7 py-6 flex flex-col items-center text-center gap-4 modal-panel-enter">
            {/* Dual-Ring Orbital Spinner + Core Brand Icon */}
            <div className="relative w-16 h-16 flex items-center justify-center">
              {/* Soft Pulse Halo */}
              <div className="absolute inset-0 rounded-full bg-teal-500/15 dark:bg-emerald-400/15 blur-md loading-halo" />

              {/* Outer Clockwise Ring */}
              <svg
                viewBox="0 0 64 64"
                className="absolute inset-0 w-16 h-16 loading-orbit-cw"
                aria-hidden="true"
              >
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-slate-200/70 dark:text-gray-800"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="62 120"
                  className="text-teal-600 dark:text-[#00f59b]"
                />
              </svg>

              {/* Inner Counter-Clockwise Ring */}
              <svg
                viewBox="0 0 64 64"
                className="absolute inset-2 w-12 h-12 loading-orbit-ccw"
                aria-hidden="true"
              >
                <circle
                  cx="32"
                  cy="32"
                  r="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="36 120"
                  className="text-sky-500/80 dark:text-emerald-300/80"
                />
              </svg>

              {/* Core Emblem */}
              <div className="relative w-8 h-8 rounded-xl bg-teal-50 dark:bg-emerald-950/80 border border-teal-200/80 dark:border-emerald-700/60 text-teal-700 dark:text-[#00f59b] flex items-center justify-center shadow-2xs">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>

            {/* Text & Subtext */}
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                {displayLabel}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-gray-400 leading-relaxed">
                Mohon tunggu sebentar, sedang menyinkronkan data dengan server.
              </p>
            </div>

            {/* Mini Shimmer Progress Track */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-gray-800 overflow-hidden">
              <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-teal-500 via-emerald-400 to-sky-500 dark:from-[#00c984] dark:via-[#00f59b] dark:to-[#38efaa] loading-top-bar" />
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
