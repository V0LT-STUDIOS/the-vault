const api = 'https://the-vault-game-directory.brandon624.chatgpt.site/github/';
const storageKey = 'the-vault-session-v1';
const challengeKey = 'the-vault-challenge-v1';
const screenKey = 'the-vault-return-screen';
const rememberedEmailKey = 'the-vault-remembered-email';
const codeLifetime = 10 * 60 * 1000;
const emailForm = document.querySelector('#email-form');
const codeForm = document.querySelector('#code-form');
const emailField = document.querySelector('#email');
const codeField = document.querySelector('#code');
const loginStatus = document.querySelector('#login-status');
const pendingStatus = document.querySelector('#pending-status');
const resendButton = document.querySelector('#resend-code');
const checkButton = document.querySelector('#check-tab');
const tabCopy = document.querySelector('#tab-copy');
const blockedCopy = document.querySelector('#blocked-copy');
const panels = [...document.querySelectorAll('.vault-panel')];
let challenge = readTabStorage(challengeKey);
let accessInOtherTab = false;
let requesting = false;
let releaseTab = () => {};

if (challenge?.expires > Date.now() && typeof challenge.email === 'string' && /^[A-Za-z0-9_-]{43}$/.test(challenge.flowId)) {
  emailField.value = challenge.email;
} else {
  challenge = null;
}

function showScreen(screen) {
  for (const panel of panels) panel.hidden = panel.id !== 'screen-' + screen;
}

function showTabScreen(localTab) {
  accessInOtherTab = localTab;
  tabCopy.textContent = localTab
    ? 'The Vault is already open in another tab. It refuses to clone you. Close that tab or sign out there, then try again.'
    : 'The Vault refuses to clone you. If it’s open on another device, sign out there or wait up to two minutes after closing it.';
  showScreen('tab');
}

function showBlocked(message) {
  blockedCopy.textContent = message || 'Your access was blocked. Ask the Vault owner to check your approval.';
  showScreen('blocked');
}

async function tabLockName(email) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email.trim().toLowerCase()));
  return 'the-vault:open:' + btoa(String.fromCharCode(...new Uint8Array(digest)));
}

async function isTabOpen(email) {
  if (!navigator.locks) return false;
  return navigator.locks.request(await tabLockName(email), { ifAvailable: true }, lock => !lock);
}

async function holdTab(email) {
  if (!navigator.locks) return true;
  const name = await tabLockName(email);
  return new Promise(resolve => {
    navigator.locks.request(name, { ifAvailable: true }, lock => {
      if (!lock) return resolve(false);
      return new Promise(release => {
        releaseTab = release;
        resolve(true);
      });
    }).catch(() => resolve(true));
  });
}

function makeFlowId() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

async function post(action, body, session) {
  const headers = { 'Content-Type': 'application/json' };
  if (session) headers.Authorization = 'Bearer ' + session;
  let response;
  try {
    response = await fetch(api + action, {
      method: 'POST',
      body: JSON.stringify(body),
      headers,
      redirect: 'error',
      credentials: ['verify', 'resume', 'sign-out'].includes(action) ? 'include' : 'omit',
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error('The Vault could not connect. Try again in a moment.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The Vault is temporarily unavailable.'), { status: response.status, state: data.state });
  return data;
}

function readTabStorage(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeTabStorage(key, value) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    // In browsers that block storage, the current tab still works until it reloads.
  }
}

function rememberedEmail() {
  try {
    return localStorage.getItem(rememberedEmailKey);
  } catch {
    return null;
  }
}

function rememberEmail(email) {
  try {
    if (email) localStorage.setItem(rememberedEmailKey, email);
    else localStorage.removeItem(rememberedEmailKey);
  } catch {
    // The current tab can still use its OTP session.
  }
}

function returnToLogin(screen) {
  writeTabStorage(storageKey, null);
  if (screen === 'blocked') rememberEmail(null);
  if (screen) writeTabStorage(screenKey, screen);
  releaseTab();
  location.replace(location.pathname + location.search);
}

async function openDirectory(identity) {
  if (!await holdTab(identity.email)) {
    showTabScreen(true);
    return;
  }
  let content;
  try {
    if (!identity.session) {
      const { session } = await post('resume', { email: identity.email });
      identity = { email: identity.email, session };
      writeTabStorage(storageKey, identity);
    }
    content = await post('directory', { email: identity.email }, identity.session);
  } catch (error) {
    releaseTab();
    throw error;
  }
  const { html, css, script, images } = content;
  const stylesheet = document.createElement('style');
  stylesheet.textContent = css;
  document.head.append(stylesheet);
  const template = document.createElement('template');
  template.innerHTML = html;
  document.body.replaceChildren(template.content);
  window.vaultCardImages = images;
  window.reportVaultBlockedLink = url => post('report-block', { email: identity.email, url }, identity.session);
  const scriptUrl = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
  try {
    await import(scriptUrl);
  } catch {
    rememberEmail(null);
    returnToLogin();
    return;
  } finally {
    URL.revokeObjectURL(scriptUrl);
  }
  document.querySelector('#sign-out').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await post('sign-out', { email: identity.email }, identity.session);
      rememberEmail(null);
      returnToLogin();
    } catch {
      button.disabled = false;
      button.textContent = 'Couldn’t sign out. Retry';
    }
  });
  let refreshing = false;
  async function heartbeat() {
    if (refreshing) return;
    refreshing = true;
    try {
      await post('heartbeat', { email: identity.email }, identity.session);
    } catch (error) {
      if (error.status === 401) returnToLogin(error.state);
    } finally {
      refreshing = false;
    }
  }
  setInterval(heartbeat, 25000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') heartbeat();
  });
}

window.addEventListener('pagehide', () => releaseTab());
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});

async function requestEmail(email) {
  if (requesting) return;
  requesting = true;
  const button = emailForm.querySelector('button');
  button.disabled = true;
  resendButton.disabled = true;
  try {
    if (await isTabOpen(email)) {
      showTabScreen(true);
      return;
    }
    showScreen('pending');
    pendingStatus.textContent = 'Requesting your code…';
    const active = challenge?.email === email && challenge.expires > Date.now();
    challenge = { email, flowId: active ? challenge.flowId : makeFlowId(), expires: Date.now() + codeLifetime };
    writeTabStorage(challengeKey, challenge);
    codeField.value = '';
    const { flowId, delayed } = await post('request', { email, flowId: challenge.flowId });
    challenge.flowId = flowId;
    writeTabStorage(challengeKey, challenge);
    codeField.focus();
    pendingStatus.textContent = delayed
      ? 'Delivery is taking longer than expected. If a code arrives, enter it here. Wait a minute before requesting another.'
      : 'Check your inbox for the newest code.';
  } catch (error) {
    if (error.state === 'blocked') {
      challenge = null;
      writeTabStorage(challengeKey, null);
      showBlocked();
    } else if (error.status === 429) {
      showBlocked('The bouncer needs a minute. Too many code requests came in. Wait a few minutes and try again.');
    } else {
      pendingStatus.textContent = error.message + ' If a code arrives, you can still enter it here.';
    }
  } finally {
    requesting = false;
    button.disabled = false;
    resendButton.disabled = false;
  }
}

emailForm.addEventListener('submit', event => {
  event.preventDefault();
  return requestEmail(emailField.value.trim().toLowerCase());
});

resendButton.addEventListener('click', () => {
  if (challenge?.email) return requestEmail(challenge.email);
});

function changeEmail() {
  challenge = null;
  writeTabStorage(challengeKey, null);
  showScreen('login');
  emailField.focus();
}

document.querySelector('#change-email').addEventListener('click', changeEmail);
document.querySelector('#blocked-back').addEventListener('click', changeEmail);
document.querySelector('#tab-back').addEventListener('click', changeEmail);
document.querySelector('#open-help').addEventListener('click', () => showTabScreen(false));

codeForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!challenge) return;
  const button = codeForm.querySelector('button');
  button.disabled = true;
  pendingStatus.textContent = 'Unlocking The Vault…';
  try {
    if (await isTabOpen(challenge.email)) {
      showTabScreen(true);
      return;
    }
    const identity = readTabStorage(storageKey);
    if (identity?.email === challenge.email && identity.session) {
      await openDirectory(identity);
      return;
    }
    const { session } = await post('verify', { ...challenge, code: codeField.value.trim() });
    const newIdentity = { email: challenge.email, session };
    rememberEmail(challenge.email);
    writeTabStorage(storageKey, newIdentity);
    writeTabStorage(challengeKey, null);
    await openDirectory(newIdentity);
  } catch (error) {
    if (error.status === 401) writeTabStorage(storageKey, null);
    if (error.state === 'blocked') showBlocked();
    else pendingStatus.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

async function restoreDirectory(identity) {
  showScreen('loading');
  try {
    await openDirectory(identity);
  } catch (error) {
    if (error.status === 401) writeTabStorage(storageKey, null);
    if (error.state === 'blocked') {
      rememberEmail(null);
      showBlocked();
      return;
    }
    if (error.status === 401 && rememberedEmail() === identity.email) {
      if (identity.session) return restoreDirectory({ email: identity.email });
      rememberEmail(null);
    }
    emailField.value = identity.email;
    showScreen('login');
    loginStatus.textContent = error.message;
  }
}

checkButton.addEventListener('click', async () => {
  checkButton.disabled = true;
  try {
    const identity = readTabStorage(storageKey);
    const email = rememberedEmail();
    if (accessInOtherTab && (identity?.email || email)) await restoreDirectory(identity?.email ? identity : { email });
    else if (challenge?.email || emailField.value) await requestEmail(challenge?.email || emailField.value.trim().toLowerCase());
    else showScreen('login');
  } finally {
    checkButton.disabled = false;
  }
});

const returnScreen = readTabStorage(screenKey);
writeTabStorage(screenKey, null);
const identity = readTabStorage(storageKey);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
setTimeout(() => {
  if (returnScreen === 'blocked') showBlocked();
  else if (identity?.email && identity.session) restoreDirectory(identity);
  else if (challenge) showScreen('pending');
  else {
    const email = rememberedEmail();
    if (email) restoreDirectory({ email });
    else showScreen('login');
  }
}, reducedMotion ? 0 : 650);
