const tenantId     = import.meta.env.VITE_MICROSOFT_TENANT_ID;
const tenantDomain = import.meta.env.VITE_MICROSOFT_TENANT_DOMAIN || "";

export const msalConfig = {
    auth: {
        clientId:    import.meta.env.VITE_MICROSOFT_CLIENT_ID,
        authority:   `https://login.microsoftonline.com/${tenantId}`,
        redirectUri: window.location.origin,
    },
    cache: {
        cacheLocation:          "sessionStorage",
        storeAuthStateInCookie: false,
    },
};

export const loginRequest = {
    scopes:     ["User.Read", "openid", "profile", "email"],
    domainHint: tenantDomain || undefined,
    prompt:     "select_account",
};
