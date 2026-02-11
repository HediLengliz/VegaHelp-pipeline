import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLeftPanel } from '../../components/AuthLeftPanel';
import { EnvelopeIcon, ArrowLeftIcon, CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import '../../styles/SignupModern.css';

export function ForgotPassword() {
    const { forgotPassword } = useAuth();

    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const validateForm = () => {
        const newErrors = {};
        if (!email) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(email)) {
            newErrors.email = 'Email is invalid';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });
        if (!validateForm()) return;

        setLoading(true);
        try {
            const result = await forgotPassword(email);
            if (result.success) {
                setEmailSent(true);
                setMessage({ type: 'success', text: 'Reset link sent to your email.' });
            } else {
                setMessage({ type: 'error', text: result.error });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An unexpected error occurred.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modern-signup-container text-white">
            <AuthLeftPanel />

            <div className="right-panel">
                <div className="signup-form">
                    {!emailSent ? (
                        <>
                            <h2>Forgot Password?</h2>
                            <p className="signup-subtitle">Enter your email and we'll send you reset instructions.</p>

                            {message.text && (
                                <div className={`alert-${message.type} mb-6 flex items-center gap-2 p-3 rounded-lg border ${message.type === 'error' ? 'bg-red-50 border-red-200 text-red-600' : 'bg-green-50 border-green-200 text-green-600'}`}>
                                    {message.type === 'error' ? <ExclamationTriangleIcon className="h-5 w-5" /> : <CheckCircleIcon className="h-5 w-5" />}
                                    <span className="text-sm">{message.text}</span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                <div className="input-group">
                                    <label>Email Address</label>
                                    <div className="input-wrapper">
                                        <input
                                            type="email"
                                            placeholder="you@example.com"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className={errors.email ? 'input-error' : ''}
                                            required
                                        />
                                    </div>
                                    {errors.email && <span className="error-text">{errors.email}</span>}
                                </div>

                                <button type="submit" className="submit-btn" disabled={loading}>
                                    {loading ? <span className="animate-pulse">Sending...</span> : "Send Reset Instructions"}
                                </button>

                                <div className="form-footer">
                                    <Link to="/auth/sign-in" className="flex items-center justify-center gap-2">
                                        <ArrowLeftIcon className="h-4 w-4" /> Back to Sign In
                                    </Link>
                                </div>
                            </form>
                        </>
                    ) : (
                        <div className="text-center">
                            <div className="flex justify-center mb-6">
                                <div className="p-4 bg-green-50 rounded-full">
                                    <CheckCircleIcon className="h-16 w-16 text-green-500" />
                                </div>
                            </div>
                            <h2>Check Your Email</h2>
                            <p className="signup-subtitle mt-2">
                                We've sent password reset instructions to <br />
                                <strong className="text-vn-primary">{email}</strong>
                            </p>
                            <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-slate-100 italic text-sm text-vn-text-muted">
                                Please check your inbox and click the reset link.
                                The link will expire in 24 hours.
                            </div>

                            <Link to="/auth/sign-in" className="submit-btn mt-8 no-underline inline-flex">
                                <ArrowLeftIcon className="h-5 w-5" /> Back to Sign In
                            </Link>

                            <div className="form-footer mt-6">
                                Didn't receive the email? <button onClick={() => setEmailSent(false)} className="text-vn-primary-light font-bold hover:text-vn-primary transition-colors bg-transparent border-none p-0">Try again</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}


export default ForgotPassword;
