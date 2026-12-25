# Small extras that ride on the build steps

A build step may carry a small extra that a later step needs, because its files are open anyway. One row for each extra.
A step fills in its own rows in its own pull request: `done`, or `left out` with the step that does it then. `open` means
that the step has not been built yet; the last column then names the steps that wait for the extra. A row marked **must**
cannot be left out quietly: left out, it becomes a small pull request of its own before the step that needs it. The
clean-up of the folders (C01) starts when no row is open.

Rules for every extra: its own test and its own line in the pull request; nothing a user sees changes; where it touches
papers, the pay page, sign-in, menus or links, the first commit holds today's output in a test and the second moves the
code. New texts hold no name, host or student code.

| Extra | Step | Done or left out | Who does it then, or waits for it |
|---|---|---|---|
| The function that hides phone numbers stands alone and takes any text (`apps/api/src/common/rules/phone-mask`); this list is started | P01 | done | |
| Names of students, titles of meetings and files, and invite texts, typed by staff, go through the same mask for a teacher | P01 | left out | the step that next opens those answers |
| The answers of the calls (log and permission request) go through the same mask for a teacher | P01 | left out | mask before `whatsapp_calls_enabled` is switched on |
| **must** Phones read features and lists loosely: an unknown field, role, lesson mark or bell kind shows as plain text and is never refused | P02 | open | T1a, T2a, T3 |
| **must** Lengths in answers are plain whole numbers; requests stay closed lists | P02 | open | C07b |
| **must** Names of saved keys on a device come from `deviceKey` and `academyKey`, which return today's names | P03 | open | C12, N3 |
| **must** Several sessions can be saved; the link path `/a/…` is reserved | P03 | open | C12 |
| `tools/scripts/ci-checks/lint/structure/modules`: the schema of a module file, with `inside` and `helpers`; `owner-of`; three printed numbers | P04 | open | C03, U4, C10 |
| Folder rules also for `deploy/` and `apps/family-mobile`, and a test that every workspace is measured | P04 | open | C02, C10, C11 |
| The folder map knows the folders that may come, so that no folder moves twice | P04 | open | C01b, H3, V1, V3 |
| Map row `people/test-accounts` → `people/users/test-accounts` in the api, the staff site, `client-core` and `shared` | P04 | open | P05, C01b, H3 |
| Map rows that keep every folder of the api, `shared` and `client-core` at 12 entries, measured on the moved trees | P04 | open | P05, C01b, C04 |
| Map rows: `messaging/numbers/crm` → `messaging/crm` with its client folders; the import of people; the left-overs of `packages/shared/src` | P04 | open | P05, C01b, CS2 |
| `job-applicants` belongs to `people` | P04 | open | M2e |
| A set of colours is data with a schema; `judge`, `wcag`, `cssVars` and `brandSet` leave the test folder; the generator can write a part of the names | P06 | open | L4 |
| Four new colour names `fillEdge`, `ornament`, `ornamentSoft`, `ornamentWash`, equal to today's values | P06 | open | P13 |
| The brand tile and the markers leave the plain `@theme` lines of `packages/web-kit/src/index.css` | P06 | open | C05a |
| Fonts and logo of papers are read by one function with a folder argument | P06 | open | C02 |
| The web upload goes through one part that can send in pieces later | P07 | open | M3a |
| **must** New answers of the chat list have the key `conversation_id`, allow an empty phone, read the summary through one view, and leave a message room for `origin` | P08 | open | K1, K5c |
| `currency` and `pay_currency` are named apart; no new fixed currency | P09 | open | C06 |
| **must** A pure move: the call that gives money back goes to `finance/stripe/refunds/`, and the webhook asks a small list whose payment it is | P09 | open | M1a |
| Card and sheet of a lesson take a title and a count of students besides one name; the sheet takes its rows from a list | P10, P17 | open | T2b2, T3 |
| The first commit only moves folders of the two kits, so that new parts have a free place; past 150 files it is a pull request of its own | P11, P12 | open | T1b |
| General parts with plain props and a showcase each: stepper, receipt viewer, page reader, total block, row with state and one button, load bar, limit line, feature-off note; words come from outside | P11, P12 | open | the steps that use them |
| The drawing of a Quran page is its own base part and takes marks and look as data | P11, P12 | open | T1b |
| `ThemeScope`; no colour or name is copied when a file loads | P11 | open | C05a |
| `Mark` and `Logo` take their pictures and the letter tile from one function `brandFiles()` | P12, P13 | open | C05a |
| Each use of gold is sorted into meaning or decoration; papers and the pay page take the set as an argument | P13 | open | C05a |
| Tab bars and menus are lists of entries with module, right and order; the home takes its blocks from a list | P15, P16 | open | C16, C17, CS1 |
| Lesson sheet, student file and settings hub come from lists; the payments tab of the file can hold a second segment | P17, P22, P30 | open | C16, C17 |
| Two empty slots, `chat.head` and `chat.composer` | P18, P19 | open | K1, K5a |
| Ways to pay lie behind a small port; the pay page is split into what is paid and the ways to pay; its style and hash come from one function | P20 | open | M1a, C05a |
| The check of a receipt (sum, counted, reason) is one kit part | P20 | open | CS3 |
| The core of booking takes the caller's scope as data; days and time, clash lines and the sum column know no package | P21 | open | M2d, T2b2 |
| Programme, length and size come from one hook `useAcademyLists` with the fixed lists for now; every list of teachers goes through one function | P21, P22 | open | C07a, C07b, M2a1 |
| «Is there a way to meet» is one pure function in `packages/shared/src/people/teachers/` | P21, P28 | open | CS1 |
| Form and page of the report take their blocks from a list, one list for each form; the body stands without its page; several children are a list; a place for `report-lines.port` | P24 | open | T1b, T2b2, U1, U2 |
| Cards in a chat come from a list, one entry a module | P25 | open | the steps that add a card |
| The pause sheet has room for one more line; the question about giving money back is one kit part | P26 | open | T2b2, M1b |
| The locked link of a template comes from one function; channel cards take a list; the form of a template knows an advertisement and its stop button | P27 | open | C08, K1, K5c, M2c |
| One table keyed by role; the teacher's file and the account page of staff take their parts from a list | P28 | open | T2a, M2e, H3 |
| The reader of sheets moves to `packages/core/src/sheet/` and its steps become kit parts; contact page and client file get the slot `contact.page` | P29 | open | CS2, K1 |
| The four boards of the sales pipeline are drawn before their page is built again | P29 | open | P29 itself |
| The state of each setting comes from one function; number, check, texts and switch stand on one ordered page; the hub can show that one setting needs another | P30 | open | C04, CS1, K1, M2c |
| Sign-in draws its ways from a list, with today's two entries in today's order; name and picture come from one place | P31 | open | C08, C11, CS6, M2d |
| Account pages are lists of rows with the slot `family.account`; the legal page reads its text from one hook | P31 | open | K1, M2b |
| The room page takes the address only from the answer to a join | P33 | open | C19, C23 |
| The share sheet and the room menu are lists; the stage takes a view of a module under the room's frame | P33 | open | T1b, M2b, U4 |
| Page pictures and their reader lie in shared folders, not under the room | P34 | open | M1b |
| Today's `<key>_enabled` switches that stay are marked so; each later step marks its own | P35 | open | the step that adds a switch |
| The driver of the old CRM is not taken out here | P35 | open | K4z1, K4z2 |
| Removals carry the header `-- contract:`; the schema of a first install is cut right after its click; `leads.follow_up_paused` stays; the coverage and showcase checks stand at zero | P36 | open | C10, C11, K1 |
