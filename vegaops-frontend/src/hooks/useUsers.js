import { useState, useEffect, useCallback } from "react";
import { userService } from "@/services/userService";
import { identityService } from "@/services/identityService";
import { toast } from "react-hot-toast";

const CACHE_KEY = "vegaops_users_cache";

const getCachedUsers = () => {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setCachedUsers = (list) => {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(list));
  } catch {
    // sessionStorage may be unavailable in some contexts
  }
};

// Custom hook for managing users
export function useUsers() {
  const cached = getCachedUsers();
  const [users, setUsers] = useState(cached || []);
  // No loading spinner if we have cached data (stale-while-revalidate)
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState(null);

  const fetchUsers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await userService.getAllUsers(0, 100);
      // Handle different response formats
      const userList =
        response.data?.content ||
        response.content ||
        response.data ||
        response ||
        [];
      setUsers(userList);
      setCachedUsers(userList);
    } catch (err) {
      console.error("Failed to fetch users:", err);
      setError(err.message || "Failed to fetch users");
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteUser = useCallback(async (userId) => {
    try {
      // Delete from User Service DB
      await userService.deleteUser(userId);
      // Cascade: delete from Identity Service DB + Azure AD (if linked)
      try {
        await identityService.deleteIdentityUser(userId);
      } catch (identityErr) {
        // User may not exist in Identity Service — not a blocker
        console.warn(
          "Identity/AD cleanup skipped (user may not be synced):",
          identityErr.message,
        );
      }
      setUsers((prev) => {
        const next = prev.filter((u) => u.id !== userId);
        setCachedUsers(next);
        return next;
      });
      toast.success("User permanently deleted");
      return true;
    } catch (err) {
      console.error("Failed to delete user:", err);
      toast.error(err.message || "Failed to delete user");
      throw err;
    }
  }, []);

  // Get user status from AD (use username instead of userId)
  const getUserStatus = useCallback(async (username) => {
    try {
      if (!username) {
        throw new Error("Username is required to get AD status");
      }
      const result = await identityService.getUserStatus(username);
      toast.success(`User status retrieved for ${username}`);
      return result;
    } catch (err) {
      // Handle 404 - User not linked to AD yet
      if (err.response?.status === 404) {
        console.warn("User not linked to AD:", username);
        toast.error(`User not linked to AD`, {
          description: `${username} is not yet linked to an Active Directory account. Link the user first.`,
        });
      } else {
        console.error("Failed to get user status:", err);
        toast.error(err.message || "Failed to get user status");
      }
      throw err;
    }
  }, []);

  // Unlock AD account
  const unlockAccount = useCallback(
    async (userIdentifier, username, reason = "Management console unlock") => {
      try {
        const result = await identityService.unlockAccount({
          userIdentifier: userIdentifier || username,
          reason,
          ticketNumber: null,
        });
        toast.success(`Account unlocked successfully`, {
          description: `User: ${username || userIdentifier}`,
        });
        // Refresh users to get updated status
        await fetchUsers();
        return result;
      } catch (err) {
        // Handle specific error cases
        if (err.response?.status === 404) {
          toast.error(`User not found in AD`, {
            description: `${username || userIdentifier} does not exist in Active Directory.`,
          });
        } else if (err.response?.status === 503) {
          toast.error(`AD Service unavailable`, {
            description:
              "SuperOps integration is currently down. Please try again later.",
          });
        } else {
          console.error("Failed to unlock account:", err);
          toast.error(err.message || "Failed to unlock account");
        }
        throw err;
      }
    },
    [fetchUsers],
  );

  // Lock AD account
  const lockAccount = useCallback(
    async (userIdentifier, username) => {
      try {
        const result = await identityService.lockAccount(userIdentifier);
        toast.success(`Account locked successfully`, {
          description: `User: ${username || userIdentifier}`,
        });
        // Refresh users to get updated status
        await fetchUsers();
        return result;
      } catch (err) {
        if (err.response?.status === 404) {
          toast.error(`User not found in AD`, {
            description: `${username || userIdentifier} does not exist in Active Directory.`,
          });
        } else if (err.response?.status === 503) {
          toast.error(`AD Service unavailable`, {
            description:
              "SuperOps integration is currently down. Please try again later.",
          });
        } else {
          console.error("Failed to lock account:", err);
          toast.error(err.message || "Failed to lock account");
        }
        throw err;
      }
    },
    [fetchUsers],
  );

  // Reset user password
  const resetPassword = useCallback(
    async (userId, userIdentifier, newPassword, requireChange = true) => {
      try {
        const result = await identityService.resetPassword({
          userId,
          userIdentifier,
          newPassword,
          requireChange,
        });
        toast.success("Password reset successfully");
        return result;
      } catch (err) {
        if (err.response?.status === 404) {
          toast.error(`User not found in AD`, {
            description: `${userIdentifier} does not exist in Active Directory.`,
          });
        } else if (err.response?.status === 503) {
          toast.error(`AD Service unavailable`, {
            description:
              "SuperOps integration is currently down. Please try again later.",
          });
        } else {
          console.error("Failed to reset password:", err);
          toast.error(err.message || "Failed to reset password");
        }
        throw err;
      }
    },
    [],
  );

  // Sync AD info
  const syncAdInfo = useCallback(
    async (userId, username) => {
      try {
        const result = await identityService.syncAdInfo(userId);
        toast.success(`AD sync completed`, {
          description: `User: ${username || userId}`,
        });
        // Refresh users to get updated info
        await fetchUsers();
        return result;
      } catch (err) {
        if (err.response?.status === 404) {
          toast.error(`User not found`, {
            description:
              "User does not exist in the Identity Service database.",
          });
        } else if (err.response?.status === 500) {
          toast.error(`AD sync failed`, {
            description:
              "Failed to sync with Active Directory. User may not be linked to AD.",
          });
        } else if (err.response?.status === 503) {
          toast.error(`AD Service unavailable`, {
            description:
              "SuperOps integration is currently down. Please try again later.",
          });
        } else {
          console.error("Failed to sync AD info:", err);
          toast.error(err.message || "Failed to sync AD info");
        }
        throw err;
      }
    },
    [fetchUsers],
  );

  // Get AD status
  const getAdStatus = useCallback(async (userId, username) => {
    try {
      const result = await identityService.getAdStatus(userId);
      toast.success(`AD status retrieved`, {
        description: `User: ${username || userId}`,
      });
      return result;
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error(`User not linked to AD`, {
          description:
            "User does not have an associated Active Directory account.",
        });
      } else {
        console.error("Failed to get AD status:", err);
        toast.error(err.message || "Failed to get AD status");
      }
      throw err;
    }
  }, []);

  // Link user to AD account
  const linkAdAccount = useCallback(
    async (userId, adUsername, username) => {
      try {
        const result = await identityService.linkAdAccount(userId, adUsername);
        toast.success(`Successfully linked to AD`, {
          description: `${username} is now linked to ${adUsername}`,
        });
        // Refresh users to get updated info
        await fetchUsers();
        return result;
      } catch (err) {
        if (err.response?.status === 404) {
          toast.error(`AD user not found`, {
            description: `${adUsername} does not exist in Active Directory.`,
          });
        } else if (err.response?.status === 409) {
          toast.error(`Already linked`, {
            description: "This user is already linked to an AD account.",
          });
        } else {
          console.error("Failed to link AD account:", err);
          toast.error(err.message || "Failed to link AD account");
        }
        throw err;
      }
    },
    [fetchUsers],
  );

  // Unlink user from AD account
  const unlinkAdAccount = useCallback(
    async (userId, username) => {
      try {
        const result = await identityService.unlinkAdAccount(userId);
        toast.success(`Successfully unlinked from AD`, {
          description: `${username} is no longer linked to an AD account`,
        });
        // Refresh users to get updated info
        await fetchUsers();
        return result;
      } catch (err) {
        if (err.response?.status === 404) {
          toast.error(`User not linked`, {
            description: "This user is not currently linked to an AD account.",
          });
        } else {
          console.error("Failed to unlink AD account:", err);
          toast.error(err.message || "Failed to unlink AD account");
        }
        throw err;
      }
    },
    [fetchUsers],
  );

  // Toggle user enabled status (lock/unlock)
  const toggleUserStatus = useCallback(
    async (user) => {
      const isCurrentlyEnabled = user.enabled !== false;
      const newStatus = !isCurrentlyEnabled;

      // Use username or email as identifier for AD operations
      const userIdentifier =
        user.username || user.email || user.userPrincipalName;

      if (!userIdentifier) {
        toast.error(
          "User does not have a valid AD identifier (username/email)",
        );
        throw new Error("Missing user identifier");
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
        setUsers((prev) =>
          prev.map((u) =>
            u.id === user.id ? { ...u, enabled: newStatus } : u,
          ),
        );
        return true;
      } catch (err) {
        console.error("Failed to toggle user status:", err);
        throw err;
      }
    },
    [unlockAccount, lockAccount],
  );

  // Create new user
  const createUser = useCallback(
    async (userData) => {
      try {
        const result = await userService.createUser(userData);
        toast.success("User created successfully");
        // Refresh users list
        await fetchUsers();
        return result;
      } catch (err) {
        console.error("Failed to create user:", err);
        toast.error(err.message || "Failed to create user");
        throw err;
      }
    },
    [fetchUsers],
  );

  // Update user
  const updateUser = useCallback(
    async (userId, userData) => {
      // Optimistic: reflect changes immediately in UI and cache
      setUsers((prev) => {
        const next = prev.map((u) =>
          u.id === userId ? { ...u, ...userData } : u,
        );
        setCachedUsers(next);
        return next;
      });
      try {
        const result = await userService.updateUser(userId, userData);
        toast.success("User updated successfully");
        // Reconcile with server state (silent — no loading spinner)
        fetchUsers({ silent: true });
        return result;
      } catch (err) {
        console.error("Failed to update user:", err);
        toast.error(err.message || "Failed to update user");
        // Revert optimistic update
        fetchUsers({ silent: true });
        throw err;
      }
    },
    [fetchUsers],
  );

  // Sync users from user-service into identity-service
  const syncUsersFromUserService = useCallback(async () => {
    try {
      const result = await identityService.syncUsersFromUserService();
      toast.success("User sync completed");
      await fetchUsers();
      return result;
    } catch (err) {
      console.error("Failed to sync users:", err);
      toast.error(err.message || "Failed to sync users");
      throw err;
    }
  }, [fetchUsers]);

  // Sync users from Active Directory
  const syncUsersFromAD = useCallback(async () => {
    try {
      const result = await identityService.syncUsersFromAD();
      const { created = 0, updated = 0, errors = 0 } = result;
      toast.success(
        `AD sync complete: ${created} created, ${updated} updated${errors > 0 ? `, ${errors} errors` : ""}`,
      );
      await fetchUsers();
      return result;
    } catch (err) {
      console.error("Failed to sync users from AD:", err);
      toast.error(err.message || "Failed to sync users from AD");
      throw err;
    }
  }, [fetchUsers]);

  const refreshUsers = useCallback(
    ({ silent = false } = {}) => {
      return fetchUsers({ silent });
    },
    [fetchUsers],
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return {
    users,
    loading,
    error,
    deleteUser,
    refreshUsers,
    // AD operations
    getUserStatus,
    unlockAccount,
    lockAccount,
    resetPassword,
    syncAdInfo,
    getAdStatus,
    linkAdAccount,
    unlinkAdAccount,
    // UI operations
    toggleUserStatus,
    createUser,
    updateUser,
    syncUsersFromUserService,
    syncUsersFromAD,
  };
}

export default useUsers;
