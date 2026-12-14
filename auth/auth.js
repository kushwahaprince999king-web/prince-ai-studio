(function () {
  "use strict";

  const DEFAULT_CREDENTIALS = {
    username: "Prince Kushwaha",
    password: "Prince777"
  };
  const CREDENTIALS_KEY = "princeStudioCredentials";
  const SESSION_KEY = "princeStudioAuthenticated";
  const FAILED_ATTEMPTS_KEY = "princeStudioFailedAttempts";
  const LOCKOUT_UNTIL_KEY = "princeStudioLockoutUntil";
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_DURATION = 30 * 60 * 1000;
  const scriptUrl = document.currentScript ? document.currentScript.src : window.location.href;
  const appBaseUrl = new URL("../", scriptUrl);

  function getCredentials() {
    const stored = localStorage.getItem(CREDENTIALS_KEY);
    if (stored) {
      try {
        const credentials = JSON.parse(stored);
        if (credentials && typeof credentials.password === "string") {
          if (credentials.password === "BossPrince2026!") {
            credentials.password = DEFAULT_CREDENTIALS.password;
            localStorage.setItem(CREDENTIALS_KEY, JSON.stringify({
              username: DEFAULT_CREDENTIALS.username,
              password: credentials.password
            }));
          }
          return {
            username: DEFAULT_CREDENTIALS.username,
            password: credentials.password
          };
        }
      } catch (error) {
        console.error("Could not read saved studio credentials.", error);
        throw new Error("Saved credentials are invalid. Clear the studio credentials from localStorage to restore defaults.");
      }
    }

    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(DEFAULT_CREDENTIALS));
    return DEFAULT_CREDENTIALS;
  }

  function isAuthenticated() {
    return localStorage.getItem(SESSION_KEY) === "true";
  }

  function requireSession() {
    if (!isAuthenticated()) {
      window.location.replace(new URL("auth/login.html", appBaseUrl).href);
      return false;
    }
    return true;
  }

  function lockSession() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    window.location.replace(new URL("auth/login.html", appBaseUrl).href);
  }

  function setMessage(element, message, isSuccess) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("success", Boolean(isSuccess));
  }

  function setupPasswordToggles() {
    document.querySelectorAll("[data-password-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        const input = document.getElementById(button.dataset.passwordToggle);
        if (!input) return;
        const showPassword = input.type === "password";
        input.type = showPassword ? "text" : "password";
        button.textContent = showPassword ? "HIDE" : "SHOW";
        button.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
        button.setAttribute("aria-pressed", String(showPassword));
      });
    });
  }

  function setupLoginForm() {
    const form = document.getElementById("login-form");
    if (!form) return;

    if (isAuthenticated()) {
      window.location.replace(new URL("index.html", appBaseUrl).href);
      return;
    }

    let countdownTimer;

    function clearLockout() {
      localStorage.removeItem(FAILED_ATTEMPTS_KEY);
      localStorage.removeItem(LOCKOUT_UNTIL_KEY);
      window.clearInterval(countdownTimer);
      countdownTimer = undefined;
      form.querySelectorAll("input, button").forEach(function (control) {
        control.disabled = false;
      });
    }

    function updateLockout() {
      const savedLockoutUntil = localStorage.getItem(LOCKOUT_UNTIL_KEY);
      if (savedLockoutUntil === null) return false;

      const lockoutUntil = Number(savedLockoutUntil);
      const remaining = lockoutUntil - Date.now();
      if (!Number.isFinite(lockoutUntil) || remaining <= 0) {
        clearLockout();
        setMessage(document.getElementById("login-message"), "", false);
        return false;
      }

      const totalSeconds = Math.ceil(remaining / 1000);
      const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
      const seconds = String(totalSeconds % 60).padStart(2, "0");
      form.querySelectorAll("input, button").forEach(function (control) {
        control.disabled = true;
      });
      setMessage(document.getElementById("login-message"),
        "Too many failed attempts. Locked for " + minutes + ":" + seconds, false);
      return true;
    }

    if (updateLockout()) {
      countdownTimer = window.setInterval(updateLockout, 1000);
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (updateLockout()) {
        if (!countdownTimer) countdownTimer = window.setInterval(updateLockout, 1000);
        return;
      }

      const username = form.elements.username.value.trim().toLowerCase();
      const password = form.elements.password.value;
      const credentials = getCredentials();

      if (username !== credentials.username.toLowerCase() || password !== credentials.password) {
        const previousAttempts = Number(localStorage.getItem(FAILED_ATTEMPTS_KEY));
        const failedAttempts = Number.isSafeInteger(previousAttempts) && previousAttempts >= 0 ?
          previousAttempts + 1 : 1;
        localStorage.setItem(FAILED_ATTEMPTS_KEY, String(failedAttempts));
        if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
          localStorage.setItem(LOCKOUT_UNTIL_KEY, String(Date.now() + LOCKOUT_DURATION));
          updateLockout();
          countdownTimer = window.setInterval(updateLockout, 1000);
        } else {
          setMessage(document.getElementById("login-message"), "Those credentials did not unlock the studio.", false);
        }
        return;
      }

      clearLockout();
      localStorage.setItem(SESSION_KEY, "true");
      window.location.replace(new URL("index.html", appBaseUrl).href);
    });
  }

  function setupChangePasswordForm() {
    const form = document.getElementById("change-password-form");
    if (!form) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const currentPassword = form.elements["current-password"].value;
      const newPassword = form.elements["new-password"].value;
      const confirmPassword = form.elements["confirm-password"].value;
      const message = document.getElementById("password-message");
      const credentials = getCredentials();

      if (currentPassword !== credentials.password) {
        setMessage(message, "Current password is incorrect.", false);
        return;
      }
      if (newPassword.length < 8) {
        setMessage(message, "New password must be at least 8 characters.", false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setMessage(message, "The new passwords do not match.", false);
        return;
      }

      localStorage.setItem(CREDENTIALS_KEY, JSON.stringify({
        username: DEFAULT_CREDENTIALS.username,
        password: newPassword
      }));
      form.reset();
      setMessage(message, "Password updated. You can now sign in with your new password.", true);
    });
  }

  window.PrinceAuth = {
    isAuthenticated: isAuthenticated,
    requireSession: requireSession,
    lockSession: lockSession
  };

  setupPasswordToggles();
  setupLoginForm();
  setupChangePasswordForm();
}());
