const api = 'https://the-vault-game-directory.brandon624.chatgpt.site/github/';
const storageKey = 'the-vault-session-v1';
const emailForm = document.querySelector('#email-form');
const codeForm = document.querySelector('#code-form');
const emailField = document.querySelector('#email');
const codeField = document.querySelector('#code');
const status = document.querySelector('#login-status');
let challenge = null;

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
      credentials: 'omit',
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error('The Vault could not connect. Try again in a moment.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'The Vault is temporarily unavailable.'), { status: response.status });
  return data;
}

function storedSession() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function saveSession(value) {
  try {
    if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
    else sessionStorage.removeItem(storageKey);
  } catch {
    // In browsers that block storage, the current tab still works until it reloads.
  }
}

function returnToLogin() {
  saveSession(null);
  location.replace(location.pathname + location.search);
}

async function openDirectory(identity) {
  const { html, css, script, images } = await post('directory', { email: identity.email }, identity.session);
  const stylesheet = document.createElement('style');
  stylesheet.textContent = css;
  document.head.append(stylesheet);
  const template = document.createElement('template');
  template.innerHTML = html;
  document.body.replaceChildren(template.content);
  window.vaultCardImages = images;
  const scriptUrl = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
  try {
    await import(scriptUrl);
  } catch {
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
      if (error.status === 401) returnToLogin();
    } finally {
      refreshing = false;
    }
  }
  setInterval(heartbeat, 25000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') heartbeat();
  });
}

emailForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = emailForm.querySelector('button');
  const email = emailField.value.trim().toLowerCase();
  button.disabled = true;
  status.textContent = 'Requesting your code…';
  try {
    const { flowId } = await post('request', { email });
    challenge = { email, flowId };
    codeForm.hidden = false;
    codeField.value = '';
    codeField.focus();
    status.textContent = 'If your email is approved and your account is signed out, check your inbox. New addresses may need approval first.';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

codeForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!challenge) return;
  const button = codeForm.querySelector('button');
  button.disabled = true;
  status.textContent = 'Unlocking The Vault…';
  try {
    const identity = storedSession();
    if (identity?.email === challenge.email && identity.session) {
      await openDirectory(identity);
      return;
    }
    const { session } = await post('verify', { ...challenge, code: codeField.value.trim() });
    const newIdentity = { email: challenge.email, session };
    saveSession(newIdentity);
    await openDirectory(newIdentity);
  } catch (error) {
    if (error.status === 401) saveSession(null);
    status.textContent = error.message;
    button.disabled = false;
  }
});

const identity = storedSession();
if (identity?.email && identity.session) {
  status.textContent = 'Restoring your session…';
  openDirectory(identity).catch(error => {
    if (error.status === 401) saveSession(null);
    status.textContent = error.message;
  });
}
