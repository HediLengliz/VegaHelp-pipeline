import { useState, useEffect, useCallback } from 'react';
import { userService } from '@/services/userService';
import { identityService } from '@/services/identityService';
import { toast } from 'react-hot-toast';

// Custom hook for managing users
export function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userService.getAllUsers(0, 100);
      // Handle different response formats
      const userList = response.data?.content || response.content || response.data || response || [];
      setUsers(userList);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setError(err.message || 'Failed to fetch users');
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteUser = useCallback(async (userId) => {
    try {
      await userService.deleteUser(userId);
      setUsers(prev => prev.filter(u => u.id !== userId));
      toast.success('User deleted successfully');
      return true;
    } catch (err) {
      console.error('Failed to delete user:', err);
      toast.error(err.message || 'Failed to delete user');
      throw err;
    }
  }, []);

  // Get user status from AD
  const getUserStatus = useCallback(async (userIdentifier, username) => {
    try {
      const result = await identityService.getUserStatus(userIdentifier || username);
      toast.success(`User status: ${result.status || result.accountStatus || 'Retrieved'}`, {
        description: result.details || result.message || `Checked status for ${username || userIdentifier}`
      });
      return result;
    } catch (err) {
      // Handle 404 - User not found in Identity Service
      if (err.response?.status === 404) {
        console.warn('User not found in Identity Service:', userIdentifier);
        toast.error(`User not linked to AD`, {
          description: `${username || userIdentifier} does not exist in the Identity Service database.`
        });
      } else {
        console.error('Failed to get user status:', err);
        toast.error(err.message || 'Failed to get user status');
      }
      throw err;
    }
  }, []);

  // Unlock AD account
  const unlockAccount = useCallback(async (userIdentifier, username, reason = 'Management console unlock') => {
    try {
      const result = await identityService.unlockAccount({ 
        userIdentifier: userIdentifier || username,
        reason,
        ticketNumber: null
      });
      toast.success(`Account unlocked successfully`, {
        description: `User: ${username || userIdentifier}`
      });
      // Refresh users to get updated status
      await fetchUsers();
      return result;
    } catch (err) {
      // Handle specific error cases
      if (err.response?.status === 404) {
        toast.error(`User not found in AD`, {
          description: `${username || userIdentifier} does not exist in Active Directory.`
        });
      } else if (err.response?.status === 503) {
        toast.error(`AD Service unavailable`, {
          description: 'SuperOps integration is currently down. Please try again later.'
        });
      } else {
        console.error('Failed to unlock account:', err);
        toast.error(err.message || 'Failed to unlock account');
      }
      throw err;
    }
  }, [fetchUsers]);

  // Lock AD account
  const lockAccount = useCallback(async (userIdentifier, username) => {
    try {
      const result = await identityService.lockAccount(userIdentifier);
      toast.success(`Account locked successfully`, {
        description: `User: ${username || userIdentifier}`
      });
      // Refresh users to get updated status
      await fetchUsers();
      return result;
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error(`User not found in AD`, {
          description: `${username || userIdentifier} does not exist in Active Directory.`
        });
      } else if (err.response?.status === 503) {
        toast.error(`AD Service unavailable`, {
          description: 'SuperOps integration is currently down. Please try again later.'
        });
      } else {
        console.error('Failed to lock account:', err);
        toast.error(err.message || 'Failed to lock account');
      }
      throw err;
    }
  }, [fetchUsers]);

  // Reset user password
  const resetPassword = useCallback(async (userId, userIdentifier, newPassword, requireChange = true) => {
    try {
      const result = await identityService.resetPassword({
        userId,
        userIdentifier,
        newPassword,
        requireChange
      });
      toast.success('Password reset successfully');
      return result;
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error(`User not found in AD`, {
          description: `${userIdentifier} does not exist in Active Directory.`
        });
      } else if (err.response?.status === 503) {
        toast.error(`AD Service unavailable`, {
          description: 'SuperOps integration is currently down. Please try again later.'
        });
      } else {
        console.error('Failed to reset password:', err);
        toast.error(err.message || 'Failed to reset password');
      }
      throw err;
    }
  }, []);

  // Sync AD info
  const syncAdInfo = useCallback(async (userId, username) => {
    try {
      const result = await identityService.syncAdInfo(userId);
      toast.success(`AD sync completed`, {
        description: `User: ${username || userId}`
      });
      // Refresh users to get updated info
      await fetchUsers();
      return result;
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error(`User not found`, {
          description: 'User does not exist in the Identity Service database.'
        });
      } else if (err.response?.status === 500) {
        toast.error(`AD sync failed`, {
          description: 'Failed to sync with Active Directory. User may not be linked to AD.'
        });
      } else if (err.response?.status === 503) {
        toast.error(`AD Service unavailable`, {
          description: 'SuperOps integration is currently down. Please try again later.'
        });
      } else {
        console.error('Failed to sync AD info:', err);
        toast.error(err.message || 'Failed to sync AD info');
      }
      throw err;
    }
  }, [fetchUsers]);

  // Get AD status
  const getAdStatus = useCallback(async (userId, username) => {
    try {
      const result = await identityService.getAdStatus(userId);
      toast.success(`AD status retrieved`, {
        description: `User: ${username || userId}`
      });
      return result;
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error(`User not linked to AD`, {
          description: 'User does not have an associated Active Directory account.'
        });
      } else {
        console.error('Failed to get AD status:', err);
        toast.error(err.message || 'Failed to get AD status');
      }
      throw err;
    }
  }, []);

  // Toggle user enabled status (lock/unlock)
  const toggleUserStatus = useCallback(async (user) => {
    const isCurrentlyEnabled = user.enabled !== false;
    const newStatus = !isCurrentlyEnabled;
    
    // Use username or email as identifier for AD operations
    const userIdentifier = user.username || user.email || user.userPrincipalName;
    
    if (!userIdentifier) {
      toast.error('User does not have a valid AD identifier (username/email)');
      throw new Error('Missing user identifier');
    }
    
    try {
      if (newStatus) {
        // Enable/unlock user
        await unlockAccount(userIdentifier, user.username || userIdentifier);
      } else {
        // Disable/lock user
        await lockAccount(userIdentifier, user.username || userIdentifier);
      }
      // Update local state
      setUsers(prev => prev.map(u => 
        u.id === user.id ? { ...u, enabled: newStatus } : u
      ));
      return true;
    } catch (err) {
      console.error('Failed to toggle user status:', err);
      throw err;
    }
  }, [unlockAccount, lockAccount]);

  // Create new user
  const createUser = useCallback(async (userData) => {
    try {
      const result = await userService.createUser(userData);
      toast.success('User created successfully');
      // Refresh users list
      await fetchUsers();
      return result;
    } catch (err) {
      console.error('Failed to create user:', err);
      toast.error(err.message || 'Failed to create user');
      throw err;
    }
  }, [fetchUsers]);

  // Update user
  const updateUser = useCallback(async (userId, userData) => {
    try {
      const result = await userService.updateUser(userId, userData);
      toast.success('User updated successfully');
      // Refresh users list
      await fetchUsers();
      return result;
    } catch (err) {
      console.error('Failed to update user:', err);
      toast.error(err.message || 'Failed to update user');
      throw err;
    }
  }, [fetchUsers]);

  const refreshUsers = useCallback(() => {
    return fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return {
    users,
    loading,
    error,
    deleteUser,
    refreshUsers,
    // New actions
    getUserStatus,
    unlockAccount,
    lockAccount,
    resetPassword,
    syncAdInfo,
    getAdStatus,
    toggleUserStatus,
    createUser,
    updateUser,
  };
}

export default useUsers;
