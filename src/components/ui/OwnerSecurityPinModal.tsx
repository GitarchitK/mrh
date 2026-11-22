import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Lock, X, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { M3Button } from './M3Button';

interface OwnerSecurityPinModalProps {
  isOpen: boolean;
  actionTitle: string;
  actionDescription?: string;
  onClose: () => void;
  onAuthorized: () => void;
}

export const OwnerSecurityPinModal: React.FC<OwnerSecurityPinModalProps> = ({
  isOpen,
  actionTitle,
  actionDescription,
  onClose,
  onAuthorized,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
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
    if (finalPin.length !== 6) {
      setError('Please enter the 6-digit Owner Master PIN.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ success: boolean; authorized: boolean; error?: string }>(
        '/auth/elevate-owner',
        {
          method: 'POST',
          body: JSON.stringify({ securityPin: finalPin }),
        }
      );

      if (res.success && res.authorized) {
        onAuthorized();
        handleClear();
        onClose();
      } else {
        setError(res.error || 'Invalid Security PIN. Authorization denied.');
        setPin('');
      }
    } catch (err: any) {
      setError(err.message || 'Authorization failed.');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  const handleDigitWithAutoSubmit = (digit: string) => {
    if (pin.length < 5) {
      setPin((prev) => prev + digit);
      setError('');
    } else if (pin.length === 5) {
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
        className="w-full max-w-sm rounded-m3-xl bg-m3-surface-container-lowest p-6 shadow-m3-elevation-5 border border-m3-error/30"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-m3-outline-variant/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-m3-error-container text-m3-on-error-container flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-m3-on-surface">Owner Authorization</h3>
              <p className="text-xs text-m3-error font-medium">Restricted Operation</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container-high"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Details */}
        <div className="my-3 p-3 rounded-m3-md bg-m3-surface-container-low text-xs">
          <p className="font-semibold text-m3-on-surface">{actionTitle}</p>
          {actionDescription && (
            <p className="text-m3-on-surface-variant mt-1">{actionDescription}</p>
          )}
        </div>

        {/* 6-Digit PIN Indicators */}
        <div className="my-4 text-center">
          <p className="text-xs font-medium text-m3-on-surface-variant mb-3">Enter 6-Digit Owner Master PIN</p>
          <div className="flex items-center justify-center gap-2.5">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  pin.length > index
                    ? 'bg-m3-error scale-110 shadow-xs'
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
        <div className="grid grid-cols-3 gap-2 mb-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={loading}
              onClick={() => handleDigitWithAutoSubmit(digit)}
              className="h-11 rounded-m3-md bg-m3-surface-container text-lg font-semibold text-m3-on-surface hover:bg-m3-surface-container-high active:bg-m3-error-container active:text-m3-on-error-container transition-all"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={loading}
            onClick={handleClear}
            className="h-11 rounded-m3-md bg-m3-surface-container-low text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDigitWithAutoSubmit('0')}
            className="h-11 rounded-m3-md bg-m3-surface-container text-lg font-semibold text-m3-on-surface hover:bg-m3-surface-container-high active:bg-m3-error-container active:text-m3-on-error-container transition-all"
          >
            0
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleDelete}
            className="h-11 rounded-m3-md bg-m3-surface-container-low flex items-center justify-center text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container"
          >
            Del
          </button>
        </div>
      </motion.div>
    </div>
  );
};
