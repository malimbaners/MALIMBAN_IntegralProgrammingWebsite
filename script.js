"use strict";

const closureNotice = document.querySelector("#closure-notice");
const menuButton = document.querySelector(".menu-button");
const menuLabel = document.querySelector(".menu-label");
const navigation = document.querySelector("#primary-navigation");
const searchInput = document.querySelector("#collection-search");
const exhibitCards = [...document.querySelectorAll(".exhibit-card")];
const resultStatus = document.querySelector("#result-status");
const emptyState = document.querySelector("#empty-state");
const bookingForm = document.querySelector("#booking-form");
const nameInput = document.querySelector("#visitor-name");
const dateInput = document.querySelector("#visit-date");
const nameError = document.querySelector("#name-error");
const dateError = document.querySelector("#date-error");
const errorSummary = document.querySelector("#form-error-summary");
const emailInput = document.querySelector("#visitor-email");
const emailError = document.querySelector("#email-error");
const bookingStatus = document.querySelector("#booking-status");
const SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbxUgoCQGjSWbY1mN8f5T-Ox8tDfrS-XFjXUlJllDhoWqcT71X_pMCIZ3b4mGhj0ebob/exec";

// Nielsen #1: remove expired closure information so the page always reflects current status.
if (closureNotice) {
  const endDateValue = closureNotice.dataset.endDate;
  const endDate = endDateValue ? new Date(`${endDateValue}T23:59:59`) : null;

  if (endDate && !Number.isNaN(endDate.getTime()) && new Date() > endDate) {
    closureNotice.remove();
  }
}

// Nielsen #3: users can open and close navigation, and Escape always restores control.
function closeMenu() {
  if (!menuButton || !navigation) return;
  menuButton.setAttribute("aria-expanded", "false");
  if (menuLabel) menuLabel.textContent = "Menu";
  navigation.classList.remove("is-open");
  document.body.classList.remove("menu-open");
}

menuButton?.addEventListener("click", () => {
  const willOpen = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(willOpen));
  if (menuLabel) menuLabel.textContent = willOpen ? "Close" : "Menu";
  navigation?.classList.toggle("is-open", willOpen);
  document.body.classList.toggle("menu-open", willOpen);
});

navigation?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuButton.focus();
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth >= 900) closeMenu();
});

// Nielsen #6: filtering uses words already visible on the exhibit cards, reducing recall.
searchInput?.addEventListener("input", () => {
  const query = searchInput.value.trim().toLocaleLowerCase();
  let visibleCount = 0;

  exhibitCards.forEach((card) => {
    const matches = card.dataset.search.includes(query);
    card.hidden = !matches;
    if (matches) visibleCount += 1;
  });

  if (resultStatus) {
    resultStatus.textContent = `Showing ${visibleCount} ${
      visibleCount === 1 ? "exhibit" : "exhibits"
    }`;
  }
  if (emptyState) emptyState.hidden = visibleCount !== 0;
});

function getTodayValue() {
  const today = new Date();
  const timezoneOffset = today.getTimezoneOffset() * 60_000;
  return new Date(today.getTime() - timezoneOffset).toISOString().split("T")[0];
}

if (dateInput) {
  // Nielsen #5: the browser date picker blocks past dates before submission.
  dateInput.min = getTodayValue();
}

function showFieldError(input, errorElement, message) {
  input.setAttribute("aria-invalid", String(Boolean(message)));
  errorElement.textContent = message;
}

function validateForm() {
  const errors = [];
  const name = nameInput.value.trim();
  const selectedDate = dateInput.value;
  const today = getTodayValue();

  const currentNameError = name ? "" : "Enter your name so the museum knows who is booking.";
  let currentDateError = "";

  if (!selectedDate) {
    currentDateError = "Choose a preferred visit date.";
  } else if (selectedDate < today) {
    currentDateError = "Choose today or a future date; past dates cannot be booked.";
  }

  const currentEmailError =
    emailInput.value.trim() && emailInput.validity.valid ? "" : "Enter a valid email, like name@example.com.";
  showFieldError(emailInput, emailError, currentEmailError);
  if (currentEmailError) errors.push(currentEmailError);
  showFieldError(nameInput, nameError, currentNameError);
  showFieldError(dateInput, dateError, currentDateError);

  if (currentNameError) errors.push(currentNameError);
  if (currentDateError) errors.push(currentDateError);

  // Nielsen #9: plain-language errors identify the issue and the exact recovery step.
  errorSummary.hidden = errors.length === 0;
  errorSummary.textContent =
    errors.length > 0
      ? `Please correct ${errors.length === 1 ? "this field" : "the highlighted fields"} before continuing.`
      : "";

  return errors.length === 0;
}

nameInput?.addEventListener("input", () => {
  if (nameInput.getAttribute("aria-invalid") === "true") validateForm();
});

dateInput?.addEventListener("change", () => {
  if (dateInput.getAttribute("aria-invalid") === "true") validateForm();
});

emailInput?.addEventListener("input", () => {
  if (emailInput.getAttribute("aria-invalid") === "true") validateForm();
});

bookingForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  bookingStatus.textContent = "";

  if (!validateForm()) {
    bookingForm.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }

  // Nielsen #1: show that the request is being sent, and block double submissions.
  const button = bookingForm.querySelector(".form-submit");
  button.disabled = true;
  bookingStatus.textContent = "Sending…";

  try {
    // Apps Script does not allow the page to read its reply, hence "no-cors".
    await fetch(SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      body: new URLSearchParams({ name: nameInput.value.trim(), email: emailInput.value.trim() }),
    });
    bookingForm.reset();
    bookingStatus.textContent = "Request sent. Check your inbox or spam folder for our reply.";
  } catch {
    // Nielsen #9: say what went wrong and what to do next.
    bookingStatus.textContent = "Could not send. Check your internet connection and try again.";
  } finally {
    button.disabled = false;
  }
});