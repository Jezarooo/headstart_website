# Follow-ups after eca-tokens (0.4.0)

## Text sizes (agreed by Jeremy, 16 Dec 2026)
Move the ECA Catalog Browser to V2's text rules: 16px base (today 15px) and nothing under 12px (today 40 sizes are below it; the smallest is 0.6rem).
- A preview in the browser on headstart.local at 1440px showed the tiny badges and labels getting easier to read ("Clashes with…", "INCLUDED", category labels, the day counts). Nothing broke at that width.
- Still to check: phone width, the children bar, the wish list column, the print timetable.
- This is a visible change on live, so it needs its own plan, approval and UAT. It is a new task opened after 0.4.0 is handed over, because it touches the same files (app/src/v5.css and the plugin assets).
