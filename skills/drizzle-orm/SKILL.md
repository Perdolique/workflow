---
name: drizzle-orm
description: Drizzle ORM 1.0 query patterns for the user's projects using Relations v2 and Relational Query Builder v2. Use when writing, reviewing, or debugging Drizzle queries, including dynamic filters, SQL builder fallbacks, relation loading, query-shape type mismatches, and non-trivial query construction during review.
---

# Drizzle ORM

Check the project's version, driver, schema, relations and nearby queries. Follow its API. The usual setup is Drizzle 1.0 with Relations v2.

## Relational queries

- Prefer `db.query.table.findFirst` or `findMany` for simple reads and related records. Use object filters and ordering, `columns` for the result shape and `with` for nested rows. Filtering children and filtering parents by children are separate decisions.
- In RQB v2 from 1.0.0-rc.5, omit absent filters entirely. Both `where: undefined` and `where: { id: undefined }` throw at runtime, even when TypeScript accepts them. With no filters, omit `where` or use `where: {}`. Empty `AND` and `OR` arrays also throw. Omit a condition only when it should not restrict results. If an empty selection means no matches, return no rows. Use `true` or `false` for relation presence or absence. An empty relation filter is skipped.
- Use `RAW` only when object operators cannot express the filter. In `RAW` and `extras` callbacks, use the table argument. Keep `extras` per row.
- Define relations with `defineRelations` and pass `relations` to the client. Use `through` for many-to-many links, aliases for ambiguous links and `optional: false` only for guaranteed rows. Predefined filters apply to the target table.

## SQL and writes

- Use the SQL builder for joins, aggregates and complex dynamic conditions. Parameterise values. For literal PostgreSQL LIKE searches, escape backslashes before percent signs and underscores.
- Reuse the same filters for page and count. Order pages deterministically. Run independent reads together when separate snapshots are acceptable. Read counts safely with `rows[0]?.total ?? 0`.
- Check atomicity for related writes. Neon HTTP supports `db.batch()` for predefined queries but rejects `db.transaction()` callbacks. Use a transaction-capable driver such as Neon WebSockets when application code needs an earlier result in the same transaction.

## Layout

Prefer `columns`, `where`, `orderBy`, `limit`, `offset`, `extras`, `with` in that order. Expand each object across lines, including single fields in nested relations. Separate multiline blocks with a blank line at every level. Expand multi-field selects. Put SQL helper calls inside `.where()` on the next line. Use `db` in generic examples.
