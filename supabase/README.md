# Wedding RSVP database

These are Supabase CLI migrations for the new Roberto & Sara project. Apply them
to a local Supabase stack first, review the policy tests, then deploy using the
Supabase CLI after explicit operator review. Nothing here connects to a remote
project automatically.

## Apply locally

```sh
supabase start
supabase db reset
supabase test db
```

The files in `migrations/` create the application schema, RLS policies, storage
buckets and policies. Configure authenticated admin users by setting the trusted
`app_metadata.role` claim to `admin` through Supabase Auth administration. Do not
use user-editable `user_metadata` for authorization.

`tests/rsvp_security.test.sql` is a pgTAP integration test using synthetic
`example.test` addresses and fixed UUIDs. It inserts its fixtures inside a
transaction and rolls them back, so it leaves the local database unchanged. Run
it only against the local Supabase stack; it exercises scoped group reads,
per-guest/per-event updates, dietary notes, invalid/expired/revoked tokens,
cross-group isolation, rate limits, and non-admin token issuance.

## ER diagram

```mermaid
erDiagram
  GROUP ||--o{ GUESTS : contains
  GROUP ||--o{ RSVP_ACCESS_TOKENS : authorizes
  GUESTS ||--o{ EVENT_RESPONSES : answers
  EVENT ||--o{ EVENT_RESPONSES : receives
  GUEST_UPLOADED_IMAGES ||--o{ GUEST_IMAGE_COMMENTS : has
```

`faq`, `gallery`, and `guestbook` are independent content tables. Storage objects
are in buckets `gallery` and `guest_gallery`; table rows refer to object paths.

## Tables and relations

| Table | Purpose and relations |
|---|---|
| `group` | Invitation group and shared contact/address/note fields. Parent of `guests` and `rsvp_access_tokens`. Quoted because `group` is a SQL keyword. |
| `guests` | One invitee, FK `groupId` to `group`, cascading on group deletion. Relationship type is constrained to the values used by the app. |
| `event` | Event details and ordering; referenced by responses. |
| `event_responses` | One response per guest/event pair; both FKs cascade. RSVP values are constrained to the app enum. |
| `faq` | FAQ content and ordering. `element` is limited to the three values in the existing FAQ type. |
| `gallery` | Homepage gallery captions, object paths and visibility. |
| `guestbook` | Publicly visible messages plus moderation and contact fields. New rows default hidden for moderation. |
| `guest_uploaded_images` | Guest gallery metadata and download/like counters. |
| `guest_image_comments` | Comments for a guest image; FK cascades with its image. |
| `rsvp_access_tokens` | Stores SHA-256 token digests, optional AES-GCM encrypted token copies for owner link recovery, guest/group scope, expiry and revocation. |

Migration `20261209000100_individual_guest_rsvp.sql` adds the optional
organizational group label, active flag, per-person dietary note and nullable
`guest_id` token scope. Legacy group tokens remain readable until a group starts
using individual links; issuing an individual link revokes that group's shared
legacy token. Individual RSVP RPCs resolve identity from the token and accept no
guest ID from the browser. Link copies are encrypted with AES-256-GCM in the
private token table using a key derived from the server-only service role key;
the dashboard returns decrypted links only after checking the admin role.
Rotating the service role key prevents the dashboard from decrypting copies
encrypted with the previous key. Already distributed invitations still work
because validation uses their SHA-256 digests. The dashboard identifies links
it cannot recover. Regenerating a link replaces and revokes the previous one.

For local administrative sign-in see [Accesso amministrativo in locale](../docs/local-admin-access.md).

Most nullable fields mirror the generated Supabase types and the code's optional
content. Required constraints are applied where the current insert flow needs a
value or where the relation must be valid. The guestbook visibility default is a
security choice and requires the app to moderate or explicitly publish messages.

## Public and admin access

- Anonymous users can read events, FAQs, visible homepage gallery images,
  visible guestbook messages, and the guest photo gallery metadata/comments.
- There is no direct anonymous read or write access to `group`, `guests`,
  `event_responses`, or token records.
- Legacy RSVP uses `get_rsvp_group(token)` and `submit_group_rsvp(token, payload)`.
  Individual links use `get_rsvp_guest(token)` and `submit_guest_rsvp(token, payload)`.
  These SECURITY DEFINER functions validate the token and scope data to its one
  group. Legacy tokens are issued with `issue_rsvp_token(group_id, expiry)`;
  individual links use admin-only `issue_guest_rsvp_token(guest_id, expiry)`.
- Admin table and Storage writes require an authenticated JWT with trusted
  `app_metadata.role = "admin"`. Provision this claim only through Supabase's
  trusted Auth administration, never from the public client.
- Public uploads, guestbook inserts, comments, likes and downloads are disabled
  as direct table/storage writes in this baseline. They need validated,
  rate-limited server endpoints before being enabled.

## Storage

Both buckets are public-read to preserve current public image URLs. `gallery`
allows image/jpeg, image/png and image/webp up to 10 MiB. `guest_gallery` allows
the listed image/video MIME types up to 100 MiB. Only admins can upload, update
or delete objects in this first secure baseline. The existing Uppy/Tus flow
therefore remains disabled until replaced with a server-validated upload flow.

## RPC dependencies and ambiguities

The app calls `increment_downloads` and dynamic `increment_${rpc}` /
`decrement_${rpc}` routines from the gallery. Their SQL definitions and the
possible `rpc` values are absent from the repository, so they are deliberately
not recreated here. `likes` and `downloads` columns are evidenced in the
TypeScript gallery model/component usage; their counter RPC semantics still
need confirmation. Add secured, bounded counter functions only after confirming
whether likes target images, comments, or both.

The app's existing guest upload code inserts image/comment metadata from the
browser and uploads with a public anon token. The existing RSVP form also
upserts/deletes guest rows and event responses. Those flows are intentionally
not enabled by broad RLS policies: app changes are required to use the token
RPCs and validated server routes. Token delivery/rotation, upload attribution,
message moderation, and guest comment identity rules require product decisions.

## Application changes before using this schema

1. Replace name search with an invitation token entry/link and call the scoped
   RSVP RPCs; ensure the JSON payload uses the exact group, guest and response
   fields accepted by `submit_group_rsvp`.
2. Move all admin CRUD out of browser hooks into server actions/route handlers
   that call `auth.getUser()` and verify the admin app metadata claim. Middleware
   and hidden controls are not authorization.
3. Provision admins and issue one token per guest through the authenticated
   dashboard; never return token hashes or expose token storage publicly.
4. Move guestbook insertion/moderation and guest photo upload/comment/counter
   changes to validated, rate-limited server endpoints. Validate MIME type,
   byte size, object path, input lengths and ownership before writes.
5. Point Tus and image host configuration at the same project. Current upload
   code hardcodes a different Supabase host than the environment-based clients.
6. Regenerate `src/types/supabase.types.ts` from the migrated local schema;
   remove obsolete generated view/type fields and add the RPC signatures.
7. Seed events and FAQs; create groups, guests and event response rows through
   a trusted import/admin path. Create gallery bucket objects only after admin
   authorization.

## Verification plan

Run these checks against local Supabase before deployment:

1. Anonymous REST selects of `group`, `guests`, `event_responses`, and
   `rsvp_access_tokens` return permission errors/zero rows; anonymous event and
   FAQ reads work; only visible gallery/guestbook rows are returned.
2. Verify token issuance fails for anon and authenticated non-admin; admin can
   issue a token; raw token is accepted; wrong, expired and revoked tokens return
   no group and cannot submit RSVP changes.
3. With two groups, use group A's token while supplying group B guest/response
   IDs; the RPC must raise and leave both groups unchanged. Confirm accepted,
   declined and no-response values work and invalid RSVP strings fail.
4. Authenticated non-admin cannot write any admin table or Storage object.
   Admin can perform intended writes and delete objects.
5. Anonymous can fetch public bucket objects but cannot upload, overwrite or
   remove. Test oversized and disallowed MIME uploads are rejected by bucket
   limits (and again by the future upload endpoint).
6. Check FK cascades, uniqueness of guest/event responses, and counter checks.
   Confirm RPC counter semantics before adding those routines.
7. Exercise the Next.js pages/actions with the local project, inspect returned
   payloads for email/address leakage, and check Supabase logs for denied writes.
