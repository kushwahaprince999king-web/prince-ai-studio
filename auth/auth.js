(function () {
  "use strict";

  const DEFAULT_CREDENTIALS = {
    username: "Prince Kushwaha",
    password: "Prince777"
  };
  const CREDENTIALS_KEY = "princeStudioCredentials";
  const SESSION_KEY = "princeStudioAuthenticated";
  const scriptUrl = document.currentScript ? document.currentScript.src : window.location.href;
  const appBaseUrl = new URL("../", scriptUrl);

  localStorage.removeItem("princeStudioFailedAttempts");
  localStorage.removeItem("princeStudioLockoutUntil");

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

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      const username = form.elements.username.value.trim().toLowerCase();
      const password = form.elements.password.value;
      const credentials = getCredentials();

      if (username !== credentials.username.toLowerCase() || password !== credentials.password) {
        setMessage(document.getElementById("login-message"), "Those credentials did not unlock the studio.", false);
        return;
      }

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
