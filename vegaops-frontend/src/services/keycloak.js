import Keycloak from 'keycloak-js';

const keycloakConfig = {
  url: import.meta.env.VITE_KEYCLOAK_URL || 'http://localhost:8180',
  realm: import.meta.env.VITE_KEYCLOAK_REALM || 'vegaops',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'vegaops-portal'
};

const keycloak = new Keycloak(keycloakConfig);

export const initKeycloak = (onAuthenticatedCallback) => {
  keycloak
    .init({
      onLoad: 'login-required',
      checkLoginIframe: false,
      pkceMethod: 'S256'
    })
    .then((authenticated) => {
      if (authenticated) {
        console.log('User authenticated');
        onAuthenticatedCallback();
      } else {
        console.log('User not authenticated');
        keycloak.login();
      }
    })
    .catch((error) => {
      console.error('Keycloak init error:', error);
    });
};

export const getToken = () => keycloak.token;

export const getRefreshToken = () => keycloak.refreshToken;

export const getUserInfo = () => ({
  username: keycloak.tokenParsed?.preferred_username,
  email: keycloak.tokenParsed?.email,
  name: keycloak.tokenParsed?.name,
  roles: keycloak.tokenParsed?.realm_access?.roles || []
});

export const hasRole = (role) => {
  const roles = keycloak.tokenParsed?.realm_access?.roles || [];
  return roles.includes(role);
};

export const isHelpdesk = () => hasRole('HELPDESK_AGENT');
export const isAdmin = () => hasRole('IT_ADMIN');
export const isSuperAdmin = () => hasRole('SUPER_ADMIN');

export const logout = () => {
  keycloak.logout({ redirectUri: window.location.origin });
};

export const refreshToken = () => {
  return keycloak.updateToken(30);
};

export default keycloak;