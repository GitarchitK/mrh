import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, UserCheck, Delete, X, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { StaffUser } from '../../types';
import { M3Button } from './M3Button';

interface StaffPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: StaffUser) => void;
}

export const StaffPinModal: React.FC<StaffPinModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { currentUser, refreshUser } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDigit = (digit: string) => {
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
      setError('');
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    setPin('');
    setError('');
  };

  const handleSubmit = async (enteredPin?: string) => {
    const finalPin = enteredPin || pin;
    if (finalPin.length !== 4) {
      setError('Please enter a 4-digit PIN.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ success: boolean; user: StaffUser; token: string; error?: string }>(
        '/auth/pin-switch',
        {
          method: 'POST',
          body: JSON.stringify({ pin: finalPin }),
        }
      );

      if (res.success && res.user && res.token) {
        localStorage.setItem('mrh_auth_user', JSON.stringify(res.user));
        localStorage.setItem('mrh_auth_token', res.token);
        await refreshUser();
        if (onSuccess) onSuccess(res.user);
        handleClear();
        onClose();
      } else {
        setError(res.error || 'Invalid PIN. Please try again.');
        setPin('');
      }
    } catch (err: any) {
      setError(err.message || 'PIN verification failed.');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  // Auto-submit when 4th digit is clicked
  const handleDigitWithAutoSubmit = (digit: string) => {
    if (pin.length < 3) {
      setPin((prev) => prev + digit);
      setError('');
    } else if (pin.length === 3) {
      const fullPin = pin + digit;
      setPin(fullPin);
      handleSubmit(fullPin);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-sm rounded-m3-xl bg-m3-surface-container-lowest p-6 shadow-m3-elevation-4 border border-m3-outline-variant/40"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-m3-outline-variant/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-m3-primary-container text-m3-on-primary-container flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-m3-on-surface">Switch Counter Staff</h3>
              <p className="text-xs text-m3-on-surface-variant">Active: {currentUser?.displayName || 'Counter'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container-high"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PIN Indicators */}
        <div className="my-6 text-center">
          <p className="text-xs font-medium text-m3-on-surface-variant mb-3">Enter 4-Digit Staff PIN</p>
          <div className="flex items-center justify-center gap-3">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-150 ${
                  pin.length > index
                    ? 'bg-m3-primary scale-110 shadow-xs'
                    : 'bg-m3-surface-container-high border border-m3-outline-variant'
                }`}
              />
            ))}
          </div>

          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 text-xs text-m3-error flex items-center justify-center gap-1.5 font-medium"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </motion.p>
          )}
        </div>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={loading}
              onClick={() => handleDigitWithAutoSubmit(digit)}
              className="h-13 rounded-m3-lg bg-m3-surface-container text-xl font-semibold text-m3-on-surface hover:bg-m3-surface-container-high active:bg-m3-primary-container active:text-m3-on-primary-container transition-all"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={loading}
            onClick={handleClear}
            className="h-13 rounded-m3-lg bg-m3-surface-container-low text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDigitWithAutoSubmit('0')}
            className="h-13 rounded-m3-lg bg-m3-surface-container text-xl font-semibold text-m3-on-surface hover:bg-m3-surface-container-high active:bg-m3-primary-container active:text-m3-on-primary-container transition-all"
          >
            0
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleDelete}
            className="h-13 rounded-m3-lg bg-m3-surface-container-low flex items-center justify-center text-m3-on-surface-variant hover:bg-m3-surface-container active:bg-m3-error-container active:text-m3-on-error-container"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Helper Footer */}
        <div className="text-center text-[11px] text-m3-on-surface-variant bg-m3-surface-container-low rounded-m3-sm p-2">
          <span>PINs: Debasish (1234), Mrinmoy (2345), Subir (3456), Rahul (4567)</span>
        </div>
      </motion.div>
    </div>
  );
};
