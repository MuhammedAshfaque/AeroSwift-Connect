# BookMyFlight (AeroSwift) — Complete Project Description

## 1. What This Project Is

**BookMyFlight** (branded as **AeroSwift** in the user interface) is a full-stack flight search, route discovery, timed flash-deal, and ticket booking web application.

It is designed around two primary user roles:
- **Passengers (`USER`)**: Can register and log in, search for direct or multi-stop flight routes between origin and destination airport/city codes, automatically receive active flash-deal discounts on eligible flights, book single-leg or multi-leg itineraries, and view their past booking history.
- **Administrators (`ADMIN`)**: Can access a dedicated Admin Dashboard to schedule new flights and launch time-limited promotional **Flash Deals** on specific flights, which dynamically apply to passenger route searches until they expire.

---

## 2. Repository & Project Structure

```text
BookMyFlight/
├── README.md                          # Quick-start setup & run instructions
├── project_description.md             # Detailed project analysis (this file)
├── backend/                           # Spring Boot REST API (Java 21 / Gradle)
│   ├── architecture_guide.md          # Beginner-oriented backend architecture notes
│   ├── build.gradle                   # Spring Boot & dependency configuration
│   ├── gradle/wrapper/                # Gradle 9.4.1 wrapper
│   └── src/main/
│       ├── java/com/bookmyflight/backend/
│       │   ├── BackendApplication.java
│       │   ├── controllers/           # REST endpoints (Auth, Flight, Booking, Deal)
│       │   ├── security/              # Spring Security, CORS & HMAC Bearer token auth
│       │   ├── services/              # Business logic (Routing DFS, Booking, Deal)
│       │   ├── repositories/          # Spring Data JPA repositories
│       │   ├── models/                # JPA entities (User, Flight, Booking, Deal)
│       │   └── dto/                   # Request/Response payload classes
│       └── resources/
│           └── application.properties # PostgreSQL, JPA/Hibernate, server & CORS config
└── frontend/                          # React + Vite SPA
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx                   # React root + BrowserRouter setup
        ├── App.jsx                    # Navigation bar, auth state, route guards
        ├── api.js                     # Fetch-based API client (http://localhost:8080/api)
        ├── Home.jsx                   # Flight search, route cards, deal badges & booking
        ├── Login.jsx                  # Sign-in form
        ├── Register.jsx               # Account registration form
        ├── BookingHistory.jsx         # Logged-in user's booking table
        ├── Admin.jsx                  # Flight creation & Flash Deals Studio
        ├── index.css                  # Dark glassmorphic design system & typography
        └── App.css
```

---

## 3. How the Project Works

### 3.1. High-Level Architecture

BookMyFlight uses a decoupled **client–server architecture**:
1. **Frontend (React SPA)** renders the UI on Vite's dev server (default `http://localhost:5173`) or Render Static Site and communicates with the backend via JSON over HTTP using `fetch` (`frontend/src/api.js` -> `VITE_API_URL` or `http://localhost:8080/api`).
2. **Backend (Spring Boot)** runs on `${PORT:8080}` with Spring Security (`SecurityConfig`) enforcing stateless Bearer token authentication, role-based authorization, and configurable CORS (`app.cors.allowed-origins`). It follows a layered **Controller -> Service -> Repository -> Model + DTO** pattern.
3. **Database (PostgreSQL)** stores persistent application data in the `BookMyFlight` database. Hibernate (`spring.jpa.hibernate.ddl-auto=update`) automatically creates and updates tables from the JPA `@Entity` classes.

```text
[React Frontend (Vite)] <--- HTTP/JSON (fetch) ---> [Spring Boot Controllers]
                                                              |
                                                       [Service Layer]
                                                    (DFS Routing, Deals, Bookings)
                                                              |
                                                    [Spring Data JPA Repos]
                                                              |
                                                      [PostgreSQL DB]
```

---

### 3.2. Database Schema & Domain Models

| Entity / Table | Key Fields | Relationships & Notes |
|---|---|---|
| `User` (`users`) | `id`, `email` (unique), `password`, `name`, `role` | Role is `"USER"` or `"ADMIN"`. |
| `Flight` (`flights`) | `id`, `source`, `destination`, `departureTime`, `arrivalTime`, `price` | Represents a scheduled flight leg with `LocalDateTime` timestamps and base price. |
| `Booking` (`bookings`) | `id`, `userEmail`, `flights`, `totalPrice`, `bookingDate` | `@ManyToMany(fetch = FetchType.EAGER)` to `Flight` via the `booking_flights` join table (`booking_id`, `flight_id`). |
| `Deal` (`deals`) | `id`, `flight`, `discountPercentage`, `startTime`, `endTime` | `@ManyToOne(fetch = FetchType.EAGER)` to `Flight` (`flight_id`, non-null). Active while `endTime` is after current server time. |

---

### 3.3. Core Workflows

#### A. Authentication & Role-Based Routing
- **Registration (`POST /api/auth/register`)**:
  - `Register.jsx` submits `{ name, email, password }` to `AuthController.register`.
  - Backend normalizes email, rejects duplicates (existing email in `users` or configured `app.admin.email`) with HTTP `400`, hashes the password with `BCryptPasswordEncoder`, saves the user with role `"USER"`, and returns an `AuthResponse` (`email`, `name`, `role`, `token`, `message`).
- **Login (`POST /api/auth/login`)**:
  - `Login.jsx` submits `{ email, password }` to `AuthController.login`.
  - Backend checks the environment-configured admin account (`APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` or `APP_ADMIN_PASSWORD_HASH`) or looks up a `User` record in PostgreSQL, verifies the password with `BCryptPasswordEncoder`, and issues an HMAC-SHA256 Bearer token via `TokenService`; invalid credentials return HTTP `401`.
- **Session & Route Protection (`App.jsx` & `SecurityConfig`)**:
  - On successful login or registration, the user object and `token` are stored in React state and `localStorage` (`user`), and `frontend/src/api.js` sends `Authorization: Bearer <token>` on protected requests.
  - On the backend, `SecurityConfig` requires `ROLE_ADMIN` for `POST /api/flights` and `POST /api/deals`, and requires authentication (plus owner-or-admin check) for `/api/bookings/**`.
  - On the frontend, `/history` redirects unauthenticated users to `/login`, and `/admin` is accessible only when `user?.role === 'ADMIN'`.

#### B. Multi-Stop Route Search & Dynamic Pricing (`RoutingService`)
- When a user enters origin and destination codes (e.g., `DEL` -> `BOM`) in `Home.jsx`, the frontend calls `GET /api/flights/search?source=...&destination=...`.
- `RoutingService.searchRoutes` executes the following steps:
  1. Loads all `Flight` records from `FlightRepository` and active `Deal` records from `DealService.getActiveDeals()` (deals where `endTime > LocalDateTime.now()`).
  2. Builds a `discountMap` (`flightId -> discountPercentage`).
  3. Builds a case-insensitive, trimmed adjacency graph (`Map<String, List<Flight>>`) mapping each departure city/code to outgoing flights.
  4. Runs a **Depth-First Search (DFS)** from `source` to `destination`:
     - Tracks `visited` cities to avoid cycles.
     - Caps itinerary length at **3 flight legs maximum** (`depth >= 3`, i.e., up to 2 stops).
     - Computes each leg's effective price as `originalPrice * (1.0 - (discount / 100.0))` and accumulates `currentCost`.
  5. Wraps each valid path in a `RouteResponse` (`flights`, `totalCost`, `stops = flights.size() - 1`) and sorts all results by `totalCost` ascending (cheapest route first).
- `Home.jsx` renders each returned route as a ticket card showing:
  - A **FLASH DEAL** banner and strikethrough base price whenever `baseTotal > route.totalCost`.
  - Origin/destination codes, stop count (`Direct` or `N stop`), leg-by-leg flight IDs, departure times, base prices in `₹`, and final discounted total.

#### C. Flight Booking & Booking History
- Clicking **Book Now** on a route in `Home.jsx`:
  - Redirects to `/login` if the user is not signed in.
  - Sends `POST /api/bookings` with `{ flightIds }` (authenticated via Bearer token).
  - `BookingController` binds `userEmail` from the authenticated principal, and `BookingService.createBooking` resolves the `Flight` entities, recomputes the discounted total server-side from active `Deal` records (ignoring any client-supplied price), timestamps the booking with `LocalDateTime.now()`, persists the `Booking`, and redirects the user to `/history`.
- `BookingHistory.jsx` fetches `GET /api/bookings/{email}` and renders a table of bookings displaying Booking ID, booking date/time, leg-by-leg route (`source → destination`), total paid (`₹`), and a `Confirmed` status badge.

#### D. Admin Flight Scheduling & Flash Deals Studio
- `Admin.jsx` provides two management panels:
  1. **Add New Flight**: Submits `{ source, destination, departureTime, arrivalTime, price }` to `POST /api/flights` (`FlightController.addFlight`).
  2. **Flash Deals Studio**: Allows selecting any scheduled flight, setting a discount percentage (`1–99%`) and a duration (`1`, `2`, `5`, `15`, or `60` minutes), and submitting `{ flightId, discountPercentage, durationMinutes }` to `POST /api/deals`.
- `DealService.createDeal` sets `startTime = LocalDateTime.now()` and `endTime = now.plusMinutes(durationMinutes)`.
- `Admin.jsx` polls `GET /api/deals/active` every **10 seconds** to keep the **Live Deals** list and expiration timestamps up to date.

---

## 4. API Endpoints Summary

| Controller | Method & Path | Purpose |
|---|---|---|
| `AuthController` | `POST /api/auth/login` | Authenticate user or built-in admin |
| `AuthController` | `POST /api/auth/register` | Register a new `USER` account |
| `FlightController` | `GET /api/flights` | List all scheduled flights |
| `FlightController` | `POST /api/flights` | Create a new scheduled flight |
| `FlightController` | `GET /api/flights/search?source=&destination=` | Search direct & connecting routes (up to 3 legs) sorted by cost |
| `BookingController` | `POST /api/bookings` | Create a booking for one or more flights |
| `BookingController` | `GET /api/bookings/{email}` | Retrieve all bookings for a user email |
| `DealController` | `POST /api/deals` | Create a timed flash deal for a flight |
| `DealController` | `GET /api/deals/active` | List currently active (unexpired) flash deals |
| `HealthController` | `GET /health` | Public health check endpoint for Render |

---

## 5. Tech Stack

### Backend
- **Language**: Java 21 (configured via Gradle Java toolchain)
- **Framework**: Spring Boot `4.0.5` (`org.springframework.boot`), Spring Dependency Management `1.1.7`
- **Security & Auth**: `spring-boot-starter-security` (`BCryptPasswordEncoder`, `SecurityFilterChain`, stateless HMAC-SHA256 Bearer tokens)
- **Web / REST**: `spring-boot-starter-webmvc` (Spring MVC, embedded server, Jackson JSON serialization)
- **Data & ORM**: `spring-boot-starter-data-jpa` (Spring Data JPA + Hibernate with `PostgreSQLDialect`)
- **Validation**: `spring-boot-starter-validation`
- **Database**: PostgreSQL with `org.postgresql:postgresql` JDBC driver
- **Build & Wrapper**: Gradle `9.4.1` (`gradlew` / `gradlew.bat`)
- **Testing**: JUnit Platform (`junit-platform-launcher`) with `spring-boot-starter-webmvc-test`, `spring-boot-starter-data-jpa-test`, and `spring-boot-starter-validation-test`

### Frontend
- **Library**: React `^19.2.4` & React DOM `^19.2.4`
- **Routing**: React Router DOM `^7.14.0` (`BrowserRouter`, `Routes`, `Route`, `Link`, `Navigate`)
- **Build Tool & Dev Server**: Vite `^8.0.4` with `@vitejs/plugin-react` `^6.0.1`
- **Language**: JavaScript (ES Modules, JSX)
- **HTTP Client**: Native browser `fetch` API
- **Styling & UI**: Custom CSS (`index.css`, `App.css`) featuring a dark glassmorphic theme, CSS custom properties, inline SVG icons, and Google Fonts (`Inter` and `Outfit`)
- **Linting & Dev Tooling**: ESLint `^9.39.4`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `@types/react`, `@types/react-dom`

---

## 6. Notable Implementation Details & Current Scope

Because this project was originally built as an educational/demonstration full-stack application and subsequently hardened for deployment, note the following scope details:
- **Route Timing & Display**: `RoutingService` builds routes purely from airport graph connectivity (`source` -> `destination`) without checking whether connecting flights have chronologically compatible layover times (`arrivalTime` < next `departureTime`), and `Home.jsx` displays a randomized placeholder flight duration (`~2–4h`).
- **Active Deal Lookup**: `DealService.getActiveDeals()` filters `dealRepository.findAll()` in Java (`DealRepository` also declares a `findActiveDeals` JPQL query), and if multiple active deals target the same flight, `RoutingService` keeps the last discount inserted into its map.
- **API Base URL**: `frontend/src/api.js` reads `import.meta.env.VITE_API_URL` in production and falls back to `http://localhost:8080/api` for local development.
