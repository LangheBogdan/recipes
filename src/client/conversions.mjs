import {
  convertToGrams,
  getConversionDataset,
} from "./conversions-data.mjs";
import { trackEvent } from "./analytics.mjs";
import { getClientLang, getClientMessages } from "./i18n.mjs";

function formatGrams(value) {
  return Number.isInteger(value) ? `${value} g` : `${value.toFixed(1)} g`;
}

function normalizeSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function populateDialog(dialog, dataset) {
  const ingredientSelect = dialog.querySelector("[data-conv-ingredient]");
  const unitSelect = dialog.querySelector("[data-conv-unit]");
  const tablesContainer = dialog.querySelector("[data-conv-tables]");
  const volumeBody = dialog.querySelector("[data-conv-volume-body]");
  const tipsList = dialog.querySelector("[data-conv-tips]");

  if (ingredientSelect && ingredientSelect.options.length === 0) {
    for (const group of dataset.groups) {
      const optgroup = document.createElement("optgroup");
      optgroup.label = group.category;
      for (const item of group.items) {
        const opt = document.createElement("option");
        opt.value = item.id;
        opt.textContent = item.name;
        optgroup.append(opt);
      }
      ingredientSelect.append(optgroup);
    }
  }

  if (unitSelect && unitSelect.options.length === 0) {
    for (const unit of dataset.units) {
      const opt = document.createElement("option");
      opt.value = unit.id;
      opt.textContent = unit.label;
      unitSelect.append(opt);
    }
  }

  if (tablesContainer && tablesContainer.childElementCount === 0) {
    for (const group of dataset.groups) {
      const section = document.createElement("section");
      section.className = "conv-group";

      const heading = document.createElement("h3");
      heading.className = "conv-group__title";
      heading.textContent = group.category;
      section.append(heading);

      const list = document.createElement("dl");
      list.className = "conv-list";
      for (const item of group.items) {
        const row = document.createElement("div");
        row.className = "conv-list__row";
        row.dataset.convSearch = normalizeSearch(
          `${group.category} ${item.name} ${item.note ?? ""}`,
        );

        const dt = document.createElement("dt");
        dt.className = "conv-list__term";
        dt.textContent = item.name;
        if (item.note) {
          const noteEl = document.createElement("span");
          noteEl.className = "conv-list__note";
          noteEl.textContent = item.note;
          dt.append(noteEl);
        }

        const dd = document.createElement("dd");
        dd.className = "conv-list__value tabular-nums";
        dd.textContent = item.display;

        row.append(dt, dd);
        list.append(row);
      }
      section.append(list);
      tablesContainer.append(section);
    }
  }

  if (volumeBody && volumeBody.childElementCount === 0) {
    for (const row of dataset.volumeReference) {
      const tr = document.createElement("tr");
      for (const val of [row.cup, row.tbsp, row.tsp, row.ml]) {
        const td = document.createElement("td");
        td.textContent = val;
        tr.append(td);
      }
      volumeBody.append(tr);
    }
  }

  if (tipsList && tipsList.childElementCount === 0) {
    for (const tip of dataset.tips) {
      const li = document.createElement("li");
      li.textContent = tip;
      tipsList.append(li);
    }
  }
}

export function initConversionDialog() {
  const dialog = document.getElementById("conversion-dialog");
  if (!dialog) return;

  const lang = getClientLang();
  const msg = getClientMessages(lang);
  const dataset = getConversionDataset(lang);

  populateDialog(dialog, dataset);

  const amountInput = dialog.querySelector("[data-conv-amount]");
  const unitSelect = dialog.querySelector("[data-conv-unit]");
  const ingredientSelect = dialog.querySelector("[data-conv-ingredient]");
  const resultEl = dialog.querySelector("[data-conv-result]");
  const roundedEl = dialog.querySelector("[data-conv-rounded]");
  const filterInput = dialog.querySelector("[data-conv-filter]");

  function updateCalculation() {
    if (!amountInput || !unitSelect || !ingredientSelect || !resultEl) return;
    const output = convertToGrams(
      ingredientSelect.value,
      amountInput.value,
      unitSelect.value,
    );
    if (!output) {
      resultEl.textContent = "—";
      if (roundedEl) roundedEl.textContent = msg.convInvalid;
      return;
    }

    resultEl.textContent = formatGrams(output.exactGrams);
    if (roundedEl) {
      roundedEl.textContent =
        output.roundedGrams !== output.exactGrams
          ? msg.convRounded(formatGrams(output.roundedGrams))
          : msg.convExact;
    }
  }

  amountInput?.addEventListener("input", updateCalculation);
  unitSelect?.addEventListener("change", updateCalculation);
  ingredientSelect?.addEventListener("change", updateCalculation);

  if (filterInput) {
    filterInput.addEventListener("input", () => {
      const q = normalizeSearch(filterInput.value.trim());
      for (const groupEl of dialog.querySelectorAll(".conv-group")) {
        let visibleCount = 0;
        for (const row of groupEl.querySelectorAll(".conv-list__row")) {
          const hay = row.dataset.convSearch ?? "";
          const match = !q || hay.includes(q);
          row.hidden = !match;
          if (match) visibleCount++;
        }
        groupEl.hidden = visibleCount === 0;
      }
    });
  }

  // Fallback light-dismiss for browsers without native <dialog closedby="any"> (e.g. Safari)
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (event) => {
      pressedOutside = isOutside(event);
    });
    dialog.addEventListener("pointerup", (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  }

  dialog.addEventListener("close", () => {
    dialog.returnValue = "";
  });

  for (const trigger of document.querySelectorAll("[data-open-conversions]")) {
    trigger.addEventListener("click", () => {
      updateCalculation();
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      trackEvent("open_conversion_guide", {
        source: trigger.getAttribute("data-open-conversions") || "unknown",
      });
    });
  }

  updateCalculation();
}
