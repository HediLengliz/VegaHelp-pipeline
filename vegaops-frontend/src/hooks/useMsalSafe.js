import { useMsal } from '@azure/msal-react';

/**
 * Safe MSAL hook that returns a fallback when MsalProvider is not in the tree.
 * Prevents runtime errors in environments where Azure AD is not configured.
 */
const MSAL_FALLBACK = { instance: null, accounts: [] };

export const useMsalSafe = () => {
  try {
    return useMsal();
  } catch {
    return MSAL_FALLBACK;
  }
};
