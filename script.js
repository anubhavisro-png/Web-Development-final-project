const STORAGE_KEY = "sporty-inventory-v1";

const initialItems = [
    {
        id: "cricket-bat",
        name: "Cricket Bat",
        icon: "🏏",
        description: "Quality wooden bat for practice and match days.",
        total: 12,
        available: 8,
        issuePeriod: 7
    },
    {
        id: "football",
        name: "Football",
        icon: "⚽",
        description: "A durable, all-weather ball for the field.",
        total: 16,
        available: 14,
        issuePeriod: 3
    },
    {
        id: "basketball",
        name: "Basketball",
        icon: "🏀",
        description: "Official-size ball, ready for the court.",
        total: 12,
        available: 8,
        issuePeriod: 3
    },
    {
        id: "badminton-racket",
        name: "Badminton Racket",
        icon: "🏸",
        description: "Lightweight racket for a quick game or practice.",
        total: 8,
        available: 6,
        issuePeriod: 3
    }
];

const elements = {
    menuButton: document.getElementById("menuBtn"),
    navbar: document.getElementById("navbar"),
    heroSearchForm: document.getElementById("heroSearchForm"),
    heroSearch: document.getElementById("heroSearch"),
    searchInput: document.getElementById("searchInput"),
    equipmentList: document.getElementById("equipmentList"),
    emptyState: document.getElementById("emptyState"),
    totalCount: document.getElementById("totalCount"),
    availableCount: document.getElementById("availableCount"),
    issuedCount: document.getElementById("issuedCount"),
    issueForm: document.getElementById("issueForm"),
    studentName: document.getElementById("studentName"),
    mobile: document.getElementById("mobile"),
    equipmentSelect: document.getElementById("equipmentSelect"),
    equipmentDetails: document.getElementById("equipmentDetails"),
    loanList: document.getElementById("loanList"),
    activityEmpty: document.getElementById("activityEmpty"),
    notice: document.getElementById("notice")
};

let items = initialItems.map((item) => ({ ...item }));
let loans = [];
let selectedItemId = items[0].id;
let noticeTimer;

function isValidSavedState(value) {
    if (!value || !Array.isArray(value.items) || !Array.isArray(value.loans)) {
        return false;
    }

    const savedItems = new Map(value.items.map((item) => [item.id, item]));
    if (savedItems.size !== initialItems.length) {
        return false;
    }

    const validItems = initialItems.every((initialItem) => {
        const savedItem = savedItems.get(initialItem.id);
        return savedItem
            && savedItem.total === initialItem.total
            && Number.isInteger(savedItem.available)
            && savedItem.available >= 0
            && savedItem.available <= savedItem.total;
    });

    const validLoans = value.loans.every((loan) => {
        return loan
            && typeof loan.id === "string"
            && typeof loan.name === "string"
            && typeof loan.mobile === "string"
            && typeof loan.itemId === "string"
            && savedItems.has(loan.itemId)
            && typeof loan.itemName === "string"
            && typeof loan.issuedAt === "string"
            && (loan.returnedAt === null || typeof loan.returnedAt === "string");
    });

    return validItems && validLoans;
}

function showNotice(message) {
    elements.notice.textContent = message;
    elements.notice.classList.add("show");
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => {
        elements.notice.classList.remove("show");
    }, 4200);
}

function loadSavedState() {
    try {
        const savedText = window.localStorage.getItem(STORAGE_KEY);
        if (!savedText) {
            return;
        }

        const savedState = JSON.parse(savedText);
        if (!isValidSavedState(savedState)) {
            showNotice("Saved inventory data is invalid. The default inventory has been loaded.");
            return;
        }

        const savedItems = new Map(savedState.items.map((item) => [item.id, item]));
        items = initialItems.map((item) => ({
            ...item,
            available: savedItems.get(item.id).available
        }));
        loans = savedState.loans;
    } catch (error) {
        showNotice("Could not read saved inventory. The app will use the default inventory for this visit.");
    }
}

function saveState() {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, loans }));
        return true;
    } catch (error) {
        return false;
    }
}

function getStockStatus(item) {
    if (item.available === 0) {
        return { label: "Out of stock", className: "out" };
    }
    if (item.available <= 6) {
        return { label: "Low stock", className: "low" };
    }
    return { label: "Available", className: "" };
}

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

function renderStats() {
    const total = items.reduce((sum, item) => sum + item.total, 0);
    const available = items.reduce((sum, item) => sum + item.available, 0);
    elements.totalCount.textContent = String(total);
    elements.availableCount.textContent = String(available);
    elements.issuedCount.textContent = String(total - available);
}

function renderCatalogue() {
    const query = elements.searchInput.value.trim().toLocaleLowerCase();
    const matchingItems = items.filter((item) => {
        return `${item.name} ${item.description}`.toLocaleLowerCase().includes(query);
    });

    elements.equipmentList.replaceChildren();
    elements.emptyState.hidden = matchingItems.length > 0;

    matchingItems.forEach((item) => {
        const status = getStockStatus(item);
        const card = createElement("article", "item-card");
        const top = createElement("div", "item-card-top");
        top.append(
            createElement("span", "item-icon", item.icon),
            createElement("span", `stock-badge ${status.className}`.trim(), status.label)
        );
        card.append(top, createElement("h3", "", item.name));
        card.append(createElement("p", "", item.description));

        const bottom = createElement("div", "item-card-bottom");
        bottom.append(
            createElement("span", "", `${item.available} of ${item.total} available`)
        );
        const detailsButton = createElement("button", "detail-button", "View details");
        detailsButton.type = "button";
        detailsButton.dataset.detailsId = item.id;
        bottom.append(detailsButton);
        card.append(bottom);
        elements.equipmentList.append(card);
    });
}

function renderSelect() {
    const previousValue = elements.equipmentSelect.value;
    elements.equipmentSelect.replaceChildren();

    items.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.available > 0
            ? `${item.name} — ${item.available} available`
            : `${item.name} — out of stock`;
        option.disabled = item.available === 0;
        elements.equipmentSelect.append(option);
    });

    const previousItem = items.find((item) => item.id === previousValue && item.available > 0);
    const firstAvailable = items.find((item) => item.available > 0);
    if (previousItem || firstAvailable) {
        elements.equipmentSelect.value = (previousItem || firstAvailable).id;
    } else {
        elements.equipmentSelect.value = "";
    }
}

function renderDetails(itemId) {
    const item = items.find((entry) => entry.id === itemId) || items[0];
    selectedItemId = item.id;
    const issued = item.total - item.available;
    const wrapper = document.createElement("div");
    const intro = document.createElement("div");
    intro.append(
        createElement("span", "item-icon", item.icon),
        createElement("h3", "", item.name),
        createElement("p", "", item.description)
    );

    const metrics = createElement("div", "detail-metrics");
    [
        ["Total", item.total],
        ["Available", item.available],
        ["Issued", issued]
    ].forEach(([label, count]) => {
        const metric = createElement("div", "detail-metric");
        metric.append(
            createElement("strong", "", String(count)),
            createElement("span", "", label)
        );
        metrics.append(metric);
    });

    const note = createElement("p", "detail-note", `Maximum issue period: ${item.issuePeriod} ${item.issuePeriod === 1 ? "day" : "days"}. Please return equipment on time so others can enjoy it too.`);
    wrapper.append(intro, metrics, note);
    elements.equipmentDetails.replaceChildren(wrapper);
}

function formatDate(value) {
    return new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function renderLoans() {
    elements.loanList.replaceChildren();
    elements.activityEmpty.hidden = loans.length > 0;

    loans.slice().reverse().forEach((loan) => {
        const row = createElement("article", "loan-row");
        const info = document.createElement("div");
        info.append(
            createElement("strong", "", `${loan.itemName} — ${loan.name}`),
            createElement("p", "", `Issued ${formatDate(loan.issuedAt)}${loan.returnedAt ? ` · Returned ${formatDate(loan.returnedAt)}` : ""}`)
        );

        if (loan.returnedAt) {
            row.append(info, createElement("span", "returned-label", "Returned"));
        } else {
            const returnButton = createElement("button", "return-button", "Return item");
            returnButton.type = "button";
            returnButton.dataset.returnId = loan.id;
            row.append(info, returnButton);
        }
        elements.loanList.append(row);
    });
}

function renderApp() {
    renderStats();
    renderCatalogue();
    renderSelect();
    renderDetails(selectedItemId);
    renderLoans();
}

elements.menuButton.addEventListener("click", () => {
    const isExpanded = elements.menuButton.getAttribute("aria-expanded") === "true";
    elements.menuButton.setAttribute("aria-expanded", String(!isExpanded));
    elements.menuButton.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
    elements.navbar.classList.toggle("show", !isExpanded);
});

elements.navbar.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
        elements.navbar.classList.remove("show");
        elements.menuButton.setAttribute("aria-expanded", "false");
        elements.menuButton.setAttribute("aria-label", "Open navigation");
    }
});

elements.heroSearchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    elements.searchInput.value = elements.heroSearch.value;
    renderCatalogue();
    document.getElementById("catalogue").scrollIntoView({ behavior: "smooth" });
});

elements.searchInput.addEventListener("input", () => {
    elements.heroSearch.value = elements.searchInput.value;
    renderCatalogue();
});

elements.equipmentList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-details-id]");
    if (!button) {
        return;
    }
    renderDetails(button.dataset.detailsId);
    document.getElementById("details").scrollIntoView({ behavior: "smooth" });
});

elements.equipmentSelect.addEventListener("change", () => {
    renderDetails(elements.equipmentSelect.value);
});

elements.issueForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!elements.issueForm.reportValidity()) {
        return;
    }

    const item = items.find((entry) => entry.id === elements.equipmentSelect.value);
    if (!item || item.available < 1) {
        showNotice("That equipment is no longer available. Please choose another item.");
        renderApp();
        return;
    }

    item.available -= 1;
    loans.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: elements.studentName.value.trim(),
        mobile: elements.mobile.value,
        itemId: item.id,
        itemName: item.name,
        issuedAt: new Date().toISOString(),
        returnedAt: null
    });

    const saved = saveState();
    renderApp();
    elements.issueForm.reset();
    showNotice(saved
        ? `${item.name} issued successfully.`
        : `${item.name} issued for this visit, but changes could not be saved in this browser.`);
});

elements.loanList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-return-id]");
    if (!button) {
        return;
    }

    const loan = loans.find((entry) => entry.id === button.dataset.returnId && !entry.returnedAt);
    if (!loan) {
        showNotice("This loan has already been returned.");
        return;
    }

    const item = items.find((entry) => entry.id === loan.itemId);
    if (!item || item.available >= item.total) {
        showNotice("The inventory could not be updated for this return.");
        return;
    }

    item.available += 1;
    loan.returnedAt = new Date().toISOString();
    const saved = saveState();
    renderApp();
    showNotice(saved
        ? `${loan.itemName} returned successfully.`
        : `${loan.itemName} returned for this visit, but changes could not be saved in this browser.`);
});

loadSavedState();
renderApp();
