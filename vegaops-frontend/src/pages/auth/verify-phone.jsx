import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLeftPanel } from '../../components/AuthLeftPanel';
import { PhoneIcon, ExclamationTriangleIcon, CheckCircleIcon, ArrowPathIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import '../../styles/SignupModern.css';

export function VerifyPhone() {
    const navigate = useNavigate();
    const location = useLocation();
    const { verifyPhone, sendOtp } = useAuth();

    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [verifying, setVerifying] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [verified, setVerified] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [countdown, setCountdown] = useState(0);

    useEffect(() => {
        const phoneFromState = location.state?.phoneNumber;
        if (phoneFromState) {
            setPhoneNumber(phoneFromState);
            handleSendOtp(phoneFromState);
        }
    }, [location]);

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleSendOtp = async (phone = phoneNumber) => {
        if (!phone) {
            setMessage({ type: 'error', text: 'Phone number is required.' });
            return;
        }

        setSendingOtp(true);
        setMessage({ type: '', text: '' });

        try {
            const result = await sendOtp(phone);
            if (result.success) {
                setMessage({ type: 'success', text: 'OTP sent! Check your phone.' });
                setCountdown(60);
            } else {
                setMessage({ type: 'error', text: result.error });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to send OTP.' });
        } finally {
            setSendingOtp(false);
        }
    };

    const handleOtpChange = (index, value) => {
        if (value && !/^\d$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        if (value && index < 5) {
            document.getElementById(`otp-${index + 1}`)?.focus();
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            document.getElementById(`otp-${index - 1}`)?.focus();
        }
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        const otpCode = otp.join('');
        if (otpCode.length !== 6) {
            setMessage({ type: 'error', text: 'Enter 6-digit OTP.' });
            return;
        }

        setVerifying(true);
        try {
            const result = await verifyPhone(phoneNumber, otpCode);
            if (result.success) {
                setVerified(true);
                setTimeout(() => navigate('/dashboard/home'), 2000);
            } else {
                setMessage({ type: 'error', text: result.error });
                setOtp(['', '', '', '', '', '']);
                document.getElementById('otp-0')?.focus();
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Verification failed.' });
        } finally {
            setVerifying(false);
        }
    };

    return (
        <div className="modern-signup-container text-white">
            <AuthLeftPanel />

            <div className="right-panel">
                <div className="signup-form">
                    <div className="text-center">
                        {verified ? (
                            <>
                                <div className="flex justify-center mb-6">
                                    <CheckCircleIcon className="h-20 w-20 text-green-500" />
                                </div>
                                <h2>Phone Verified!</h2>
                                <p className="signup-subtitle mt-2">
                                    Success! Your account is now fully verified. <br />
                                    Redirecting to dashboard...
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="flex justify-center mb-6">
                                    <div className="p-5 bg-vn-primary/5 rounded-full">
                                        <PhoneIcon className="h-14 w-14 text-vn-primary" />
                                    </div>
                                </div>
                                <h2>Verify Phone</h2>
                                <p className="signup-subtitle mt-2">
                                    Enter the 6-digit code sent to <br />
                                    <strong>{phoneNumber || 'your phone'}</strong>
                                </p>

                                {message.text && (
                                    <div className={`mt-4 mb-6 flex items-center gap-2 p-3 rounded-lg border text-sm ${message.type === 'error' ? 'bg-red-50 border-red-100 text-red-600' : 'bg-green-50 border-green-100 text-green-600'}`}>
                                        {message.type === 'error' ? <ExclamationTriangleIcon className="h-5 w-5" /> : <CheckCircleIcon className="h-5 w-5" />}
                                        <span>{message.text}</span>
                                    </div>
                                )}

                                <form onSubmit={handleVerify}>
                                    <div className="flex gap-2 justify-center mb-8">
                                        {otp.map((digit, index) => (
                                            <input
                                                key={index}
                                                id={`otp-${index}`}
                                                type="text"
                                                maxLength="1"
                                                value={digit}
                                                onChange={(e) => handleOtpChange(index, e.target.value)}
                                                onKeyDown={(e) => handleKeyDown(index, e)}
                                                className="otp-input-field"
                                            />
                                        ))}
                                    </div>

                                    <button type="submit" className="submit-btn" disabled={verifying || otp.join('').length !== 6}>
                                        {verifying ? <span className="animate-pulse">Verifying...</span> : "Verify Phone Number"}
                                    </button>

                                    <div className="mt-6 flex flex-col gap-4">
                                        {countdown > 0 ? (
                                            <p className="text-xs text-vn-text-muted">Resend OTP in <span className="font-bold text-vn-primary">{countdown}s</span></p>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleSendOtp()}
                                                disabled={sendingOtp}
                                                className="auth-link font-bold text-vn-primary flex items-center justify-center gap-2 bg-transparent border-none p-0 mx-auto"
                                            >
                                                <ArrowPathIcon className="h-4 w-4" /> Resend OTP
                                            </button>
                                        )}

                                        <Link to="/auth/sign-in" className="flex items-center justify-center gap-2 text-vn-text-muted hover:text-vn-text-dark transition-colors text-sm font-medium">
                                            <ArrowLeftIcon className="h-4 w-4" /> Back to Sign In
                                        </Link>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default VerifyPhone;
