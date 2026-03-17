import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '@/services/authService';
import { authMfaService } from '@/services/mfaService';
import { userService } from '@/services/authService';
import { assetService } from '@/services/assetService';
import { useNavigate } from 'react-router-dom';
import { resolveMediaUrl } from '@/utils/media';

const AuthContext = createContext(null);

// Safe MSAL hook that won't throw if MSAL is not available
const useMsalSafe = () => {
  try {
    // Dynamically import to avoid errors if MSAL is not initialized
    const { useMsal } = require('@azure/msal-react');
    return useMsal();
  } catch (error) {
    // MSAL not available, return null instance
    return { instance: null };
  }
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userAsset, setUserAsset] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize isAuthenticated based on token presence to avoid flash of login page or unintended redirects on refresh
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!(localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken'));
  });

  // MFA login state
  const [mfaPending, setMfaPending] = useState(false);
  const [mfaToken, setMfaToken] = useState(null);
  const [mfaRememberMe, setMfaRememberMe] = useState(false);

  const navigate = useNavigate();
  const { instance } = useMsalSafe();

  const checkAuth = useCallback(async () => {
    try {
      const token = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
      if (token) {
        const response = await userService.getCurrentUser();
        // The API returns { success: true, data: { user_details... } }

        const userData = response?.data?.data || response?.data || response;
        if (userData) {
          setUser(userData);
          setIsAuthenticated(true);
        } else {
          setUser(null);
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      // If it's a 401 or 403, the token is likely invalid/expired
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('refreshToken');
        setIsAuthenticated(false);
        setUser(null);
      }

    } finally {
      setLoading(false);
    }
  }, []);

  // Check if user is authenticated on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Handle Microsoft redirect response - only if MSAL is available
  useEffect(() => {
    if (!instance) return;
    
    instance.handleRedirectPromise().then(async (response) => {
      if (response && response.accessToken) {
        setLoading(true);
        try {
          const result = await socialLogin('MICROSOFT', response.accessToken);
          if (result.success) {
            navigate('/dashboard/home');
          }
        } catch (error) {
          console.error("Microsoft redirect login failed:", error);
        } finally {
          setLoading(false);
        }
      }
    }).catch(error => {
      console.error("MSAL Redirect Error:", error);
    });
  }, [instance, navigate]);

  const login = async (credentials) => {
    try {
      const response = await authService.login(credentials);

      // Handle the ApiResponse wrapper structure
      const authData = response.data || response;

      // Check if MFA verification is required
      if (authData.requiresMfa) {
        setMfaPending(true);
        setMfaToken(authData.mfaToken);
        setMfaRememberMe(credentials.rememberMe);
        return { 
          success: false, 
          requiresMfa: true,
          message: 'MFA verification required'
        };
      }

      // Store tokens based on rememberMe preference
      const storage = credentials.rememberMe ? localStorage : sessionStorage;

      if (authData.accessToken) {
        storage.setItem('accessToken', authData.accessToken);
      }
      if (authData.refreshToken) {
        storage.setItem('refreshToken', authData.refreshToken);
      }

      // Fetch full user profile to ensure roles and other details are fresh
      try {
        const userResponse = await userService.getCurrentUser();
        const fullUserData = userResponse.data || userResponse;
        setUser(fullUserData);
        setIsAuthenticated(true);

        // Silent background asset fetch - fire and forget
        const username = fullUserData.username || fullUserData.email;
        if (username) {
          assetService.lookupAssetByUser(username)
            .then(asset => {
              if (asset) {
                setUserAsset(asset);
                localStorage.setItem('userAssetId', asset.assetId || '');
              }
            })
            .catch(() => {});
        }

        return { success: true, data: fullUserData };
      } catch (profileError) {
        console.error("Failed to fetch full profile after login:", profileError);
        // Fallback to basic user data if profile fetch fails
        const userData = authData.user;
        setUser(userData);
        setIsAuthenticated(true);

        // Silent background asset fetch - fire and forget
        const username = userData?.username || userData?.email;
        if (username) {
          assetService.lookupAssetByUser(username)
            .then(asset => {
              if (asset) {
                setUserAsset(asset);
                localStorage.setItem('userAssetId', asset.assetId || '');
              }
            })
            .catch(() => {});
        }

        return { success: true, data: userData };
      }
    } catch (error) {
      console.error('Login failed:', error);
      const serverMessage = error.response?.data?.message || error.response?.data?.error || error.message;
      return {
        success: false,
        error: serverMessage || 'Login failed. Please try again.'
      };
    }
  };

  // Complete MFA login with TOTP code
  const completeMfaLogin = async (tempToken, code, rememberMe = false) => {
    try {
      const response = await authMfaService.verifyMfaLogin(tempToken, code);
      const authData = response.data || response;

      // Store tokens
      const storage = rememberMe ? localStorage : sessionStorage;
      
      if (authData.accessToken) {
        storage.setItem('accessToken', authData.accessToken);
      }
      if (authData.refreshToken) {
        storage.setItem('refreshToken', authData.refreshToken);
      }

      // Clear MFA pending state
      setMfaPending(false);
      setMfaToken(null);
      setMfaRememberMe(false);

      // Fetch user profile
      const userResponse = await userService.getCurrentUser();
      const fullUserData = userResponse.data || userResponse;
      setUser(fullUserData);
      setIsAuthenticated(true);

      // Silent background asset fetch - fire and forget
      const username = fullUserData.username || fullUserData.email;
      if (username) {
        assetService.lookupAssetByUser(username).catch(() => {});
      }

      return {
        success: true,
        data: fullUserData,
        message: response.message || 'Login successful'
      };
    } catch (error) {
      console.error('MFA verification failed:', error);
      const serverMessage = error.response?.data?.message || 'Invalid code. Please try again.';
      return {
        success: false,
        error: serverMessage
      };
    }
  };

  // Cancel MFA login and return to login screen
  const cancelMfaLogin = () => {
    setMfaPending(false);
    setMfaToken(null);
    setMfaRememberMe(false);
  };

  const register = async (userData) => {
    try {
      const response = await authService.register(userData);
      const authData = response.data || response;

      // Registration now requires admin approval — no auto-login
      // Access token is only issued after admin approves the account
      if (authData.accessToken) {
        localStorage.setItem('accessToken', authData.accessToken);
        if (authData.refreshToken) {
          localStorage.setItem('refreshToken', authData.refreshToken);
        }
        const currentUser = authData.user;
        setUser(currentUser);
        setIsAuthenticated(true);
      }

      return { success: true, pendingApproval: !!authData.pendingApproval, data: authData };
    } catch (error) {
      console.error('Registration failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Registration failed. Please try again.'
      };
    }
  };

  const socialLogin = async (provider, token) => {
    try {
      const response = await authService.socialLogin(provider, token);
      const authData = response.data || response;

      // Check if MFA verification is required (rare for social login but possible)
      if (authData.requiresMfa) {
        setMfaPending(true);
        setMfaToken(authData.mfaToken);
        return { 
          success: false, 
          requiresMfa: true,
          message: 'MFA verification required'
        };
      }

      // Social login always uses sessionStorage by default or localStorage if you prefer
      localStorage.setItem('accessToken', authData.accessToken);
      if (authData.refreshToken) {
        localStorage.setItem('refreshToken', authData.refreshToken);
      }

      await checkAuth();
      return { success: true, data: authData.user };
    } catch (error) {
      console.error('Social login failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Social login failed. Please try again.'
      };
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local state regardless of API call success
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      sessionStorage.removeItem('accessToken');
      sessionStorage.removeItem('refreshToken');

      setUser(null);
      setUserAsset(null);
      localStorage.removeItem('userAssetId');
      setIsAuthenticated(false);
      setMfaPending(false);
      setMfaToken(null);
      navigate('/auth/sign-in');
    }
  };

  const forgotPassword = async (email) => {
    try {
      await authService.forgotPassword(email);
      return { success: true };
    } catch (error) {
      console.error('Forgot password failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to send reset email.'
      };
    }
  };

  const resetPassword = async (token, newPassword) => {
    try {
      await authService.resetPassword(token, newPassword);
      return { success: true };
    } catch (error) {
      console.error('Reset password failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to reset password.'
      };
    }
  };

  const verifyEmail = async (token) => {
    try {
      await authService.verifyEmail(token);
      return { success: true };
    } catch (error) {
      console.error('Email verification failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Email verification failed.'
      };
    }
  };

  const verifyPhone = async (phoneNumber, otp) => {
    try {
      await authService.verifyPhone(phoneNumber, otp);
      return { success: true };
    } catch (error) {
      console.error('Phone verification failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Phone verification failed.'
      };
    }
  };

  const sendOtp = async (phoneNumber) => {
    try {
      await authService.sendOtp(phoneNumber);
      return { success: true };
    } catch (error) {
      console.error('Send OTP failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to send OTP.'
      };
    }
  };

  const resendVerification = async (email) => {
    try {
      await authService.resendVerification(email);
      return { success: true };
    } catch (error) {
      console.error('Resend verification failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to resend verification email.'
      };
    }
  };

  const updateProfile = async (userData) => {
    try {
      const updatedUser = await userService.updateCurrentUser(userData);
      setUser(updatedUser);
      return { success: true, data: updatedUser };
    } catch (error) {
      console.error('Profile update failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update profile.'
      };
    }
  };

  const uploadProfilePicture = async (file) => {
    try {
      const response = await userService.uploadProfilePicture(file);
      const payload = response?.data ?? response;
      const updatedUser = payload?.data ?? payload;

      if (updatedUser?.id) {
        const avatar = resolveMediaUrl(updatedUser.profilePictureUrl || updatedUser.avatar);
        if (avatar) {
          localStorage.setItem(`profile_picture_${updatedUser.id}`, avatar);
        }
      }

      setUser(updatedUser);
      return { success: true, data: updatedUser };
    } catch (error) {
      console.error('Profile picture upload failed:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to upload profile picture.'
      };
    }
  };

  const value = {
    user,
    userAsset,
    loading,
    isAuthenticated,
    mfaPending,
    mfaToken,
    mfaRememberMe,
    login,
    completeMfaLogin,
    cancelMfaLogin,
    register,
    logout,
    forgotPassword,
    resetPassword,
    verifyEmail,
    verifyPhone,
    sendOtp,
    resendVerification,
    updateProfile,
    uploadProfilePicture,
    checkAuth,
    socialLogin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
