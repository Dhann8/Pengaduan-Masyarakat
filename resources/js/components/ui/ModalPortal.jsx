import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * ModalPortal: Mounts modals directly to document.body
 * This guarantees the backdrop overlay and blur effect cover the entire viewport,
 * including fixed sidebars, sticky headers, and all ancestor containers.
 */
export default function ModalPortal({ children, isOpen = true }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    // Kunci scroll body saat modal terbuka
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  if (!mounted || !isOpen || typeof document === 'undefined') {
    return null;
  }

  return createPortal(children, document.body);
}
