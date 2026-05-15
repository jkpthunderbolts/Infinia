# Infinia — Case Study Submissions

GitHub: [@jkpthunderbolts](https://github.com/jkpthunderbolts)

| Case | Track | Folder | Description |
|------|-------|--------|-------------|
| **1** | Full-Stack | [`campus-lost-found/`](./campus-lost-found/) | **FoundU** — Campus Lost & Found portal with matching & claim flow |
| **6** | DevOps | [`resilience-day/`](./resilience-day/) | Microservices chaos engineering, Prometheus, Grafana |

## Quick links

- **Case 1 README:** [campus-lost-found/README.md](./campus-lost-found/README.md)
- **Case 1 decisions log:** [campus-lost-found/DECISIONS.md](./campus-lost-found/DECISIONS.md)
- **Case 6 incident report:** [resilience-day/INCIDENT.md](./resilience-day/INCIDENT.md)

## Demo (Case 1)

```bash
cd campus-lost-found
npm install && npx prisma db push && npm run db:seed && npm run dev
```

**Login:** `aisha@college.edu` / `demo1234`

## Run Case 6

```bash
cd resilience-day
docker compose up -d --build
```
