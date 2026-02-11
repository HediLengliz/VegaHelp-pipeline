import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardBody,
  Typography,
  Button,
  Input,
  Alert,
} from '@material-tailwind/react';
import {
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { authMfaService } from '@/services/mfaService';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';

// MFA Login Component - handles TOTP verification during login
export function MfaLogin({ tempToken, rememberMe, onCancel }) {
  const navigate = useNavigate();
  const { completeMfaLogin } = useAuth();
  
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (code.length < 6) {
      setError('Please enter a valid code');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await completeMfaLogin(tempToken, code, rememberMe);
      
      if (result.success) {
        toast.success(result.message || 'Login successful!');
        navigate('/dashboard/home');
      } else {
        setError(result.error || 'Invalid code. Please try again.');
        toast.error(result.error || 'Verification failed');
      }
    } catch (err) {
      const message = err.response?.data?.message || 'An error occurred. Please try again.';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md dark:bg-gray-800">
        <CardBody className="p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-4">
              <ShieldCheckIcon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <Typography variant="h4" className="mb-2 dark:text-white">
              Two-Factor Authentication
            </Typography>
            <Typography className="text-gray-600 dark:text-gray-400">
              Enter the 6-digit code from your authenticator app
            </Typography>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert 
              color="red" 
              className="mb-4 text-sm"
              icon={<ExclamationTriangleIcon className="w-5 h-5" />}
            >
              {error}
            </Alert>
          )}

          {/* Info Alert */}
          <Alert 
            color="blue" 
            className="mb-6 text-sm"
          >
            <Typography variant="small" className="font-medium">
              Can&apos;t access your authenticator?
            </Typography>
            <Typography variant="small" className="opacity-80">
              You can use one of your backup codes instead.
            </Typography>
          </Alert>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                type="text"
                inputMode="numeric"
                pattern="\d*"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="000000"
                className="text-center text-3xl tracking-[0.5em]"
                containerProps={{ className: 'h-16' }}
                labelProps={{ className: 'hidden' }}
                autoFocus
              />
              <Typography variant="small" className="text-center mt-2 text-gray-500">
                Enter 6-digit TOTP or 8-digit backup code
              </Typography>
            </div>

            <Button
              type="submit"
              color="blue"
              className="w-full"
              size="lg"
              loading={isLoading}
              disabled={code.length < 6}
            >
              {isLoading ? 'Verifying...' : 'Verify'}
              {!isLoading && <ArrowRightIcon className="w-4 h-4 ml-2 inline" />}
            </Button>
          </form>

          {/* Cancel */}
          <div className="mt-4 text-center">
            <Button
              variant="text"
              color="gray"
              size="sm"
              onClick={onCancel}
            >
              Back to Login
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

export default MfaLogin;
