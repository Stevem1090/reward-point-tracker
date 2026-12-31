# Roadmap

## Connected email and school events
- [x] Link Outlook and Gmail accounts and save the initial `@schoolcomms.com` sender filter
- [x] Add family-scoped integration, captured event/action, digest, and notification settings
- [x] Build hourly authenticated scanning, AI extraction, deduplication, and source links
- [x] Build the collapsible dashboard tile, event details, family deletion, and task conversion
- [x] Build the 18:00 Europe/London digest view and independent push notification
- [x] Add focused tests, deploy functions, schedule jobs, and check mobile layouts at 320/411px
- [ ] Verify signed-in settings, deletion, task conversion and the 6pm notification — no preview session is available and the scheduled digest has not run
- [x] Complete live Gmail and Outlook scans, process two Schoolcomms receipts, and verify repeat-page deduplication
- [x] Fix Outlook sender-only search, complete the seven-day backfill, and verify repeat-scan deduplication
- [x] Match same-day AI title variations, merge the castle and movie/picnic duplicates, and verify repeat scans
- [x] Redesign the expanded summary as day cards with inline descriptions and action accordions; remove categories and prefer Outlook app links; verify sample layouts at 320/411px
- [x] Update existing events when later emails change their date or time, with focused regression tests and a successful deployed scan
- [ ] Open an Outlook app link on a physical phone and observe a real rescheduled school email — requires a phone with Outlook installed and a real correction email
- [x] Simplify school settings to shared AI instructions, email-only account status, scanning controls, and disconnect; test and deploy the scanner
- [x] Show each authorised Outlook/Gmail address and clarify that Enable account includes the mailbox without automatically starting scans
- [x] Lay the daily digest out as headed topic sections with bullets, shorten the notification text, and rewrite the 14–15 Dec digests
- [x] Send school summaries through the task reminder category until a phone reports it has the school category
- [ ] Confirm the 6pm school summary arrives on a phone — needs tonight's scheduled run and the user's phone

## Bill one-month changes
- [x] Store one change per bill per pay period and apply it to summary totals, exports and advice
- [x] Add, plan ahead and remove changes from inside the bill's edit screen
- [x] Confirmed changed amount means the total for that month

## Meal suggestions and half-star reviews
- [x] Preserve all existing dinners as context during partial regeneration and reject duplicates
- [x] Encourage fitting fresh ideas and unrated recipe rotation while keeping recency and variety
- [x] Support half-star reviews in storage and mobile controls
- [x] Run 28 focused tests, deploy the generator and check half-star selection at 320, 411 and 1280px
- [ ] Verify signed-in generation and rating save — external Supabase cannot provide a preview session

## Recipe deduplication
- [x] Merge the unused duplicate paneer curry into the original
- [x] Reuse existing recipes by normalised name or web link across automatic and manual saves
- [x] Run focused duplicate-matching tests and verify only the original paneer curry remains

## Dynamic household meal planning
- [x] Save family-wide summary and optional individual spice preferences
- [x] Use saved household context for full and partial generation; remove age-based spice and fixed cooking assumptions
- [x] Move Family settings from the tabs to the right-aligned title settings icon
- [x] Run focused tests and deploy the generator; isolated settings layout checked at 320, 411 and 1280px
- [ ] Verify signed-in summary save and generation — no preview sign-in is available for this external Supabase project

## Ingredient grouping
- [x] Preserve optional ingredient sections through extraction, editing, scaling, cards and printing
- [x] Apply the approved four sections to Crispy Honey Soy Chicken Noodles and verify all 24 ingredients remain
- [x] Run grouping tests and deploy extraction functions
- [ ] Verify signed-in recipe review and editing — unavailable because this external Supabase project cannot provide a preview sign-in session

## Direct Gemini
- [x] Switch all seven AI edge functions to the saved Google key, preserving feature behaviour
- [x] Pace Vinted analysis starts and preserve Google quota/error messages
- [x] Run focused tests and deploy all seven functions
- [x] Verify live Google responses through successful Schoolcomms email extraction in the deployed scanner

## Vinted drafts
- [x] Replace AI writing rules and add soft review warnings
- [x] Add description-only regeneration preserving other edits
- [x] Test five supplied real listing examples with the new prompt and prepare old/new comparison
- [ ] Tone approval — waiting for user review of the five comparisons; original photos and authenticated review flow are unavailable in this external project
- [x] Phase 1 update: short descriptions, notes per item, condition rules + reason, suggested price + pricing rules, price confirmation gate
- [x] Phase 2 batch flow (Add item, background analysis max 2, batch list, Run batch with dry run, docked runner, pause/stop, 30s pause, keep-awake, stop on unknown/login/captcha, local persistence + resume, summary, 25-item cap, "Accept all suggested prices")

## Annual dates and editable dashboard
- [x] Store family annual dates, personal dashboard layouts/preferences and idempotent reminder batches
- [x] Add annual-date editing, ages, filters and personal notification switch
- [x] Add wide expandable school/annual tiles and dashboard reorder/hide/restore edit mode
- [x] Build grouped card tasks, secure notification actions and scheduled morning reminders
- [x] Test date rules, reminder grouping, dashboard saves and mobile layout; deploy and schedule

- [ ] Confirm annual reminders and Mark done arrive on a physical phone — requires an upcoming family date and notification-enabled phone; the new Android category needs the next APK.

## Optional dashboard photo tiles
- [x] Move edit to a compact title pencil and add private, opt-in photo tiles with reorder/hide/delete
- [x] Test photo saving, cancellation, reload and mobile/desktop layout using sample accounts and storage responses; all 85 regression tests pass
- [ ] Verify a real signed-in photo upload — this external Supabase project cannot provide a preview session

## Useful dashboard tiles
- [x] Tasks, Bills and Meals summaries with inline expansion; icon-left layout for every tile
- [x] Choose the dashboard bills account in Bills settings
- [x] Test personal-task filtering, completion, bill totals/remaining payments and weekly dinners; mobile and desktop checks pass with sample data
- [ ] Verify real signed-in dashboard data and task completion — this external Supabase project cannot provide a preview test session

## Adjustable dashboard widths
- [x] Default every tile to half-width; add personal saved full-width choices in Edit mode
- [x] Adapt summaries, lists and photos to both widths; phone/desktop sample-data checks pass for Save, Cancel, reset and reload; all 102 tests pass
- [ ] Verify width saving in a real signed-in session — this user-managed Supabase project cannot provide a sandbox session
