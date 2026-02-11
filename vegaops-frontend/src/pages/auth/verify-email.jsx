import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLeftPanel } from '../../components/AuthLeftPanel';
import { EnvelopeIcon, ExclamationTriangleIcon, CheckCircleIcon, ArrowPathIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import '../../styles/SignupModern.css';

export function VerifyEmail() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const { verifyEmail, resendVerification } = useAuth();

    const [email, setEmail] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);
    const [verified, setVerified] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [token, setToken] = useState('');

    useEffect(() => {
        const tokenParam = searchParams.get('token');
        const emailFromState = location.state?.email;

        if (emailFromState) {
            setEmail(emailFromState);
        }

        if (tokenParam) {
            setToken(tokenParam);
            handleVerifyEmail(tokenParam);
        }
    }, [searchParams, location]);

    const handleVerifyEmail = async (verificationToken) => {
        setVerifying(true);
        setMessage({ type: '', text: '' });

        try {
            const result = await verifyEmail(verificationToken);

            if (result.success) {
                setVerified(true);
                setMessage({
                    type: 'success',
                    text: 'Email verified successfully! Redirecting...',
                });
                setTimeout(() => {
                    navigate('/auth/sign-in');
                }, 3000);
            } else {
                setMessage({
                    type: 'error',
                    text: result.error || 'Verification failed. The link may be expired.',
                });
            }
        } catch (error) {
            setMessage({
                type: 'error',
                text: 'An unexpected error occurred.',
            });
        } finally {
            setVerifying(false);
        }
    };

    const handleResendVerification = async () => {
        if (!email) {
            setMessage({ type: 'error', text: 'Email is required.' });
            return;
        }

        setResending(true);
        setMessage({ type: '', text: '' });

        try {
            const result = await resendVerification(email);
            if (result.success) {
                setMessage({ type: 'success', text: 'Verification email sent!' });
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to resend.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An unexpected error occurred.' });
        } finally {
            setResending(false);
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
                                <h2>Email Verified!</h2>
                                <p className="signup-subtitle mt-2">
                                    Your email has been successfully verified. <br />
                                    Redirecting you to sign in shortly.
                                </p>
                                <button onClick={() => navigate('/auth/sign-in')} className="submit-btn mt-8">
                                    Go to Sign In
                                </button>
                            </>
                        ) : verifying ? (
                            <>
                                <div className="flex justify-center mb-6">
                                    <ArrowPathIcon className="h-20 w-20 text-vn-primary animate-spin" />
                                </div>
                                <h2>Verifying Email</h2>
                                <p className="signup-subtitle mt-2">
                                    Please wait while we confirm your activation link...
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="flex justify-center mb-6">
                                    <div className="p-5 bg-vn-primary/5 rounded-full border border-vn-primary/10">
                                        <EnvelopeIcon className="h-16 w-16 text-vn-primary" />
                                    </div>
                                </div>
                                <h2>Verify Your Email</h2>
                                <p className="signup-subtitle mt-2">
                                    {email ? `We've sent a confirmation link to ${email}` : "Please check your inbox to activate your account."}
                                </p>

                                {message.text && (
                                    <div className={`mt-4 mb-6 flex items-center gap-2 p-3 rounded-lg border text-sm ${message.type === 'error' ? 'bg-red-50 border-red-100 text-red-600' : 'bg-green-50 border-green-100 text-green-600'}`}>
                                        {message.type === 'error' ? <ExclamationTriangleIcon className="h-5 w-5" /> : <CheckCircleIcon className="h-5 w-5" />}
                                        <span>{message.text}</span>
                                    </div>
                                )}

                                <div className="mt-8 p-5 bg-slate-50 rounded-xl border border-slate-100 text-left">
                                    <p className="text-vn-text-muted text-sm leading-relaxed mb-4">
                                        Check your inbox and click the activation link to finish setting up your account.
                                        Link expires in 24 hours.
                                    </p>
                                    <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-slate-100 shadow-sm text-xs">
                                        <div className="bg-vn-primary/10 p-1.5 rounded">💡</div>
                                        <p className="text-slate-500 italic mt-1">If you don't see the email, check your spam or click resend below.</p>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-4 mt-8">
                                    {email && (
                                        <button
                                            onClick={handleResendVerification}
                                            disabled={resending}
                                            className="auth-link font-bold text-vn-primary hover:text-vn-primary-dark transition-all bg-transparent border-none p-0 flex items-center justify-center gap-2"
                                        >
                                            {resending ? <ArrowPathIcon className="h-4 w-4 animate-spin" /> : <ArrowPathIcon className="h-4 w-4" />}
                                            Resend Activation Email
                                        </button>
                                    )}
                                    <Link to="/auth/sign-in" className="submit-btn no-underline inline-flex items-center gap-2">
                                        <ArrowLeftIcon className="h-5 w-5" /> Back to Sign In
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}


export default VerifyEmail;
