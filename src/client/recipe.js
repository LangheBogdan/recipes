function initRecipePage() {
  const checkboxes = document.querySelectorAll("[data-ingredient-check]");
  for (const checkbox of checkboxes) {
    checkbox.addEventListener("change", () => {
      const item = checkbox.closest("li");
      if (item) {
        item.classList.toggle("is-checked", checkbox.checked);
      }
    });
  }

  const stepButtons = document.querySelectorAll("[data-step-item]");
  for (const btn of stepButtons) {
    btn.addEventListener("click", () => {
      const nextPressed = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", nextPressed ? "true" : "false");
      const item = btn.closest("li");
      if (item) {
        item.classList.toggle("is-done", nextPressed);
      }
    });
  }

  const printBtn = document.querySelector("[data-print-btn]");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }

  const shareBtn = document.querySelector("[data-share-btn]");
  const toast = document.querySelector("[data-toast]");
  const toastMessage = document.querySelector("[data-toast-message]");
  const liveRegion = document.querySelector("[data-live-status]");
  let toastTimer = null;

  function hideToast() {
    if (!toast) return;
    toast.classList.remove("is-visible");
    if (typeof toast.hidePopover === "function" && toast.hasAttribute("popover")) {
      try {
        if (toast.matches(":popover-open")) {
          toast.hidePopover();
        }
      } catch {
        // Fallback already handled via class removal
      }
    }
  }

  function showToast(message) {
    if (!toast || !toastMessage) return;
    toastMessage.textContent = message;

    if (typeof document.ariaNotify === "function") {
      document.ariaNotify(message);
    } else if (liveRegion) {
      liveRegion.textContent = "";
      window.requestAnimationFrame(() => {
        liveRegion.textContent = message;
      });
    }

    toast.classList.add("is-visible");
    if (typeof toast.showPopover === "function" && toast.hasAttribute("popover")) {
      try {
        toast.showPopover();
      } catch {
        // Fallback already handled via class
      }
    }

    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      if (toast.contains(document.activeElement)) return;
      hideToast();
    }, 2400);
  }

  if (toast) {
    toast.addEventListener("focusout", () => {
      if (!toast.contains(document.activeElement)) {
        if (toastTimer) window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(hideToast, 1200);
      }
    });
    const closeBtn = toast.querySelector("[data-toast-close]");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        if (toastTimer) window.clearTimeout(toastTimer);
        hideToast();
        shareBtn?.focus();
      });
    }
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const shareData = {
        title: document.title,
        url: window.location.href,
      };

      if (typeof navigator.share === "function") {
        try {
          await navigator.share(shareData);
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }

      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Link copied");
      } catch {
        showToast("Copy link from address bar");
      }
    });
  }
}

initRecipePage();
