// =============================================================================
// main.js
// -----------------------------------------------------------------------------
// Purpose:
//   Shared frontend logic for the Railway Reservation System. Talks to the
//   C++ Crow backend over the /api/* REST routes and renders results into
//   each page. Split by page using simple element-existence checks so one
//   file can serve every page without a build step.
// =============================================================================

const API_BASE = ""; // Same origin (Crow serves both frontend and API).

// -----------------------------------------------------------------------------
// Utility: highlight the active nav link based on the current page.
// -----------------------------------------------------------------------------
function highlightActiveNav() {
    const current = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".navbar-railway .nav-link").forEach((link) => {
        const href = link.getAttribute("href");
        if (href === current) {
            link.classList.add("active");
        }
    });
}

// -----------------------------------------------------------------------------
// Utility: returns a Bootstrap/CSS class describing seat availability level.
// -----------------------------------------------------------------------------
function seatLevelClass(seats) {
    if (seats <= 0) return "low";
    if (seats < 20) return "mid";
    return "high";
}

// -----------------------------------------------------------------------------
// Renders one train result as a "departure board" tile.
// -----------------------------------------------------------------------------
function renderTrainTile(train) {
    const seatsClass = seatLevelClass(train.seatsAvailable);
    const disabled = train.seatsAvailable <= 0 ? "disabled" : "";
    const seatLabel = train.seatsAvailable <= 0 ? "Sold Out" : `${train.seatsAvailable} seats left`;

    return `
        <div class="train-tile">
            <div>
                <span class="train-number-badge">#${train.trainNumber}</span>
                <div class="train-name">${train.trainName}</div>
                <div class="text-muted small">${train.source} &rarr; ${train.destination}</div>
            </div>
            <div class="train-times">
                <span>${train.departureTime}</span>
                <i class="fa-solid fa-arrow-right-long text-muted"></i>
                <span>${train.arrivalTime}</span>
            </div>
            <div class="d-flex flex-column align-items-start align-items-md-end gap-2 book-btn-wrap">
                <span class="seats-pill ${seatsClass}">${seatLabel}</span>
                <button class="btn btn-railway-primary btn-sm" ${disabled}
                    onclick="goToBooking('${train.trainNumber}', '${train.trainName}', '${train.source}', '${train.destination}', '${train.departureTime}', '${train.arrivalTime}')">
                    Book Now
                </button>
            </div>
        </div>
    `;
}

// -----------------------------------------------------------------------------
// Navigates to the booking page, passing the chosen train via the URL query
// string (kept intentionally simple: no backend session state needed).
// -----------------------------------------------------------------------------
function goToBooking(trainNumber, trainName, source, destination, departureTime, arrivalTime) {
    const params = new URLSearchParams({
        trainNumber, trainName, source, destination, departureTime, arrivalTime
    });
    window.location.href = `book.html?${params.toString()}`;
}

// -----------------------------------------------------------------------------
// SEARCH PAGE LOGIC
// -----------------------------------------------------------------------------
function initSearchPage() {
    const form = document.getElementById("searchForm");
    if (!form) return;

    const resultsContainer = document.getElementById("searchResults");
    const emptyState = document.getElementById("searchEmptyState");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const source = document.getElementById("sourceInput").value.trim();
        const destination = document.getElementById("destinationInput").value.trim();

        if (!source || !destination) return;

        resultsContainer.innerHTML = `<div class="text-center py-4"><div class="spinner-border text-primary"></div></div>`;
        emptyState.classList.add("d-none");

        try {
            const res = await fetch(`/api/trains/search?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}`);
            const trains = await res.json();

            if (!Array.isArray(trains) || trains.length === 0) {
                resultsContainer.innerHTML = "";
                emptyState.classList.remove("d-none");
                return;
            }

            resultsContainer.innerHTML = trains.map(renderTrainTile).join("");
        } catch (err) {
            resultsContainer.innerHTML = `<div class="alert-railway-error">Could not reach the server. Please make sure the backend is running.</div>`;
        }
    });
}

// -----------------------------------------------------------------------------
// BOOK TICKET PAGE LOGIC
// -----------------------------------------------------------------------------
function initBookPage() {
    const form = document.getElementById("bookForm");
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const trainNumber = params.get("trainNumber") || "";
    const trainName = params.get("trainName") || "";
    const source = params.get("source") || "";
    const destination = params.get("destination") || "";
    const departureTime = params.get("departureTime") || "";
    const arrivalTime = params.get("arrivalTime") || "";

    const summaryBox = document.getElementById("selectedTrainSummary");
    if (trainNumber) {
        summaryBox.innerHTML = `
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                    <span class="train-number-badge">#${trainNumber}</span>
                    <div class="train-name mt-1">${trainName}</div>
                    <div class="text-muted small">${source} &rarr; ${destination}</div>
                </div>
                <div class="train-times">
                    <span>${departureTime}</span>
                    <i class="fa-solid fa-arrow-right-long text-muted"></i>
                    <span>${arrivalTime}</span>
                </div>
            </div>
        `;
    } else {
        summaryBox.innerHTML = `<div class="text-muted">No train selected. Please choose a train from the <a href="search.html">Search Trains</a> page first.</div>`;
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (!trainNumber) {
            alert("Please select a train from the Search Trains page before booking.");
            return;
        }

        const payload = {
            trainNumber,
            passengerName: document.getElementById("passengerName").value.trim(),
            age: parseInt(document.getElementById("passengerAge").value, 10),
            gender: document.getElementById("passengerGender").value,
            phone: document.getElementById("passengerPhone").value.trim(),
            journeyDate: document.getElementById("journeyDate").value
        };

        const submitBtn = form.querySelector("button[type='submit']");
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm"></span> Booking...`;

        try {
            const res = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (!res.ok) {
                showBookingResult(false, data.error || "Booking failed.", null, trainName, source, destination);
                return;
            }

            showBookingResult(true, "Your ticket has been booked successfully.", payload.passengerName, trainName, source, destination);
            form.reset();
        } catch (err) {
            showBookingResult(false, "Could not reach the server. Please make sure the backend is running.", null, trainName, source, destination);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `Book Ticket`;
        }
    });
}

function showBookingResult(success, message, passengerName, trainName, source, destination) {
    const resultBox = document.getElementById("bookingResult");
    const formCard = document.getElementById("bookFormCard");

    if (success) {
        resultBox.innerHTML = `
            <div class="alert-railway-success text-center">
                <i class="fa-solid fa-circle-check fa-2x mb-3"></i>
                <h4>Booking Successful</h4>
                <p class="mb-1"><strong>Passenger:</strong> ${passengerName}</p>
                <p class="mb-1"><strong>Train:</strong> ${trainName}</p>
                <p class="mb-1"><strong>Journey:</strong> ${source} &rarr; ${destination}</p>
                <p class="mb-3"><strong>Status:</strong> Confirmed</p>
                <a href="mybookings.html" class="btn btn-railway-primary btn-sm">View My Bookings</a>
            </div>
        `;
    } else {
        resultBox.innerHTML = `
            <div class="alert-railway-error text-center">
                <i class="fa-solid fa-circle-exclamation fa-2x mb-3"></i>
                <h4>Booking Failed</h4>
                <p class="mb-0">${message}</p>
            </div>
        `;
    }

    resultBox.classList.remove("d-none");
    formCard.scrollIntoView({ behavior: "smooth", block: "start" });
}

// -----------------------------------------------------------------------------
// MY BOOKINGS PAGE LOGIC
// -----------------------------------------------------------------------------
function initMyBookingsPage() {
    const tableBody = document.getElementById("bookingsTableBody");
    if (!tableBody) return;

    async function loadBookings() {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4"><div class="spinner-border text-primary"></div></td></tr>`;

        try {
            const res = await fetch("/api/bookings");
            const bookings = await res.json();

            if (!Array.isArray(bookings) || bookings.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><i class="fa-solid fa-ticket"></i><p>No bookings yet. Search for a train and book your first ticket!</p></div></td></tr>`;
                return;
            }

            tableBody.innerHTML = bookings.map((b) => `
                <tr>
                    <td><strong>${b.passenger.name}</strong><div class="text-muted small">${b.passenger.age} yrs, ${b.passenger.gender}</div></td>
                    <td>${b.train.trainName}<div class="text-muted small">#${b.train.trainNumber}</div></td>
                    <td>${b.train.source} &rarr; ${b.train.destination}<div class="text-muted small">${b.journeyDate || "N/A"}</div></td>
                    <td><span class="status-badge ${b.status.toLowerCase()}">${b.status}</span></td>
                    <td>
                        <button class="btn btn-outline-danger btn-sm" onclick="deleteBooking('${b.bookingId}')">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </td>
                </tr>
            `).join("");
        } catch (err) {
            tableBody.innerHTML = `<tr><td colspan="5"><div class="alert-railway-error">Could not reach the server. Please make sure the backend is running.</div></td></tr>`;
        }
    }

    window.deleteBooking = async function (bookingId) {
        if (!confirm("Are you sure you want to delete this booking?")) return;
        try {
            await fetch(`/api/bookings/${bookingId}`, { method: "DELETE" });
            loadBookings();
        } catch (err) {
            alert("Could not delete booking. Please make sure the backend is running.");
        }
    };

    loadBookings();
}

// -----------------------------------------------------------------------------
// LOGIN PAGE LOGIC
// -----------------------------------------------------------------------------
function initLoginPage() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    const errorBox = document.getElementById("loginError");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errorBox.classList.add("d-none");

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        try {
            const res = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });

            const data = await res.json();

            if (!res.ok) {
                errorBox.textContent = data.error || "Invalid username or password.";
                errorBox.classList.remove("d-none");
                return;
            }

            window.location.href = "index.html";
        } catch (err) {
            errorBox.textContent = "Could not reach the server. Please make sure the backend is running.";
            errorBox.classList.remove("d-none");
        }
    });
}

// -----------------------------------------------------------------------------
// Bootstraps the correct page logic on load.
// -----------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    highlightActiveNav();
    initSearchPage();
    initBookPage();
    initMyBookingsPage();
    initLoginPage();
});
