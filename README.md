# RailwayReservation
 # RailGo — Railway Reservation System

A full-stack Railway Reservation website with a **C++ (Crow framework) backend**
demonstrating Object-Oriented Programming, and a modern, responsive HTML/CSS/JS
frontend served directly from the same server.

No terminal-only app here — everything runs in your browser at `http://localhost:8080`.

---

## Tech Stack

| Layer      | Technology                                   |
|------------|-----------------------------------------------|
| Backend    | C++17, Crow web framework, CMake              |
| JSON       | nlohmann/json                                 |
| Frontend   | HTML5, CSS3, JavaScript (vanilla), Bootstrap 5, Font Awesome |
| Storage    | JSON files (`data/trains.json`, `data/bookings.json`, `data/users.json`) |

---

## Project Structure

```
RailwayReservation/
├── CMakeLists.txt
├── README.md
├── backend/
│   ├── main.cpp                     # Entry point: wires up routes + static file serving
│   ├── models/                      # OOP domain classes
│   │   ├── Person.h / .cpp          # Abstract base class
│   │   ├── Passenger.h / .cpp       # Inherits Person
│   │   ├── User.h / .cpp            # Inherits Person
│   │   ├── Train.h / .cpp
│   │   ├── Booking.h / .cpp         # Composes Passenger + Train
│   │   └── ReservationSystem.h / .cpp  # Core orchestrator + persistence
│   └── routes/                      # HTTP route handlers (Crow)
│       ├── TrainRoutes.h / .cpp
│       ├── BookingRoutes.h / .cpp
│       └── AuthRoutes.h / .cpp
├── data/
│   ├── trains.json                  # Seed train data
│   ├── bookings.json                # Bookings created at runtime
│   └── users.json                   # Hardcoded login credentials
└── frontend/
    ├── index.html                   # Home
    ├── search.html                  # Search Trains
    ├── book.html                    # Book Ticket
    ├── mybookings.html              # My Bookings
    ├── login.html                   # Login
    ├── css/style.css
    └── js/main.js
```

---

## Object-Oriented Design

- **`Person`** — abstract base class (encapsulated name/age/gender/phone, pure virtual `getRole()`).
- **`Passenger : public Person`** — a traveller; overrides `getRole()`.
- **`User : public Person`** — a login account; overrides `getRole()`.
- **`Train`** — encapsulates seat availability; seats can only change via `bookSeat()` / `releaseSeat()`.
- **`Booking`** — **composes** a `Passenger` and a `Train` (has-a relationship) plus journey date and status.
- **`ReservationSystem`** — owns all collections, handles JSON persistence, search, booking, cancellation, and authentication logic.

This demonstrates encapsulation, inheritance, polymorphism, and composition side by side.

---

## Prerequisites

You'll need, on your machine:

- **CMake** ≥ 3.16
- A **C++17 compiler**: GCC ≥ 9, Clang ≥ 10, or MSVC 2019+
- **Git** (CMake's `FetchContent` uses it to download Crow, Asio, and nlohmann/json automatically — no manual installs needed)
- An internet connection for the *first* build only (to fetch those three dependencies)

### Installing prerequisites

**Ubuntu / Debian**
```bash
sudo apt update
sudo apt install -y build-essential cmake git
```

**macOS** (with Homebrew)
```bash
brew install cmake git
```

**Windows**
- Install [CMake](https://cmake.org/download/)
- Install [Git](https://git-scm.com/download/win)
- Install Visual Studio 2019+ with the "Desktop development with C++" workload

---

## Build & Run

From the `RailwayReservation/` project root:

```bash
mkdir build
cd build
cmake ..
cmake --build . --config Release
```

Then run the produced executable:

```bash
# Linux / macOS
./railway_server

# Windows (Visual Studio generator)
.\Release\railway_server.exe
```

You should see:

```
======================================================
 Railway Reservation System is running!
 Open your browser at: http://localhost:8080
======================================================
```

Open **http://localhost:8080** in your browser.

---

## Demo Login

| Username | Password  |
|----------|-----------|
| admin    | admin123  |
| guest    | guest123  |

---

## API Reference

| Method | Route                       | Description                          |
|--------|------------------------------|---------------------------------------|
| GET    | `/api/trains`                | List all trains                       |
| GET    | `/api/trains/search?source=&destination=` | Search trains by route   |
| GET    | `/api/bookings`              | List all bookings                     |
| POST   | `/api/bookings`               | Create a booking                      |
| DELETE | `/api/bookings/<bookingId>`  | Cancel/delete a booking               |
| POST   | `/api/login`                  | Authenticate a user                   |

---

## Notes

- No PNR generation is required or implemented, per project scope.
- Data persists to the JSON files in `data/` between runs (bookings only; trains/users are reloaded fresh each start from the seed files — edit `data/trains.json` to add more trains).
- The hero image on the Home page loads from a public Unsplash URL, so an internet connection is needed to see it (everything else works fully offline).

