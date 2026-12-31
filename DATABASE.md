# FuelSOS storage and SQL

The authoritative schema is the db.exec block of [api.js → createAPI](api.js). Node opens DatabaseSync with fuel.sqlite locally. [Hosted API](lab/hosted-api.js) and the Expo browser preview pass :memory:. Tables are created if absent. There is no migration runner. Never commit a database, WAL, backup or exported user data.

## Actual DDL

~~~sql
PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,secret TEXT,role TEXT,enabled INTEGER DEFAULT 1,approved INTEGER,profile TEXT DEFAULT '{}');
 CREATE TABLE IF NOT EXISTS google_identities(subject TEXT PRIMARY KEY,owner INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS vehicles(id INTEGER PRIMARY KEY,owner INTEGER,name TEXT);
 CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY,owner INTEGER,provider INTEGER,partner INTEGER,state TEXT,details TEXT,code TEXT,attempts INTEGER DEFAULT 0,request TEXT, UNIQUE(owner,request));
 CREATE UNIQUE INDEX IF NOT EXISTS active_partner ON jobs(partner) WHERE state IN ('assigned','travelling','arrived');
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor INTEGER,action TEXT,target INTEGER,created INTEGER);
~~~

## Relationships

~~~mermaid
erDiagram
  users ||--o| google_identities : "owner FK"
  users ||..o{ sessions : "owner"
  users ||..o{ vehicles : "owner"
  users ||..o{ jobs : "customer owner"
  users o|..o{ jobs : "registered provider"
  users o|..o{ jobs : "optional partner"
  users o|..o{ audit : "actor or system"
  users {
    INTEGER id PK
    TEXT email UK
    TEXT secret
    TEXT role
    INTEGER enabled
    INTEGER approved
    TEXT profile
  }
  google_identities {
    TEXT subject PK
    INTEGER owner FK,UK
  }
  sessions {
    TEXT token PK
    INTEGER owner
    INTEGER expires
  }
  vehicles {
    INTEGER id PK
    INTEGER owner
    TEXT name
  }
  jobs {
    INTEGER id PK
    INTEGER owner
    INTEGER provider
    INTEGER partner
    TEXT state
    TEXT details
    TEXT code
    INTEGER attempts
    TEXT request
  }
  audit {
    INTEGER id PK
    INTEGER actor
    TEXT action
    INTEGER target
    INTEGER created
  }
~~~

Only google_identities.owner declares an SQL foreign key with cascading deletion. Dotted relationships are application conventions. Google subject and owner are separately unique. User email is unique and normalized by the server. Google-only users can have a null secret. Session tokens are digests. Time fields use epoch milliseconds. Roles and states are validated in JavaScript, without SQL CHECK enums.

- users.profile contains staff name, area, availability and either service/rate or business ID. Approval and enabled status are separate.
- jobs.details snapshots the vehicle name, service, timing, optional point, offer, payment label and later review or dispute. Removing a vehicle does not delete that snapshot. Negative providers are simulated. A pending OTP is stored as text, withheld from staff responses and cleared on successful completion. Database access is sensitive.
- audit.target is a user or job ID depending on action. Actor 0 represents promotion by the operator. Explicit transitions, promotion and moderation write audit rows. This is not an exhaustive record of every read or automated advance.
- In addition to primary keys and uniqueness on email and Google owner, UNIQUE(owner,request) protects retry keys. The partial index protects a partner only in its listed states. There are no dedicated location or history indexes.

## Queries to explain

From [api.js](api.js), [jobs.js](jobs.js) and [admin.js](admin.js). Question marks are bound values.

~~~sql
SELECT name FROM vehicles WHERE owner=? AND id=?;
INSERT INTO jobs(owner,provider,state,details,request)
VALUES(?,?,'requested',?,?) ON CONFLICT(owner,request) DO NOTHING;
UPDATE jobs SET attempts=attempts+1 WHERE id=?;
SELECT * FROM audit ORDER BY id DESC LIMIT 60;
~~~

The vehicle lookup checks ownership, not just existence. A repeated booking key cannot insert a second row for the same customer. The offer is checked again before insertion, so a retry can still receive a quote conflict. Wrong codes increment attempts without throwing, allowing COMMIT. A thrown error rolls back the command. BEGIN IMMEDIATE obtains a write transaction before business checks. The busy timeout is 3 seconds. Even state commands use this path because reads can advance demo jobs.

For a safe aggregate demonstration on a disposable local database, run this read-only query.

~~~sql
SELECT state, count(*) AS jobs,
       sum(json_extract(details,'$.offer.total')) AS quoted_rupees
FROM jobs GROUP BY state ORDER BY state;
~~~

A quote sum includes cancelled jobs and is not revenue. Payments, invoices and reviews do not have their own tables.

## Outside SQLite

V6 desk uses Maps for cases, invites and offline receipts plus arrays for inventory. Browser localStorage holds passports, drafts and tickets. sessionStorage tracks the intro and current case. The Android bridge stores up to nine summaries in SecureStore. These are device-level records, not an account-synchronized database. For scale consider normalized line items, indexed ownership queries, persistent case revisions, scoped foreign keys and automatic expiry cleanup. The present design keeps one-machine tests simple.
