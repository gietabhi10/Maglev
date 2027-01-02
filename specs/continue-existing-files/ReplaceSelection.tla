------------------------- MODULE ReplaceSelection -------------------------
\* A Replace answer names the torrent instance, output folder and exact files
\* from the sheet. A fresh poll or a remove and re-add may change any of them.
CONSTANT DESIGN
VARIABLES current, shown, replaced, bad
vars == <<current, shown, replaced, bad>>

Choices == [instance: {1, 2}, folder: {"first", "second"}, files: {{1}, {2}, {1, 2}}]
Init ==
  /\ current = [instance |-> 1, folder |-> "first", files |-> {1}]
  /\ shown = current
  /\ replaced = FALSE
  /\ bad = FALSE

Show ==
  /\ shown' = current
  /\ UNCHANGED <<current, replaced, bad>>

Change ==
  /\ current' \in Choices
  /\ UNCHANGED <<shown, replaced, bad>>

Replace ==
  /\ ~replaced
  /\ IF DESIGN = "currentChoice" THEN shown = current ELSE shown.files = current.files
  /\ replaced' = TRUE
  /\ bad' = (shown # current)
  /\ UNCHANGED <<current, shown>>

Next == Show \/ Change \/ Replace
Spec == Init /\ [][Next]_vars
NoStaleReplace == ~bad
=============================================================================
