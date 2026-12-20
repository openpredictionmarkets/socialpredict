# SocialPredict Backend Architecture

This guide explains how the Go backend under `backend/` is organized, how layers depend on each other, and where new code belongs.

For related reference docs, see:
- [Canonical Backend API documentation](docs/README.md) (routes, OpenAPI, Swagger UI, and API contract notes)
- [Golang Conventions](../README/BACKEND/GOLANG_CONVENTIONS.md) (code style, testing, and IDE setup)
- [Backend Logging Contract](logger/README_SIMPLELOGGING.md) (structured logging fields and event vocabulary)

## Startup & Request Flow

```text
main.go
  ├─ internal/app/runtime  (env, DB, config, security, shutdown)
  ├─ migration + seed      (schema migrations, initial users & homepage)
  └─ server/server.go      (Gorilla Mux routes + security/boundary middleware)
        │
        ▼
  internal/app.Container   (wires repositories ─▶ domain services ─▶ handlers)
        │
        ▼
  handlers/**              (HTTP transport: DTOs, auth/security checks, envelopes)
        │
        ▼
  internal/domain/**       (business rules, pure math, repository interfaces)
        │
        ▼
  internal/repository/**   (GORM/PostgreSQL persistence & transactions)
        │
        ▼
  models/**                (GORM database entity structs)
```

## Directory Guide

| Path | Responsibility |
| --- | --- |
| `main.go`, `startup_mutation.go` | Process entrypoint: loads env/config/security, runs startup migrations & seeds, opens readiness, starts HTTP server |
| `cmd/` | Standalone CLI utilities (`cmd/devbootstrap/`, `cmd/loadtestseed/`) |
| `server/` | HTTP server lifecycle, Gorilla Mux route table (`server.go`), CORS/security/boundary middleware, `/health`, `/readyz`, `/ops/status` |
| `handlers/` | HTTP transport layer: request parsing, DTOs, response envelopes (`envelope.go`), error mapping |
| `internal/app/` | Composition root (`container.go`), `.env.dev` loader (`env/`), read-model invalidation (`readmodelinvalidation/`), runtime loaders & metrics (`runtime/`) |
| `internal/domain/` | Core business logic, domain types/errors, repository interfaces, and pure math (`internal/domain/math/`) |
| `internal/repository/` | GORM/PostgreSQL implementations of domain repository interfaces (`analytics`, `bets`, `markets`, `readmodels`, `users`) |
| `internal/service/` | Cross-cutting internal services (`auth/` for JWT & login, `config/` for `setup.yaml` policy access) |
| `models/` | Shared GORM database entity structs and lightweight model helpers (`modelstesting/` for shared test fixtures) |
| `setup/` | Embedded `setup.yaml` asset and legacy setup types (`setuptesting/` for setup test fixtures) |
| `security/` | Request boundary middleware, rate limiting, security headers, input validation/sanitization, query parsing |
| `migration/` | Schema migration runner (`migrate.go`) and timestamped Go migrations (`migration/migrations/`) |
| `seed/` | Database readiness check (`EnsureDBReady`), initial user seeding, and embedded homepage markdown seed |
| `errors/` | Shared HTTP/domain error helpers |
| `logger/` | Structured runtime logging adapter (`simplelogging.go`) |
| `docs/`, `swagger-ui/` | Canonical OpenAPI spec (`docs/openapi.yaml`), API overview (`docs/README.md`), and embedded Swagger UI |

## Layer Rules & Conventions

1. **`handlers/` is HTTP transport only.**
   - Parse/validate HTTP inputs, enforce auth/boundary checks, invoke a domain or app service, and write a JSON envelope (`handlers.WriteResult` / `handlers.WriteFailure`).
   - Do not put pricing math, balance invariants, or raw GORM queries inside `handlers/` for core domains.
2. **`internal/domain/` owns business logic and repository interfaces.**
   - Domain packages (`analytics`, `bets`, `markets`, `users`, `math`, `readmodels`, `boundary`) define business workflows, invariants, and the repository interfaces they require.
   - Domain packages must not import `handlers/` or HTTP request/response types.
   - Pure pricing, probability, share, and position math lives under `internal/domain/math/` (`market`, `outcomes/dbpm`, `positions`, `probabilities/wpam`).
3. **`internal/repository/` owns GORM persistence.**
   - Implements the repository interfaces defined in `internal/domain/` using `gorm.io/gorm` and `models/`.
4. **`internal/app/` wires everything together.**
   - `container.go` constructs repositories, services, and read-model invalidation hooks and hands them to `server/server.go`.
5. **Transitional / legacy notes:**
   - A few older surfaces (such as some `handlers/cms/*` packages) still interact more directly with `models/` or `gorm.DB`. Place all new business logic in `internal/domain/` + `internal/repository/`.
   - `handlers/math/` only contains a historical convention note; all active math code lives in `internal/domain/math/`.

## Where Does New Code Go?

- **New HTTP endpoint:** Add route in `server/server.go`, handler/DTO under `handlers/<feature>/`, wire dependencies in `internal/app/container.go`, and update `docs/openapi.yaml` (see [docs/README.md](docs/README.md)).
- **New business rule or invariant:** Add it to the owning package under `internal/domain/<feature>/`.
- **New probability/payout/position math:** Add it under `internal/domain/math/`.
- **New database query or transaction:** Add the interface method in `internal/domain/<feature>/` and implement it in `internal/repository/<feature>/`.
- **New database table or column:** Update `models/` and add a timestamped migration in `migration/migrations/`.
- **New platform economic or game setting:** Add it to `setup/setup.yaml`, `setup/setup.go`, and `internal/service/config/`.
- **New shared test fixture:** Put it in `models/modelstesting/` or `setup/setuptesting/` (never import `_test.go` helpers across packages).

## Running Tests & Static Analysis

From `backend/`:

```bash
JWT_SIGNING_KEY=test-secret-key-for-testing go test ./...
go vet ./...
```

For full local environment setup (Docker, PostgreSQL, frontend), see [Local Setup](../README/LOCAL_SETUP.md).
