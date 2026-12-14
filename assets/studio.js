(function () {
  "use strict";

  const app = document.getElementById("studio-app");
  if (!window.PrinceAuth || !window.PrinceAuth.requireSession()) return;
  app.hidden = false;

  const clock = document.getElementById("ist-clock");
  const lastSyncTime = document.getElementById("last-sync-time");
  const syncFeedback = document.getElementById("sync-feedback");
  const rows = Array.from(document.querySelectorAll(".agent-row"));
  const navButtons = Array.from(document.querySelectorAll(".nav-button"));
  const masterView = document.getElementById("master-view");
  const placeholder = document.getElementById("desk-placeholder");
  const timers = new Set();
  let pipelineRunning = false;

  function formatTime(date) {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    }).format(date).replace(/\b(am|pm)\b/i, function (meridiem) {
      return meridiem.toUpperCase();
    });
  }

  function updateClock() {
    const now = new Date();
    const datePart = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(now);
    clock.textContent = datePart + " | " + formatTime(now) + " IST";
    clock.dateTime = now.toISOString();
  }

  function setAgentState(row, status, progress, syncText) {
    row.className = "agent-row agent-" + status.toLowerCase();
    row.dataset.status = status;
    row.dataset.progress = String(progress);
    row.querySelector(".status-pill").textContent = status === "Done" ? "✓ Done" :
      status === "Ready" ? "✓ Ready" :
      status === "Running" ? "◌ Running" :
      status === "Active" ? "≋ Active" : "◷ Queued";
    row.querySelector(".progress-bar").style.width = progress + "%";
    if (syncText) row.querySelector(".agent-sync b").textContent = syncText;
  }

  function schedule(callback, delay) {
    const timer = window.setTimeout(function () {
      timers.delete(timer);
      callback();
    }, delay);
    timers.add(timer);
  }

  function showDesk(deskId) {
    if (deskId === "master") {
      masterView.hidden = false;
      placeholder.hidden = true;
      placeholder.replaceChildren();
      return;
    }

    const details = window.StudioDeskModules && window.StudioDeskModules[deskId];
    if (!details) return;
    masterView.hidden = true;
    placeholder.hidden = false;
    placeholder.replaceChildren();

    const icon = document.createElement("span");
    icon.className = "placeholder-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = details.icon;

    const title = document.createElement("h1");
    title.textContent = details.title;
    const description = document.createElement("p");
    description.textContent = details.description;
    const tag = document.createElement("span");
    tag.className = "placeholder-tag";
    tag.textContent = "DESK MODULE READY";
    placeholder.append(icon, title, description, tag);
  }

  navButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      navButtons.forEach(function (navButton) {
        navButton.classList.remove("is-active");
        navButton.removeAttribute("aria-current");
      });
      button.classList.add("is-active");
      button.setAttribute("aria-current", "page");
      showDesk(button.dataset.desk);
      document.getElementById("desk-content").focus({ preventScroll: true });
    });
  });

  document.getElementById("lock-session").addEventListener("click", function () {
    window.PrinceAuth.lockSession();
  });

  document.getElementById("force-sync").addEventListener("click", function () {
    const time = formatTime(new Date()) + " IST";
    lastSyncTime.textContent = time;
    syncFeedback.classList.add("is-success");
    syncFeedback.setAttribute("aria-label", "All agents synced at " + time);
    syncFeedback.firstChild.textContent = "All agents synced: ";
    rows.forEach(function (row) {
      row.querySelector(".agent-sync b").textContent = "API Connected";
      row.classList.add("is-syncing");
    });
    window.setTimeout(function () {
      rows.forEach(function (row) { row.classList.remove("is-syncing"); });
    }, 850);
  });

  document.getElementById("run-pipeline").addEventListener("click", function (event) {
    if (pipelineRunning) return;
    pipelineRunning = true;
    const button = event.currentTarget;
    button.disabled = true;
    syncFeedback.classList.remove("is-success");
    syncFeedback.firstChild.textContent = "Pipeline running: ";
    rows.forEach(function (row) {
      setAgentState(row, "Queued", 8, "Waiting for pipeline");
    });

    const phases = [
      { status: "Running", progress: 35, text: "Preparing task..." },
      { status: "Active", progress: 68, text: "Processing..." },
      { status: "Done", progress: 100, text: "Synced to next agent" }
    ];
    const phaseDelay = 480;
    rows.forEach(function (row, rowIndex) {
      phases.forEach(function (phase, phaseIndex) {
        schedule(function () {
          setAgentState(row, phase.status, phase.progress, phase.text);
          if (rowIndex === rows.length - 1 && phaseIndex === phases.length - 1) {
            pipelineRunning = false;
            button.disabled = false;
            syncFeedback.firstChild.textContent = "Pipeline complete: ";
            lastSyncTime.textContent = formatTime(new Date()) + " IST";
          }
        }, ((rowIndex * phases.length) + phaseIndex + 1) * phaseDelay);
      });
    });
  });

  rows.forEach(function (row) {
    row.querySelector(".progress-bar").style.width = row.dataset.progress + "%";
  });
  updateClock();
  window.setInterval(updateClock, 1000);
  lastSyncTime.textContent = formatTime(new Date()) + " IST";
}());
