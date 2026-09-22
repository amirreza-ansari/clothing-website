# Interactive admin mentor

`/admin/learn` lists Persian lessons for all 13 admin sections. The header’s «راهنمای این بخش» filters lessons to the current section. A dismissible invitation introduces the feature, and a resume banner appears for unfinished lessons.

The guide is scripted and uses a locally bundled, dynamically loaded Driver.js runner. It can navigate, scroll, select tabs and open editors. Customers choose their own records and explicitly perform uploads, AI requests, saves, publication, deletion and order changes. «آموزش بدون اعمال تغییر» bypasses an action as explanation only; completion distinguishes reviewed lessons from practiced lessons.

## Controller and integration

- `src/lib/mentor/lessons.ts`: versioned lesson and step IDs, Persian instructions, targets, route changes, prerequisites, preparation and completion events. Increment a lesson’s version when changing the meaning of its saved checkpoints.
- `src/components/admin/mentor/MentorProvider.tsx`: one provider inside `AdminShell`, navigation protection, progress and session state. Driver and its CSS load only when a lesson starts.
- `MentorRunner.tsx`: waits up to ten seconds for visible targets, offers retry/prerequisite/pause, keeps selected-record scope, handles dialogs and keyboard access, and cleans up overlays/listeners on exit.
- `data-mentor`: stable control anchors. `data-mentor-record`: record identity, retained only in memory. `data-mentor-form`: confirmed operation identifier. Custom controls can expose `data-mentor-valid` and `data-mentor-available` booleans.
- `ActionForm` accepts optional `mentorId`, `mentorRecord`, `mentorDirty` and `onSuccess` props. It reports only successful action results, with the submitted form as its scope. Custom editors emit `mentorSuccess` after confirmed responses, before navigation. Authentication failures emit `mentorAuthRequired`.
- Content tabs handle the explicit `MENTOR_PREPARE` event. The mentor never clicks a save, upload or AI button programmatically.

Instruction steps use Next. Form steps validate existing values and can advance after a committed field change; invalid fields keep the current step. Save/request steps advance only on the expected success event from the selected target. Skipping any required practice marks the lesson reviewed.

Progress uses `lapiran-admin-mentor-v1` in localStorage with an in-memory fallback. It contains lesson versions, step IDs, completion status and the invitation preference; no form values, customer details or record IDs. Reload never restarts a lesson automatically. Resume re-enters form prerequisites or record selection; same-page pause/resume retains the live form. Unrelated navigation pauses the guide. Mentor navigation warns before leaving edited forms.

The instructions occupy a reserved side area on wide screens and a separate lower area on smaller screens. Targets remain reachable through scrolling. The popover uses Persian typography, RTL, theme colors, reduced-motion preferences and a keyboard loop that includes numeric, date and file inputs. Application dialogs temporarily own focus and hide the guide.

## Verification with isolated data

The browser tests perform real writes. Their setup refuses a base URL other than the dedicated local test server. `mentor-ui-server.mjs` blanks environment-file credentials for external services, uses the fixed local `_test` database below, and writes Next output to `.next-mentor` so another development server can remain running.

```bash
# Keep MongoDB running in its own terminal.
mkdir -p /tmp/lapiran-mentor-mongo
mongod --dbpath /tmp/lapiran-mentor-mongo --port 27139 --bind_ip 127.0.0.1 --replSet mentor-test

# In another terminal, initialize once (existing review/order workflows need transactions).
node --input-type=module -e 'import mongoose from "mongoose"; await mongoose.connect("mongodb://127.0.0.1:27139/lapiran_mentor_test?directConnection=true"); await mongoose.connection.db.admin().command({replSetInitiate:{_id:"mentor-test",members:[{_id:0,host:"127.0.0.1:27139"}]}}); await mongoose.disconnect();'

# Run once against an empty database; the base seed refuses nonempty databases.
MONGODB_URI=mongodb://127.0.0.1:27139/lapiran_mentor_test \
  node --conditions=react-server --import tsx scripts/admin-ui-seed.ts
MONGODB_URI=mongodb://127.0.0.1:27139/lapiran_mentor_test \
  node --conditions=react-server --import tsx scripts/mentor-ui-fixtures.ts

node scripts/mentor-ui-server.mjs
# In another terminal:
PLAYWRIGHT_BASE_URL=http://localhost:3165 \
  npx playwright test tests/ui/mentor.spec.ts --workers=1

npm run lint
npm run typecheck
npm test

# Stop the isolated dev server before building and starting production mode:
node scripts/mentor-ui-server.mjs --build
node scripts/mentor-ui-server.mjs --production
```

Coverage includes every lesson target, complete product creation, server validation failures, actual ActionForm saves, AI/import success and failure, customer-controlled operations, tab switching, explicit record selection, prerequisites/empty lists, review opt-out, pause/reload/resume, unsaved navigation, authentication expiry, storage failure, dialogs, mobile layout, keyboard access, and reduced motion. AI responses are mocked; product/note writes use the isolated database. No live storage uploads or paid AI requests are made by these tests.
