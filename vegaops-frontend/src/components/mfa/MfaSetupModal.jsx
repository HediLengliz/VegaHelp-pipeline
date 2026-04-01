import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogHeader,
  DialogBody,
  Button,
  Typography,
  Input,
  Alert,
  Card,
  CardBody,
  IconButton,
} from '@material-tailwind/react';
import {
  ShieldCheckIcon,
  QrCodeIcon,
  KeyIcon,
  ClipboardIcon,
  ClipboardDocumentCheckIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  DevicePhoneMobileIcon,
} from '@heroicons/react/24/outline';
import { mfaService } from '@/services/mfaService';
import { toast } from 'react-hot-toast';

// MFA Setup Modal Component - guides users through TOTP setup
export function MfaSetupModal({ isOpen, onClose, onComplete }) {
  const [activeStep, setActiveStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [copiedField, setCopiedField] = useState(null);
  const [error, setError] = useState(null);

  const steps = [
    { title: 'Get Started', icon: DevicePhoneMobileIcon },
    { title: 'Scan QR Code', icon: QrCodeIcon },
    { title: 'Verify', icon: KeyIcon },
    { title: 'Backup Codes', icon: ShieldCheckIcon },
  ];

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setActiveStep(0);
      setSetupData(null);
      setVerificationCode('');
      setBackupCodes([]);
      setCopiedField(null);
      setError(null);
    }
  }, [isOpen]);

  // Initialize MFA setup
  const handleStartSetup = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await mfaService.setupMfa();
      setSetupData(response.data);
      setActiveStep(1);
    } catch (err) {
      setError('Failed to initialize MFA setup. Please try again.');
      toast.error('Failed to initialize MFA setup');
    } finally {
      setIsLoading(false);
    }
  };

  // Verify the TOTP code
  const handleVerifyCode = async () => {
    if (verificationCode.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await mfaService.verifyMfaSetup(verificationCode);
      setBackupCodes(response.data.backupCodes || []);
      setActiveStep(3);
      toast.success('MFA enabled successfully!');
      if (onComplete) onComplete(true);
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid verification code. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const COPY_FEEDBACK_DURATION_MS = 2000;

  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedField(null), COPY_FEEDBACK_DURATION_MS);
    } catch {
      toast.error('Failed to copy. Please copy manually.');
    }
  };

  // Download backup codes
  const handleDownloadBackupCodes = () => {
    const content = `VegaOps MFA Backup Codes
Generated: ${new Date().toLocaleString()}

Store these codes in a safe place. Each code can only be used once.

${backupCodes.join('\n')}

Instructions:
- Use these codes when you don't have access to your authenticator app
- Each code can only be used once
- Generate new codes if you run low
- Keep these codes as secure as your password
`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vegaops-backup-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Backup codes downloaded');
  };

  // Close and finish
  const handleFinish = () => {
    onClose();
  };

  // Render step content
  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-4">
                <ShieldCheckIcon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
              <Typography variant="h5" className="mb-2 dark:text-white">
                Secure Your Account
              </Typography>
              <Typography className="text-gray-600 dark:text-gray-400">
                Add an extra layer of security by enabling Two-Factor Authentication (2FA).
              </Typography>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <Typography variant="h6" className="mb-2 text-blue-800 dark:text-blue-200">
                What you&apos;ll need:
              </Typography>
              <ul className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
                <li className="flex items-center gap-2">
                  <CheckCircleIcon className="w-4 h-4" />
                  An authenticator app (Microsoft Authenticator, Google Authenticator, or Authy)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircleIcon className="w-4 h-4" />
                  About 2 minutes to complete setup
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircleIcon className="w-4 h-4" />
                  A safe place to store backup codes
                </li>
              </ul>
            </div>

            {error && (
              <Alert color="red" className="text-sm">
                {error}
              </Alert>
            )}

            <Button
              color="blue"
              className="w-full"
              onClick={handleStartSetup}
              loading={isLoading}
            >
              Start Setup
            </Button>
          </div>
        );

      case 1:
        return (
          <div className="space-y-4">
            <Typography className="text-gray-600 dark:text-gray-400 text-center">
              Scan this QR code with your authenticator app, or enter the manual key below.
            </Typography>

            {/* QR Code */}
            {setupData?.qrCodeImage && (
              <div className="flex justify-center">
                <Card className="p-4 dark:bg-gray-800">
                  <img
                    src={setupData.qrCodeImage}
                    alt="MFA QR Code"
                    className="w-48 h-48"
                  />
                </Card>
              </div>
            )}

            {/* Manual Entry */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
              <Typography variant="small" className="text-gray-500 dark:text-gray-400 mb-2">
                Can&apos;t scan? Enter this key manually:
              </Typography>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-white dark:bg-gray-700 px-3 py-2 rounded text-sm font-mono dark:text-white">
                  {setupData?.manualEntryKey}
                </code>
                <IconButton
                  variant="text"
                  size="sm"
                  onClick={() => handleCopy(setupData?.secret, 'secret')}
                >
                  {copiedField === 'secret' ? (
                    <ClipboardDocumentCheckIcon className="w-5 h-5 text-green-500" />
                  ) : (
                    <ClipboardIcon className="w-5 h-5" />
                  )}
                </IconButton>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outlined"
                color="gray"
                className="flex-1"
                onClick={() => setActiveStep(0)}
                disabled={isLoading}
              >
                <ArrowLeftIcon className="w-4 h-4 mr-1" />
                Back
              </Button>
              <Button
                color="blue"
                className="flex-1"
                onClick={() => setActiveStep(2)}
              >
                Continue
                <ArrowRightIcon className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="text-center">
              <Typography className="text-gray-600 dark:text-gray-400 mb-4">
                Enter the 6-digit code from your authenticator app to verify setup.
              </Typography>
            </div>

            <div className="flex justify-center">
              <Input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="text-center text-2xl tracking-widest w-40"
                containerProps={{ className: 'justify-center' }}
                labelProps={{ className: 'hidden' }}
              />
            </div>

            {error && (
              <Alert color="red" className="text-sm">
                <ExclamationTriangleIcon className="w-4 h-4 inline mr-1" />
                {error}
              </Alert>
            )}

            <div className="flex gap-3">
              <Button
                variant="outlined"
                color="gray"
                className="flex-1"
                onClick={() => setActiveStep(1)}
                disabled={isLoading}
              >
                <ArrowLeftIcon className="w-4 h-4 mr-1" />
                Back
              </Button>
              <Button
                color="blue"
                className="flex-1"
                onClick={handleVerifyCode}
                loading={isLoading}
                disabled={verificationCode.length !== 6}
              >
                Verify
                <CheckCircleIcon className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4">
                <CheckCircleIcon className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <Typography variant="h5" className="mb-2 text-green-700 dark:text-green-400">
                MFA Enabled!
              </Typography>
              <Typography className="text-gray-600 dark:text-gray-400">
                Save these backup codes in a safe place. They&apos;ll only be shown once.
              </Typography>
            </div>

            <Alert color="amber" className="text-sm">
              <ExclamationTriangleIcon className="w-4 h-4 inline mr-1" />
              Each backup code can only be used once. Generate new codes if you run low.
            </Alert>

            {/* Backup Codes */}
            <Card className="dark:bg-gray-800">
              <CardBody className="p-4">
                <div className="grid grid-cols-2 gap-2">
                  {backupCodes.map((code, index) => (
                    <code
                      key={index}
                      className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-center font-mono text-sm dark:text-white"
                    >
                      {code.slice(0, 4)}-{code.slice(4)}
                    </code>
                  ))}
                </div>
              </CardBody>
            </Card>

            <div className="flex gap-3">
              <Button
                variant="outlined"
                color="gray"
                className="flex-1"
                onClick={() => handleCopy(backupCodes.join('\n'), 'backupCodes')}
              >
                {copiedField === 'backupCodes' ? (
                  <>
                    <ClipboardDocumentCheckIcon className="w-4 h-4 mr-1" />
                    Copied!
                  </>
                ) : (
                  <>
                    <ClipboardIcon className="w-4 h-4 mr-1" />
                    Copy All
                  </>
                )}
              </Button>
              <Button
                variant="outlined"
                color="blue"
                className="flex-1"
                onClick={handleDownloadBackupCodes}
              >
                Download
              </Button>
            </div>

            <Button color="green" className="w-full" onClick={handleFinish}>
              Done
            </Button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} handler={onClose} size="md" className="bg-white dark:bg-gray-900">
      <DialogHeader className="flex flex-col items-start gap-3 pb-2">
        <Typography variant="h4" className="dark:text-white">
          Enable Two-Factor Authentication
        </Typography>
        {/* Lightweight step indicator */}
        <div className="flex items-center gap-2 w-full">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = activeStep === index;
            const isCompleted = activeStep > index;
            return (
              <div key={index} className="flex items-center gap-2 flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isCompleted ? 'bg-green-500 text-white' : isActive ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                {index < steps.length - 1 && (
                  <div className={`h-0.5 flex-1 rounded ${isCompleted ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'}`} />
                )}
              </div>
            );
          })}
        </div>
      </DialogHeader>
      <DialogBody className="pt-0">{renderStepContent()}</DialogBody>
    </Dialog>
  );
}

