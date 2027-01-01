# The classroom: books in meetings, one show button, marking by sliding

In our own room a teacher found only the mushaf: no other book, no way to add a PDF, no obvious way to
hide what is shown, and every word marked by its own tap. This page is the plan for one pull request.
The mushaf is docs/73, books are docs/74.
The upload fix it needs is docs/81 §7, already in place: do not make that fix again here.
Two open drafts touch the same files, #1692 (`book-saved.ts`) and #1685 (book and mushaf
schemas, i18n): keep the edits there small.

## 1. What changes for people

1. In an internal meeting the person who leads has «الكتب», as in a classroom lesson: the mushaf, the
   library's books that are switched on, and their own PDFs. Everybody in the meeting follows the page.
2. One button beside «الكتب» hides what is on the stage for everybody, and shows it again on the same page.
3. On the web a finger or mouse slid across the words marks each word it crosses. A tap works as today.
   Only words somebody meant are marked: a press marks nothing by moving until it goes sideways.

Unchanged: Google Meet lessons have no books. A guardian's login in a lesson only watches. Students on
the mushaf point and shade, when the teacher allows it, and never place a mistake. Nothing marked in a
meeting is saved to a report. No recording. The two typed books stay switched off in the library until
a teacher has read them; this work does not turn them on.

Sliding on the **phone** is not in this pull request (section 7).

## 2. The rule for every message and answer

Installed apps keep working beside the new ones in the same room. No room message is added or changed,
and no existing answer gains a field. New data comes from new routes, whose answers are plain
`z.object`.

One case is not covered: a book opened in a **meeting**. A web page loaded before this release cannot read
it and shows «could not be loaded» in place of the videos until the page is reloaded or the book is
hidden. A phone app that is not updated keeps the videos. So release while no meeting is running.

## 3. Books in a meeting

**Routes**, beside the lesson's and with the same request and answer shapes, in a new module folder of
`lesson-books`: the list `GET /meetings/:id/books`, and a book's pages and text by the room token in the
body, as for a lesson.

| Who leads                                            | The list                                                                                               |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A teacher                                            | the books open to all teachers and those given to them; their own PDFs too if they created the meeting |
| An admin                                             | ready and switched-on library books, never another teacher's own; their own PDFs as a teacher has      |
| An assistant or sales login that created the meeting | the books open to all teachers                                                                         |

- The list asks for the permission and the role check of the meeting's join: whoever can lead can read it,
  nobody else. Its answer carries `can_upload` and `uploads_to_library`.
- Pages and text need a room token signed for this very meeting, the meeting joinable now
  (`canJoinMeeting`), and the book ready and switched on. A teacher's own book is served only in a meeting
  that teacher created. In a meeting somebody else created `can_upload` is false for a teacher.
- A switched-on library book given only to some teachers can be read by the people of any open meeting who
  have its id. That is accepted: it is the academy's own library, and ids are not listed to guests.
- Guests read what is shown with the token they already have. A token of a lesson, or of another meeting,
  is refused; a meeting's token is refused on the lesson routes.
- No table, no migration, and no change to joining.
- Lesson routes and their tests stay as they are. An admin who is the lesson's own teacher keeps the
  books they have today.

**Clients.** The book access takes the existing room target `{ kind, id }` instead of `lessonId`, on both
kits, and the route set comes from a table by kind. Query keys hold no token. An upload refreshes both
lists. A guest, a guardian and an invited family see no books button.

**Uploads in the sheet.** An admin's PDF without a teacher record becomes a library book (docs/81 §7). That
asks for `books.manage`, which a custom admin role may leave out: then `can_upload` is false from the start
and there is no `own_pending`. The
meeting's list says so (`uploads_to_library`), and the sheet says that teachers see it after it is given
to them in the library. In `own_pending` the list then names the library uploads this admin added that are
being prepared or failed lately, within the limits of a teacher's own; never another person's, and never a
teacher's own book. An assistant or a sales login gets none. While a file is being prepared its row stands
alone: the list is read again until the book appears by itself, or the row says why it failed. A lesson's
list does not name a library file, so there the line after the upload stays. The button is hidden when
`can_upload` is false.

**A lesson of another teacher.** Its list is refused to an admin (`not_lesson_teacher`). The sheet then says
in one plain line that the teacher of the lesson opens its books, with no retry, and the refusal is not
asked for again in that room. The Quran and the stop button stay. Any other failure keeps its line and its retry.

**Words in a meeting.** Nothing there is a lesson and no mark reaches a report, so the shared mushaf and a
shared book name no lesson, teacher, student or report in a meeting: «الحاضرون», «الضيوف», «المضيف/ة» and «علامات
هذا الاجتماع» (`mushaf.meeting`, `bookRoom.*Meeting`). Lessons keep their words.

**The switch turned off.** When `classroom_books_enabled` goes off while a book is on the stage, each leader's
client, web and phone, closes it for everyone once it has read the new value and is connected. The rule is
one hook in `client-core` (`useCloseBookWhenOff`). A phone keeps its settings for a day, so there only an
answer of the last five minutes counts.

## 4. One button to show and hide

**Words first.** While the mushaf is shown its button reads «المصحف مُشارَك», which does not say that a
second tap hides it. It becomes «إيقاف مشاركة المصحف» / "Stop sharing the mushaf", as the board already
says it.

**The button** sits beside «الكتب», inside `BooksButton`, on both kits:

- Something is on the stage: it hides it for everybody.
- Nothing is: it shows the last book on its last page, with its marks. With no last book it shows the
  mushaf. With the mushaf switched off as well there is no button.
- «الكتب» always opens the sheet.

**Memory.** One local value, `last: { book, page } | null`, set when a book leaves the stage,
whichever way: a close, another book opened in its place, or a sync that says another book or «no book».
Choosing the Quran clears it. It is saved with the marks the leader's store already saves, defaults to
null for older saved values, and is never sent. Picking the remembered book in the sheet opens it on its
page; the kind (typed or PDF) comes from the picked row, never from memory. A book that is refused when
shown again is forgotten, and one short line tells its leader.

**Leaders.** Several people may lead one meeting; each has their own memory. An assistant who created the
meeting leads it and gets the button. An admin visiting a lesson gets it only for the mushaf, as today.

**The last thing shared wins.** A leader's phone that is not updated shares the mushaf and leaves an open
book as it is. When an updated leader with a book on the stage hears another leader's live mushaf `open`,
it closes the book for everyone with the existing `close`. A sync is not such a message. Updated leaders
close the book before they open the mushaf, so they never answer each other.

**Marks after an open.** Opening a book sends the marks this leader holds on it right after the `open`, as
the existing sync message with `first: false` in every chunk: receivers only add those, and an app that is
not updated already merges them. So a leader who joined while the book was hidden gets the marks of the
one who shows it, and its own answer to a reconnecting leader no longer takes them away. A book without
marks sends nothing more. Two limits stay. Only the leader who opens sends: when the one who joined late
opens the book itself, it still lacks the others' marks. And adding cannot erase: a mark that was erased
while a leader was away, before the book was hidden, comes back when that leader shows the book. **Do not**
send a sync with `first: true` there: it replaces what other leaders marked, and those marks go to the
lesson report.

**Look.** On the web the words are hidden below `sm`, so its icon differs from the book's (`stop` while
on). On the phone it must fit at 360 wide under the microphone's or the camera's card and beside «المزيد»;
there the short words name what comes back, «إظهار المصحف» or «إظهار الكتاب», and hiding is just «إخفاء».
Where both do not fit in one line the button takes a second one. Under a card the rows then scroll, so the
round buttons stay (docs/35 §3).

## 5. Marking by sliding, on the web

- One set-only method on each pen in `client-core`: a slide **sets** and never toggles; a word that already
  has the kind stays as it is and sends nothing. Taps keep `tapWord`.
- Per tool: mistake, tajweed and note set that kind; shade turns each crossed ayah on once; erase clears
  each crossed word; point moves with the finger and does not switch off.
- Each word is sent as it is crossed, with today's messages. Nothing waits for the end of the slide.
- Typed books: skip a word that already carries that whole-word kind, because marking again adds a second
  one. Letter marking ignores a slide. A slide with the note tool opens the note for the last word only.
- PDF pages have no words. The highlighter already slides there; nothing changes.
- **An allowed student.** Mushaf: point and shade only. Typed book: a tap and a slide mark nothing until the
  student has picked a tool, on the web and the phone; the panel then shows none as chosen and its hint
  says to pick one. The eraser does not slide for a student, so one gesture cannot clear the teacher's
  marks. A leader's tool left from a PDF page shows, and works, as the mistake.
- One shared pointer hook on the page wrapper finds the word under the pointer
  (`elementFromPoint(…).closest(…)`). Primary pointer and primary button only. A slide starts when a
  second word is reached: then the first word is set too, and the click that follows is swallowed. A touch
  that stays on one word is still a tap.
- Vertical scrolling and pinch still work: `touch-action: pan-y pinch-zoom` and no text selection, on the
  wrapper and only for viewers who may mark. `pointercancel` ends the slide; words already crossed stay.
- The browser sends a finger's first moves before it takes them for scrolling. So a finger marks nothing
  until it is about 10 px from where it went down, and mostly sideways: then the words on the way there
  are set too, the first one included, and the slide may go on in any direction. A finger that first goes
  mostly up or down marks nothing until it is lifted. A second finger ends the press, wherever it lands,
  so a pinch marks nothing more. A stylus and a mouse wait in the same way: a mouse pulled up or down
  off a wrong word marks nothing.
- A press that leaves the page before it slides is over, also when it comes back with the button still
  held, and the next press anywhere ends the one before it.
- A mouse press within 500 ms after a tap (any press that did not slide) was let go, at most about 10 px
  from there, starts no slide. Many
  touchpads hold the mouse button by themselves for a finger put down right after a tap. A press after a
  real slide may go on from its last word, and a press at another place slides at once. The browser's own
  click stays, so a double tap on one word does what two taps do.
- While the page is zoomed in by a pinch, a finger or a stylus moves the page and marks nothing by moving,
  and taps and a mouse's slide still mark. A slide under way when the zoom changes ends.
- Words stay buttons, so keyboard and screen reader use does not change.

## 6. Two small repairs in the phone's room

- The camera button does nothing and says nothing when the phone blocks the camera. It gets what the
  microphone has: the reason, and the way to the phone's settings, on a card with the same limits.
- The preview's `remember` line («We keep this choice, so next time you join straight away») is not true for
  a meeting, which keeps no choice. It shows only where it is true; docs/35 §3 says where that is.

## 7. Left for later, on purpose

- Sliding on the phone. React Native gives no position for a word inside a paragraph, and on justified
  lines today's tap can already pick a neighbour. The word positions have to be proven on a real Android
  phone first; typed books come before the mushaf.
- Safari on an iPhone may take a slide that has begun for scrolling once the finger drifts up or down.
  It needs a real iPhone to decide.
- A teacher's phone that rejoins forgets its open book. That is its own fix.
- A teacher's own PDF in a meeting somebody else created.
- Two leaders who reconnect at the same moment: each may take the other's page as it was, so a mark made
  meanwhile can be lost, and one that was erased can come back.
- The books switch turned off while the only leader left is on a phone app that is not updated: nobody closes
  the book, and it stays on the stage until an updated leader joins or that leader rejoins alone.
- A leader's client reads the settings again when its room or app is opened, comes back to the front or gets
  its connection back, not by itself in between. Until then a switch turned off closes nothing, and one turned
  on again still counts as off there, so that client closes a book which another leader opens (on a phone for
  five minutes at most).

## 8. Behaviour and its test

Every line starts as a failing test.

- List: each row of the table in section 3; an assistant who did not create the meeting, a guardian and
  another role are 403; an unknown meeting is 404; listed in `owned-routes.json`.
- Pages and text: a guest of this meeting reads a switched-on book; refused for another meeting's token, a
  lesson's token, a badly signed one, a meeting that ended, was cancelled or revoked or is outside its
  window, a book switched off, not ready, or somebody else's own.
- Every existing lesson-books test passes unedited; a meeting token on a lesson route is refused.
- Clients: the target picks the route set; no token in a URL or key; an upload refreshes both lists; guest,
  guardian and invited family have no button; no save control in a meeting.
- Button: hide on page 14 and show gives page 14 with its marks; book, Quran, hide, show gives the Quran;
  nothing opened gives the mushaf; both switches off gives no button; hiding twice keeps the memory; a
  sync that says «no book» keeps it; two leaders do not disturb each other's marks.
- Nothing sent contains `last`; a saved value from before it still parses with marks and notes kept.
- Pens: each tool on a slide, a word crossed twice, a word already marked, a typed word already marked, the
  student's limits, a student's tap with no tool, a leader's tap unchanged.
- Pointer hook: slide, tap, one-word slide, second finger, right button, cancelled slide, page turned in
  the middle, a viewer who may not mark.
- Only meant words, on the hook and through both pages, with a marking tool and the eraser: a mouse press
  up to 500 ms after a tap at the same place marks nothing, later or at another place it slides, after a
  slide it goes on; a mouse pulled straight down marks nothing; a press let go beside the page is forgotten.
- Live rooms (`classroom-live.yml`): `classroom-live.meeting-book.spec.ts`, where a leader opens a book in a
  meeting, a guest sees page 1 then page 2, the button hides it and shows page 2 again; and
  `classroom-live.slide.spec.ts`, where a teacher slides over a line and the other side sees each word
  marked, then a tap still works; and a real mouse pulled down, or pressed again right after a tap, marks
  nothing more. Add both to `e2e/areas.json`, and the books and mushaf paths that can
  break them to the workflow's triggers.
- The switch turned off: a teacher and an admin close the book on both kits, once; nobody else, and not while
  the switch is unread, old or the room is reconnecting.
- A meeting's mushaf, for each role on both kits: no lesson, teacher, student or report; a lesson keeps its words.
- An admin whose role leaves out `books.manage`: no upload offered and no library row.
- Camera blocked for good: the reason and the settings button show; allowed later: the camera opens only after
  the person asks. The preview line only where docs/35 §3 lets it show.
- Screens in Arabic and English, light and dark, 360 and 390 wide.
- Correct docs/74 where it says who may upload and where books appear.
