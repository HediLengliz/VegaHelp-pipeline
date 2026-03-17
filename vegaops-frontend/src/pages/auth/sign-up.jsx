import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLeftPanel } from '../../components/AuthLeftPanel';
import { EyeIcon, EyeSlashIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useGoogleLogin } from '@react-oauth/google';
import { useMsal } from '@azure/msal-react';
import { loginRequest } from "../../config/msalConfig";
import { toast } from 'react-hot-toast';
import '../../styles/SignupModern.css';

// Safe MSAL hook — useMsal() throws if MsalProvider isn't in the tree
const useMsalSafe = () => {
  try {
    return useMsal();
  } catch {
    return { instance: null, accounts: [] };
  }
};

const countryCodes = [
  { code: '+216', country: 'Tunisia', flag: '🇹🇳' },
  { code: '+1', country: 'United States', flag: '🇺🇸' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
  { code: '+33', country: 'France', flag: '🇫🇷' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
  { code: '+39', country: 'Italy', flag: '🇮🇹' },
  { code: '+34', country: 'Spain', flag: '🇪🇸' },
  { code: '+31', country: 'Netherlands', flag: '🇳🇱' },
  { code: '+32', country: 'Belgium', flag: '🇧🇪' },
  { code: '+41', country: 'Switzerland', flag: '🇨🇭' },
  { code: '+46', country: 'Sweden', flag: '🇸🇪' },
  { code: '+47', country: 'Norway', flag: '🇳🇴' },
  { code: '+45', country: 'Denmark', flag: '🇩🇰' },
  { code: '+353', country: 'Ireland', flag: '🇮🇪' },
  { code: '+351', country: 'Portugal', flag: '🇵🇹' },
  { code: '+30', country: 'Greece', flag: '🇬🇷' },
  { code: '+213', country: 'Algeria', flag: '🇩🇿' },
  { code: '+212', country: 'Morocco', flag: '🇲🇦' },
  { code: '+20', country: 'Egypt', flag: '🇪🇬' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+966', country: 'Saudi Arabia', flag: '🇸🇦' },
  { code: '+974', country: 'Qatar', flag: '🇶🇦' },
  { code: '+965', country: 'Kuwait', flag: '🇰🇼' },
  { code: '+90', country: 'Turkey', flag: '🇹🇷' },
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+86', country: 'China', flag: '🇨🇳' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+64', country: 'New Zealand', flag: '🇳🇿' },
  { code: '+55', country: 'Brazil', flag: '🇧🇷' },
  { code: '+54', country: 'Argentina', flag: '🇦🇷' },
  { code: '+52', country: 'Mexico', flag: '🇲🇽' },
  { code: '+234', country: 'Nigeria', flag: '🇳🇬' },
  { code: '+27', country: 'South Africa', flag: '🇿🇦' },
];

export default function SignUp() {
  const navigate = useNavigate();
  const { register, socialLogin } = useAuth();
  const { instance } = useMsalSafe();

  const [formData, setFormData] = useState({
    username: '',
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: ''
  });

  const [selectedCountry, setSelectedCountry] = useState(countryCodes[0]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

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

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'CapsLock') {
        setIsCapsLockOn(prev => !prev);
      } else {
        setIsCapsLockOn(e.getModifierState('CapsLock'));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.username.trim()) newErrors.username = 'Username is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';
    if (formData.password.length < 8) newErrors.password = 'Min 8 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const fullPhone = `${selectedCountry.code}${formData.phoneNumber}`;
      const result = await register({ ...formData, phoneNumber: fullPhone });
      if (result.success) {
        navigate('/auth/pending-approval');
      } else {
        setErrors({ submit: result.error || 'Registration failed' });
      }
    } catch (error) {
      setErrors({ submit: error.response?.data?.message || 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };

  const googleHandle = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      try {
        const result = await socialLogin('GOOGLE', tokenResponse.access_token);
        if (result.success) {
          toast.success('Successfully registered/logged in with Google!');
          navigate('/dashboard/home');
        } else {
          setErrors({ submit: result.error || 'Google signup failed' });
          toast.error(result.error || 'Google signup failed');
        }
      } catch (err) {
        toast.error('An error occurred during Google signup');
      } finally {
        setLoading(false);
      }
    },
    onError: () => toast.error('Google Signup Failed'),
  });

  const handleSocialAction = async (provider) => {
    if (provider === 'google') {
      googleHandle();
      return;
    }

    if (provider === 'microsoft') {
      if (!instance) {
        toast.error('Microsoft login is not available in this environment. Please use Google or email registration.');
        return;
      }
      setLoading(true);
      try {
        const loginResponse = await instance.loginPopup(loginRequest);
        const result = await socialLogin('MICROSOFT', loginResponse.accessToken);

        if (result.success) {
          toast.success('Successfully registered/logged in with Microsoft!');
          navigate('/dashboard/home');
        } else {
          setErrors({ submit: result.error || 'Microsoft signup failed' });
          toast.error(result.error || 'Microsoft signup failed');
        }
      } catch (err) {
        console.error("Microsoft signup error:", err);
        if (err.errorCode === "user_cancelled" || err.errorMessage?.includes("user_cancelled")) {
          // User closed the popup
        } else if (err.errorMessage?.includes("AADSTS700016")) {
          toast.error('Microsoft login is not configured for your organization. Please contact your administrator.');
        } else if (err.name === "BrowserAuthError") {
          toast.error('Microsoft signup was interrupted. Please try again.');
        } else {
          toast.error('An error occurred during Microsoft signup');
        }
      } finally {
        setLoading(false);
      }
      return;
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
          <h2>Create Account</h2>
          <p className="signup-subtitle">Enter your details and join the VegaOps ecosystem.</p>

          {errors.submit && <div className="alert-error">{errors.submit}</div>}

          <form onSubmit={handleSubmit}>
            <div className="flex gap-4 mb-2">
              <div className="input-group flex-1">
                <label>First Name</label>
                <input
                  type="text" name="firstName" placeholder="John"
                  value={formData.firstName} onChange={handleChange} required
                />
              </div>
              <div className="input-group flex-1">
                <label>Last Name</label>
                <input
                  type="text" name="lastName" placeholder="Doe"
                  value={formData.lastName} onChange={handleChange} required
                />
              </div>
            </div>

            <div className="input-group">
              <label>Username</label>
              <input
                type="text" name="username" placeholder="johndoe"
                value={formData.username} onChange={handleChange}
                className={errors.username ? 'input-error' : ''} required
              />
              {errors.username && <span className="error-text">{errors.username}</span>}
            </div>

            <div className="input-group">
              <label>Email Address</label>
              <input
                type="email" name="email" placeholder="john@example.com"
                value={formData.email} onChange={handleChange}
                className={errors.email ? 'input-error' : ''} required
              />
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="input-group">
              <label>Phone Number</label>
              <div className="flex gap-3">
                <div style={{ width: '120px' }}>
                  <select
                    value={selectedCountry.code}
                    onChange={(e) => setSelectedCountry(countryCodes.find(c => c.code === e.target.value))}
                  >
                    {countryCodes.map(c => (
                      <option key={`${c.country}-${c.code}`} value={c.code}>{c.flag} {c.code}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <input
                    type="tel" name="phoneNumber" placeholder="123 456 78"
                    value={formData.phoneNumber} onChange={handleChange} required
                  />
                </div>
              </div>
            </div>

            <div className="input-group">
              <label>Password</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className={errors.password ? 'input-error' : ''}
                  required
                />
                <div className={`caps-lock-warning ${isCapsLockOn ? 'visible' : ''}`}>
                  <ExclamationTriangleIcon className="h-4 w-4" /> Caps
                </div>
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>
              <div className="strength-meter">
                {[1, 2, 3, 4].map(level => (
                  <div
                    key={level}
                    className={`strength-bar ${passwordStrength >= level ? 'active' : ''}`}
                    data-level={passwordStrength}
                  />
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
                  name="confirmPassword"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={errors.confirmPassword ? 'input-error' : ''} required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>
              {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? <span className="animate-pulse">Creating Account...</span> : "Create Account"}
            </button>

            <div className="social-login-divider">
              <span>Or join with</span>
            </div>

            <div className="social-login-grid">
              <button type="button" className="social-btn" onClick={() => handleSocialAction('google')}>
                <img src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" alt="Google" className="h-5 w-5" />
                <span>Google</span>
              </button>
              <button type="button" className="social-btn" onClick={() => handleSocialAction('microsoft')}>
                <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" alt="Microsoft" className="h-5 w-5" />
                <span>Microsoft</span>
              </button>
            </div>

            <div className="form-footer">
              Already have an account? <Link to="/auth/sign-in">Sign In</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
