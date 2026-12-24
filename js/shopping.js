"use strict";

/* ===== Shopping lists and checkout invoices ===== */
function shoppingTotal(trip) {
  return trip.items.reduce((total, item) => total + (item.checked && Number.isSafeInteger(item.price) ? item.price : 0), 0);
}

function shoppingChecked(trip) {
  return trip.items.filter((item) => item.checked);
}

function shoppingUnavailable(trip) {
  return trip.items.filter((item) => item.unavailable);
}

function shoppingInvoice(trip) {
  const purchased = shoppingChecked(trip);
  const unavailable = shoppingUnavailable(trip);
  const total = shoppingTotal(trip);
  const missingPrices = purchased.filter((item) => !Number.isSafeInteger(item.price)).length;
  return `<div class="invoice-print">
    <header class="invoice-heading">
      <span class="eyebrow">SHOPPING INVOICE</span>
      <h2>${esc(trip.storeName || "Market purchase")}</h2>
      <p>${esc(trip.title)}</p>
    </header>
    <div class="invoice-meta"><span>Invoice <strong>${esc(trip.id.slice(0, 8).toUpperCase())}</strong></span><span>Checked out <strong>${esc(fmtDateTime(trip.completedAt))}</strong></span></div>
    <table class="invoice-table">
      <thead><tr><th>Item</th><th class="invoice-amount">Price</th></tr></thead>
      <tbody>${purchased.length ? purchased.map((item) => `<tr><td>${esc(item.name)}</td><td class="invoice-amount">${Number.isSafeInteger(item.price) ? fmtMoney(item.price) : `<span class="muted">Not recorded</span>`}</td></tr>`).join("") : `<tr><td colspan="2" class="muted">No purchased items recorded.</td></tr>`}</tbody>
      <tfoot><tr><th>Total recorded</th><th class="invoice-amount">${fmtMoney(total)}</th></tr></tfoot>
    </table>
    ${missingPrices ? `<p class="invoice-note">${plural(missingPrices, "purchased item")} ${missingPrices === 1 ? "has" : "have"} no price recorded and ${missingPrices === 1 ? "is" : "are"} not included in the total.</p>` : ""}
    ${unavailable.length ? `<section class="invoice-unavailable"><h3>Unavailable · not purchased</h3><ul>${unavailable.map((item) => `<li>${esc(item.name)}</li>`).join("")}</ul></section>` : ""}
    <p class="invoice-footer">Thank you for shopping · LifeKS</p>
  </div>`;
}

function shoppingItemRow(trip, item) {
  return `<div class="row shopping-item${item.checked ? " is-done" : ""}${item.unavailable ? " is-unavailable" : ""}">
    <button class="check${item.checked ? " is-on" : ""}" type="button" data-action="shopping-item-toggle" data-id="${trip.id}" data-item-id="${item.id}" aria-label="${item.checked ? "Uncheck" : "Check"} ${esc(item.name)}" aria-pressed="${item.checked}">${item.checked ? icon("check") : ""}</button>
    <div class="row-main"><strong>${esc(item.name)}</strong><small>${item.checked ? "Purchased" : item.unavailable ? "Not available · Not purchased" : "Not purchased"}${item.checked && Number.isSafeInteger(item.price) ? ` · ${fmtMoney(item.price)}` : ""}</small></div>
    <div class="row-actions">
      ${item.checked ? `<button class="button button-outline button-sm" data-action="shopping-item-price" data-id="${trip.id}" data-item-id="${item.id}">${Number.isSafeInteger(item.price) ? "Edit price" : "Add price"}</button>` : ""}
      ${!item.checked ? `<button class="button button-outline button-sm" data-action="shopping-item-availability" data-id="${trip.id}" data-item-id="${item.id}">${item.unavailable ? "Mark available" : "Mark unavailable"}</button>` : ""}
      <button class="icon-button" data-action="shopping-item-edit" data-id="${trip.id}" data-item-id="${item.id}" aria-label="Edit ${esc(item.name)}">${icon("pencil")}</button>
      <button class="icon-button is-danger" data-action="shopping-item-delete" data-id="${trip.id}" data-item-id="${item.id}" aria-label="Delete ${esc(item.name)}">${icon("trash-2")}</button>
    </div>
  </div>`;
}

function shoppingHistoryRow(trip) {
  const purchased = shoppingChecked(trip);
  const unavailable = shoppingUnavailable(trip);
  const total = shoppingTotal(trip);
  return `<div class="row">
    <div class="row-main"><strong>${esc(trip.storeName || trip.title)}</strong><small>${esc(fmtDateTime(trip.completedAt))} · ${plural(purchased.length, "item")} · ${fmtMoney(total)}${unavailable.length ? ` · ${plural(unavailable.length, "unavailable item")}` : ""}${trip.storeName ? ` · ${esc(trip.title)}` : ""}</small></div>
    <button class="button button-outline button-sm" data-action="shopping-invoice" data-id="${trip.id}">${icon("receipt-text")} Invoice</button>
    <button class="icon-button is-danger" data-action="shopping-delete" data-id="${trip.id}" aria-label="Delete ${esc(trip.title)} invoice">${icon("trash-2")}</button>
  </div>`;
}

PAGES.shopping = {
  title: "Shopping Lists",
  render() {
    const active = db.shoppingTrips.find((trip) => trip.status === "active");
    const records = db.shoppingTrips.filter((trip) => trip.status === "completed").slice().sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const recordedSpend = records.reduce((sum, trip) => sum + shoppingTotal(trip), 0);
    if (ui.shopping && ui.shopping.invoiceId) {
      const invoice = records.find((trip) => trip.id === ui.shopping.invoiceId);
      if (invoice) return storageBanner() + pageHeader("PAST PURCHASE", "Shopping invoice", "Your saved checkout record. Prices you did not enter are excluded from the recorded total.",
        `<button class="button button-outline" data-action="shopping-invoice-back">${icon("arrow-left")} Back to lists</button><button class="button button-primary" data-action="shopping-print">${icon("printer")} Print invoice</button>`) +
        `<article class="card invoice-card">${shoppingInvoice(invoice)}</article>`;
      ui.shopping.invoiceId = "";
    }

    const actions = active
      ? `<button class="button button-outline" data-action="shopping-list-edit" data-id="${active.id}">${icon("pencil")} Edit list</button><button class="button button-primary" data-action="shopping-item-add" data-id="${active.id}">${icon("plus")} Add item</button>`
      : `<button class="button button-primary" data-action="shopping-list-add">${icon("plus")} New shopping list</button>`;
    const listContent = active
      ? `<div class="card">
          <div class="card-head"><div><h2>${esc(active.title)}</h2><p class="muted" style="margin:3px 0 0">${esc(active.storeName || "Store name not set")}</p></div><span class="pill">${shoppingChecked(active).length} of ${active.items.length} purchased</span></div>
          <div class="stat-row"><div class="stat"><small>Purchased items</small><strong>${shoppingChecked(active).length} / ${active.items.length}</strong></div><div class="stat"><small>Unavailable items</small><strong>${shoppingUnavailable(active).length}</strong></div><div class="stat"><small>Recorded so far</small><strong>${fmtMoney(shoppingTotal(active))}</strong></div></div>
          ${active.items.length ? `<div class="list">${active.items.map((item) => shoppingItemRow(active, item)).join("")}</div>` : emptyCard("Add items to make your shopping checklist.")}
          <div class="shopping-checkout"><p class="muted">Checked items go on the invoice. Unavailable items are listed separately as not purchased; items without a price are excluded from the total.</p>
            <div class="title-actions"><button class="button button-outline button-sm" data-action="shopping-list-delete" data-id="${active.id}">${icon("trash-2")} Delete list</button><button class="button button-primary" data-action="shopping-checkout" data-id="${active.id}"${active.items.some((item) => item.checked || item.unavailable) ? "" : " disabled"}>${icon("receipt-text")} Check out</button></div>
          </div>
        </div>`
      : emptyCard("No active shopping list. Start one before you go to the market.", `<button class="button button-primary button-sm" data-action="shopping-list-add">${icon("plus")} Create a shopping list</button>`);
    return storageBanner() + pageHeader("MARKET CHECKLIST", "Shopping lists", "Add what you need, check off purchased items, enter their prices, then check out to save a supermarket-style invoice.", actions) +
      `<div class="stat-row"><div class="stat"><small>Saved invoices</small><strong>${records.length}</strong></div><div class="stat"><small>Total recorded spend</small><strong>${fmtMoney(recordedSpend)}</strong></div></div>
      <div class="stack">${listContent}${records.length ? `<div class="card"><div class="card-head"><h2>Checkout history</h2></div><div class="list">${records.map(shoppingHistoryRow).join("")}</div></div>` : `<div class="card"><div class="card-head"><h2>Checkout history</h2></div>${emptyCard("Your completed shopping trips and invoices will be saved here.")}</div>`}</div>`;
  }
};

function openShoppingListForm(existing) {
  openForm({
    title: existing ? "Edit shopping list" : "New shopping list",
    fields: [
      { name: "title", label: "List name", required: true, max: 80 },
      { name: "storeName", label: "Shop or supermarket name (optional)", max: 100 }
    ],
    values: existing ? existing : { title: `Market · ${todayKey()}`, storeName: "" },
    onSubmit(values) {
      if (existing) {
        if (!commit(["shoppingTrips"], () => {
          existing.title = values.title;
          existing.storeName = values.storeName;
        })) return false;
        showToast("Shopping list updated.");
      } else {
        if (!commit(["shoppingTrips"], () => {
          db.shoppingTrips.push({ id: uid(), title: values.title, storeName: values.storeName, status: "active", items: [], createdAt: new Date().toISOString(), completedAt: null });
        })) return false;
        showToast("Shopping list created.");
      }
      renderPage();
      return true;
    }
  });
}

function openShoppingItemForm(trip, existing) {
  openForm({
    title: existing ? "Edit shopping item" : "Add shopping item",
    fields: [{ name: "name", label: "Item name", required: true, max: 100 }],
    values: existing || {},
    onSubmit(values) {
      if (!commit(["shoppingTrips"], () => {
        if (existing) existing.name = values.name;
        else trip.items.push({ id: uid(), name: values.name, checked: false, unavailable: false, price: null });
      })) return false;
      showToast(existing ? "Item updated." : "Item added.");
      renderPage();
      return true;
    }
  });
}

function openShoppingPriceForm(trip, item) {
  openForm({
    title: `Price · ${item.name}`,
    intro: "Enter the price you paid. Leave it empty if you do not want to include a price in the invoice total.",
    fields: [{ name: "price", label: "Price paid (optional)", type: "money" }],
    values: { price: Number.isSafeInteger(item.price) ? minorToInput(item.price) : "" },
    validate(values) {
      if (values.price && parseMoney(values.price) === null) return "Enter a valid amount with up to two decimal places.";
      return "";
    },
    onSubmit(values) {
      const price = values.price ? parseMoney(values.price) : null;
      if (!commit(["shoppingTrips"], () => { item.price = price; })) return false;
      showToast(price === null ? "Item price cleared." : "Item price saved.");
      renderPage();
      return true;
    }
  });
}

ACTIONS["shopping-list-add"] = () => {
  if (!db.shoppingTrips.some((trip) => trip.status === "active")) openShoppingListForm();
};
ACTIONS["shopping-list-edit"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  if (trip) openShoppingListForm(trip);
};
ACTIONS["shopping-item-add"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  if (trip) openShoppingItemForm(trip);
};
ACTIONS["shopping-item-edit"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  const item = trip && trip.items.find((entry) => entry.id === el.dataset.itemId);
  if (trip && item) openShoppingItemForm(trip, item);
};
ACTIONS["shopping-item-price"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  const item = trip && trip.items.find((entry) => entry.id === el.dataset.itemId && entry.checked);
  if (trip && item) openShoppingPriceForm(trip, item);
};
ACTIONS["shopping-item-toggle"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  const item = trip && trip.items.find((entry) => entry.id === el.dataset.itemId);
  if (!trip || !item) return;
  if (!commit(["shoppingTrips"], () => {
    item.checked = !item.checked;
    item.unavailable = false;
  })) return;
  renderPage();
};
ACTIONS["shopping-item-availability"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  const item = trip && trip.items.find((entry) => entry.id === el.dataset.itemId && !entry.checked);
  if (!trip || !item) return;
  if (!commit(["shoppingTrips"], () => { item.unavailable = !item.unavailable; })) return;
  showToast(item.unavailable ? "Item marked unavailable." : "Item marked available.");
  renderPage();
};
ACTIONS["shopping-item-delete"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  if (!trip || !trip.items.some((item) => item.id === el.dataset.itemId)) return;
  askConfirm({ title: "Delete shopping item?", message: "This item will be removed from the current list.", confirmLabel: "Delete", onConfirm() {
    if (!commit(["shoppingTrips"], () => { trip.items = trip.items.filter((item) => item.id !== el.dataset.itemId); })) return false;
    showToast("Item deleted.");
    renderPage();
  } });
};
ACTIONS["shopping-list-delete"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  if (!trip) return;
  askConfirm({ title: "Delete shopping list?", message: `“${trip.title}” and its checklist will be deleted.`, confirmLabel: "Delete", onConfirm() {
    if (!commit(["shoppingTrips"], () => { db.shoppingTrips = db.shoppingTrips.filter((item) => item.id !== trip.id); })) return false;
    showToast("Shopping list deleted.");
    renderPage();
  } });
};
ACTIONS["shopping-checkout"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "active");
  if (!trip) return;
  const purchased = shoppingChecked(trip);
  const unavailable = shoppingUnavailable(trip);
  if (!purchased.length && !unavailable.length) return;
  const noPrice = purchased.filter((item) => !Number.isSafeInteger(item.price)).length;
  const message = `${plural(purchased.length, "purchased item")} will be saved with a recorded total of ${fmtMoney(shoppingTotal(trip))}.${noPrice ? ` ${plural(noPrice, "item")} has no price and will not be included in the total.` : ""}${unavailable.length ? ` ${plural(unavailable.length, "unavailable item")} will be listed separately as not purchased.` : ""} Other unchecked items will not be listed.`;
  askConfirm({ title: "Check out and save invoice?", message, confirmLabel: "Check out", danger: false, onConfirm() {
    const completedAt = new Date().toISOString();
    if (!commit(["shoppingTrips"], () => {
      trip.status = "completed";
      trip.completedAt = completedAt;
    })) return false;
    ui.shopping = Object.assign({}, ui.shopping, { invoiceId: trip.id });
    showToast("Shopping invoice saved.");
    renderPage();
  } });
};
ACTIONS["shopping-invoice"] = (el) => {
  if (db.shoppingTrips.some((trip) => trip.id === el.dataset.id && trip.status === "completed")) {
    ui.shopping = Object.assign({}, ui.shopping, { invoiceId: el.dataset.id });
    renderPage();
  }
};
ACTIONS["shopping-invoice-back"] = () => {
  ui.shopping = Object.assign({}, ui.shopping, { invoiceId: "" });
  renderPage();
};
ACTIONS["shopping-print"] = () => window.print();
ACTIONS["shopping-delete"] = (el) => {
  const trip = db.shoppingTrips.find((item) => item.id === el.dataset.id && item.status === "completed");
  if (!trip) return;
  askConfirm({ title: "Delete shopping invoice?", message: `The saved invoice for “${trip.title}” will be permanently deleted.`, confirmLabel: "Delete", onConfirm() {
    if (!commit(["shoppingTrips"], () => { db.shoppingTrips = db.shoppingTrips.filter((item) => item.id !== trip.id); })) return false;
    showToast("Shopping invoice deleted.");
    renderPage();
  } });
};
