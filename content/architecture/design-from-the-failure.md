---
title: Design from the failure
tags:
  - architecture
  - reliability
  - observability
  - kubernetes
created: 2026-12-25
modified: 2026-12-25
---

> High availability is a claim about failure. If nobody has broken the system on purpose
> and watched it recover, it is a hope, not a design.

*Status: seedling · Last reviewed: 2026-12-25*

## Why

The easy version of high availability is to draw the happy path and add replicas. That
answers one question: what if a process dies? It says nothing about a lost zone, a
dependency that slows down instead of failing, or a failover that nobody has ever run.

So I start with a table, before the diagram. It has one row for each thing that can fail.

| What fails | What the user still gets | Who finds out, and how | Last broken on purpose |
|---|---|---|---|
| One instance | Everything | Nobody. It is not worth a page | Every deploy |
| One zone | Everything, slower | On-call, if the error budget burns | A date |
| The database primary | Reads. Writes wait | On-call, at once | A date |
| An outside provider | The core flow, without that data | The team, in working hours | A date |

An empty cell is design work that is not done. The last column is the easiest one to leave
empty, and it is the only one that turns the other three into facts.

Three rules follow from the table:

1. **Degrade on purpose.** Decide which feature goes first while everyone is calm. If you do
   not choose, the outage chooses for you.
2. **Restarting is not healing.** Kubernetes restarts a container that keeps failing its
   liveness probe. It only stops sending traffic to one that fails its readiness probe. Put
   a database check in the liveness probe, and one slow database restarts every healthy
   instance you have.
3. **Page on the symptom.** Users feel errors and slow answers. They do not feel CPU. A
   page at 3 in the morning must mean that someone is affected and that a person can act.

None of this aims for 100%. Pick a target, and treat the gap below 100% as a budget that you
are allowed to spend.

## Do this

```csharp
// Readiness: should this instance get traffic?
// Tag only a dependency without which the instance can serve nothing.
// If it can still answer from a cache, leave the check out and degrade instead.
builder.Services.AddHealthChecks()
    .AddDbContextCheck<OrdersDbContext>(tags: ["ready"]);

app.MapHealthChecks("/healthz/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});

// Liveness: is this process beyond saving? It runs no dependency check at all.
app.MapHealthChecks("/healthz/live", new HealthCheckOptions
{
    Predicate = _ => false
});
```

```yaml
# Three replicas in one zone are one failure. Spread them.
# DoNotSchedule makes a bad spread visible. Use ScheduleAnyway if you prefer
# a pod in the wrong zone to a pod that waits.
spec:
  replicas: 3
  template:
    spec:
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels:
              app: orders
```

```yaml
# A symptom, for a 99.9% objective. At this rate, one hour burns 2% of the error budget.
# The short window stops the page soon after the problem stops.
- alert: OrdersErrorBudgetBurn
  expr: |
    job:slo_errors_per_request:ratio_rate1h{job="orders"} > (14.4 * 0.001)
    and
    job:slo_errors_per_request:ratio_rate5m{job="orders"} > (14.4 * 0.001)
  labels:
    severity: page
```

## Not this

```csharp
// No predicate, so this endpoint runs every registered check, the database included.
// Used as a liveness probe, it turns a slow database into a restart of every instance.
app.MapHealthChecks("/healthz/live");
```

```yaml
# A cause, not a symptom. The CPU may be busy because the system is doing its job.
# This wakes a person who has nothing to do.
- alert: HighCpu
  expr: cpu_usage_ratio > 0.9
  labels:
    severity: page
```

```text
Failover: documented.
Last tested: never.
```

## When this does not apply

- **An hour of downtime hurts nobody.** An internal report needs one instance and a backup
  that someone has restored at least once. Everything above is cost without a return.
- **Nobody can operate it.** A second region that no one on the team can fail over to is not
  redundancy. It is a second system that can break. Fund the operation first.
- **The danger is bad data, not a dead process.** Replication copies a wrong write to every
  replica. That needs backups, point-in-time restore, and a different table.

## Where this came from

I read each of these on 2026-12-25.

- [Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/),
  in Google's SRE book, separates symptoms from causes and says that "every page should be
  actionable".
- [Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/), in the SRE workbook, is
  the source of the 14.4 burn rate and its two windows. It calls them a starting point, not
  an answer.
- [Embracing Risk](https://sre.google/sre-book/embracing-risk/), in the SRE book: "100% is
  probably never the right reliability target".
- [Liveness, Readiness, and Startup Probes](https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/),
  in the Kubernetes documentation, warns that a wrong liveness probe "can lead to cascading
  failures".
- [Pod Topology Spread Constraints](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/)
  defines the fields in the second example.
- [Health checks in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/health-checks)
  shows the two endpoints, and says that an endpoint runs every registered check by default.
- Related: [[event-driven]] for work that can wait while a dependency is down, and
  [[before-you-add-a-dependency]] for the row that you can avoid adding to the table.
