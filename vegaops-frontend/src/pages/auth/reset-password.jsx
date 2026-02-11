import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { authService } from '../../services/authService';
import { AuthLeftPanel } from '../../components/AuthLeftPanel';
import { EyeIcon, EyeSlashIcon, ExclamationTriangleIcon, CheckCircleIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import '../../styles/SignupModern.css';

export function ResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { resetPassword } = useAuth();

    const [token, setToken] = useState('');
    const [formData, setFormData] = useState({
        password: '',
        confirmPassword: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [passwordStrength, setPasswordStrength] = useState(0);
    const [resetSuccess, setResetSuccess] = useState(false);
    const [isCapsLockOn, setIsCapsLockOn] = useState(false);

    useEffect(() => {
        const tokenParam = searchParams.get('token');
        if (tokenParam) {
            setToken(tokenParam);
            // Validate token on mount
            const validateMsg = async () => {
                try {
                    await authService.validateResetToken(tokenParam);
                } catch (error) {
                    setMessage({
                        type: 'error',
                        text: 'Invalid or expired reset token. Please request a new password reset.',
                    });
                    setToken(''); // Disable form
                }
            };
            validateMsg();
        } else {
            setMessage({
                type: 'error',
                text: 'Invalid reset token. Request a new password reset.',
            });
        }
    }, [searchParams]);

    const calculateStrength = (pass) => {
        let score = 0;
        if (pass.length > 7) score++;
        if (/[A-Z]/.test(pass)) score++;
        if (/[0-9]/.test(pass)) score++;
        if (/[^A-Za-z0-9]/.test(pass)) score++;
        setPasswordStrength(score);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (name === 'password') calculateStrength(value);
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleKeyUp = (e) => {
        setIsCapsLockOn(e.getModifierState('CapsLock'));
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.password) newErrors.password = 'Password is required';
        else if (formData.password.length < 8) newErrors.password = 'Min 8 characters';
        if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!token) {
            setMessage({ type: 'error', text: 'Invalid token.' });
            return;
        }
        if (!validateForm()) return;

        setLoading(true);
        try {
            const result = await resetPassword(token, formData.password);
            if (result.success) {
                setResetSuccess(true);
                setMessage({ type: 'success', text: 'Password reset successful!' });
                setTimeout(() => navigate('/auth/sign-in'), 2000);
            } else {
                setMessage({ type: 'error', text: result.error });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An unexpected error occurred.' });
        } finally {
            setLoading(false);
        }
    };

    const getStrengthLabel = () => {
        switch (passwordStrength) {
            case 1: return "Weak";
            case 2: return "Fair";
            case 3: return "Good";
            case 4: return "Strong";
            default: return "";
        }
    };

    return (
        <div className="modern-signup-container text-white">
            <AuthLeftPanel />

            <div className="right-panel">
                <div className="signup-form">
                    <div className="text-center">
                        {resetSuccess ? (
                            <>
                                <div className="flex justify-center mb-6">
                                    <CheckCircleIcon className="h-20 w-20 text-green-500" />
                                </div>
                                <h2>Success!</h2>
                                <p className="signup-subtitle mt-2">
                                    Your password has been reset. <br />
                                    Redirecting you to sign in...
                                </p>
                            </>
                        ) : (
                            <>
                                <h2 className="text-left">Reset Password</h2>
                                <p className="signup-subtitle mt-2 text-left">Set a strong new password for your account.</p>

                                {message.text && (
                                    <div className={`mt-4 mb-6 flex items-center gap-2 p-3 rounded-lg border text-sm ${message.type === 'error' ? 'bg-red-50 border-red-100 text-red-600' : 'bg-green-50 border-green-100 text-green-600'}`}>
                                        {message.type === 'error' ? <ExclamationTriangleIcon className="h-5 w-5" /> : <CheckCircleIcon className="h-5 w-5" />}
                                        <span>{message.text}</span>
                                    </div>
                                )}

                                {!token && !message.text && (
                                    <div className="alert-error p-4 rounded-xl border border-red-200 bg-red-50 text-red-600 text-sm mb-6 flex items-start gap-3">
                                        <ExclamationTriangleIcon className="h-5 w-5 mt-0.5" />
                                        <p className="text-left font-medium">Invalid or expired reset link. Please request a new one.</p>
                                    </div>
                                )}

                                {token && (
                                    <form onSubmit={handleSubmit} className="text-left">
                                        <div className="input-group">
                                            <label>New Password</label>
                                            <div className="input-wrapper">
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    name="password" placeholder="••••••••"
                                                    value={formData.password} onChange={handleChange}
                                                    onKeyUp={handleKeyUp}
                                                    className={errors.password ? 'input-error' : ''}
                                                    required
                                                />
                                                <div className={`caps-lock-warning ${isCapsLockOn ? 'visible' : ''}`}>
                                                    <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                                                </div>
                                                <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
                                                    {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                                                </button>
                                            </div>
                                            <div className="strength-meter">
                                                {[1, 2, 3, 4].map(level => (
                                                    <div key={level} className={`strength-bar ${passwordStrength >= level ? 'active' : ''}`} data-level={passwordStrength} />
                                                ))}
                                            </div>
                                            <span className="strength-text">{getStrengthLabel()}</span>
                                            {errors.password && <span className="error-text">{errors.password}</span>}
                                        </div>

                                        <div className="input-group">
                                            <label>Confirm Password</label>
                                            <div className="input-wrapper">
                                                <input
                                                    type={showConfirmPassword ? "text" : "password"}
                                                    name="confirmPassword" placeholder="••••••••"
                                                    value={formData.confirmPassword} onChange={handleChange}
                                                    className={errors.confirmPassword ? 'input-error' : ''} required
                                                />
                                                <button type="button" className="password-toggle" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                                                    {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                                                </button>
                                            </div>
                                            {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
                                        </div>

                                        <button type="submit" className="submit-btn" disabled={loading}>
                                            {loading ? <span className="animate-pulse">Updating...</span> : "Reset Password"}
                                        </button>

                                        <div className="form-footer mt-6">
                                            <Link to="/auth/sign-in" className="flex items-center justify-center gap-2 text-vn-text-muted hover:text-vn-text-dark transition-colors font-medium">
                                                <ArrowLeftIcon className="h-4 w-4" /> Back to Sign In
                                            </Link>
                                        </div>
                                    </form>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ResetPassword;
