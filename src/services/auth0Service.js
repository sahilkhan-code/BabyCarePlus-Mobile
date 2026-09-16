import Auth0 from 'react-native-auth0';
import { AUTH0_CONFIG } from '../config/auth0';

const auth0 = new Auth0({
  domain: AUTH0_CONFIG.domain,
  clientId: AUTH0_CONFIG.clientId,
  // Backend verifies plain Bearer JWTs (express-oauth2-jwt-bearer) and does
  // NOT validate DPoP-bound tokens. Keep DPoP disabled so the access token
  // can be sent as `Authorization: Bearer <token>`.
  useDPoP: false,
});

/**
 * Universal Login / WebAuth Login
 * Opens Auth0 Hosted Login Page (supports Email/Password, Google, Apple, etc.)
 *
 * Returns null Auth0 user if we cannot obtain a reliable Auth0 subject (`sub`).
 * A login result WITHOUT a valid Auth0 `sub` is NOT treated as a successful login.
 */
export const loginWithAuth0 = async (options = {}) => {
  const credentials = await auth0.webAuth.authorize(
    {
      scope: AUTH0_CONFIG.scope,
      audience: AUTH0_CONFIG.audience,
      ...options,
    },
    {
      customScheme: 'babycareplus',
    }
  );

  let user = null;
  if (credentials.accessToken) {
    try {
      user = await auth0.auth.userInfo({ token: credentials.accessToken });
    } catch (e) {
      console.warn('Could not fetch Auth0 userInfo with access token', e);
    }
  }

  const sub = user?.sub || credentials.userinfo?.sub;
  if (!sub) {
    // Cannot reliably determine the Auth0 identity. Do not fabricate one.
    return {
      credentials,
      user: null,
    };
  }

  // Persist full credentials (accessToken + refreshToken + idToken) so the SDK
  // can silently renew the access token when it expires. Mirrors loginWithPassword.
  try {
    await saveAuthCredentials(credentials);
  } catch (e) {
    console.warn('Could not persist Auth0 credentials after Universal Login', e);
  }

  return {
    credentials,
    user: {
      sub,
      email: user?.email || credentials.userinfo?.email || null,
      name: user?.name || user?.nickname || credentials.userinfo?.name || null,
      picture: user?.picture || credentials.userinfo?.picture || null,
    },
  };
};

/**
 * Save Auth0 credentials via the SDK's credentialsManager so the refresh token
 * is persisted and the access token can be silently renewed.
 */
export const saveAuthCredentials = (credentials) => {
  return auth0.credentialsManager.saveCredentials(credentials);
};

/**
 * Retrieve saved Auth0 credentials. The SDK automatically renews the access
 * token using the stored refresh token if it has expired. Returns null if no
 * valid credentials are available.
 */
export const getAuthCredentials = async (options = {}) => {
  try {
    return await auth0.credentialsManager.getCredentials(options);
  } catch (e) {
    console.warn('Could not retrieve Auth0 credentials', e);
    return null;
  }
};

/**
 * Check whether valid Auth0 credentials are available.
 */
export const hasAuthCredentials = async (minTtl = 0) => {
  try {
    return auth0.credentialsManager.hasValidCredentials(minTtl);
  } catch (e) {
    console.warn('Could not check Auth0 credentials validity', e);
    return false;
  }
};

/**
 * Clear persisted Auth0 credentials.
 */
export const clearAuthCredentials = () => {
  return auth0.credentialsManager.clearCredentials();
};

/**
 * Universal Login with Google Connection hint
 */
export const loginWithGoogleAuth0 = async () => {
  return loginWithAuth0({
    connection: 'google-oauth2',
  });
};

/**
 * Universal Login with Apple Connection hint (prepared for iOS)
 */
export const loginWithAppleAuth0 = async () => {
  return loginWithAuth0({
    connection: 'apple',
  });
};

/**
 * Universal Login with Facebook Connection hint
 */
export const loginWithFacebookAuth0 = async () => {
  return loginWithAuth0({
    connection: 'facebook',
  });
};

/**
 * Direct Email/Password Login (Resource Owner Password Realm)
 *
 * Returns null Auth0 user if we cannot obtain a reliable Auth0 subject (`sub`).
 */
export const loginWithPassword = async (email, password) => {
  const credentials = await auth0.auth.passwordRealm({
    username: email,
    password,
    realm: 'Username-Password-Authentication',
    scope: AUTH0_CONFIG.scope,
    audience: AUTH0_CONFIG.audience,
  });

  let user = null;
  if (credentials.accessToken) {
    try {
      user = await auth0.auth.userInfo({ token: credentials.accessToken });
    } catch (e) {
      console.warn('Could not fetch userInfo', e);
    }
  }

  const sub = user?.sub;
  if (!sub) {
    // Credentials were obtained but we could not determine the Auth0 identity.
    return {
      credentials,
      user: null,
    };
  }

  const result = {
    credentials,
    user: {
      sub,
      email: user?.email || email,
      name: user?.name || user?.nickname || email.split('@')[0],
      picture: user?.picture,
    },
  };

  // Persist full credentials (accessToken + refreshToken + idToken) so the SDK
  // can silently renew the access token when it expires.
  try {
    saveAuthCredentials(credentials);
  } catch (e) {
    console.warn('Could not persist Auth0 credentials', e);
  }

  return result;
};

/**
 * Direct Registration via Auth0 Database Connection
 */
export const registerWithAuth0 = async ({ email, password, name }) => {
  const res = await auth0.auth.createUser({
    email,
    password,
    name,
    connection: 'Username-Password-Authentication',
  });
  return res;
};

/**
 * Trigger Auth0 Password Reset Email
 */
export const resetPasswordAuth0 = async (email) => {
  return await auth0.auth.resetPassword({
    email,
    connection: 'Username-Password-Authentication',
  });
};

/**
 * Logout from Auth0 session
 */
export const logoutAuth0 = async () => {
  try {
    await auth0.webAuth.clearSession();
  } catch (err) {
    console.warn('Auth0 clearSession error:', err);
  }
};

export default auth0;
