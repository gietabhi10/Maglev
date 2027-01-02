----------------------------- MODULE ForgetSheet -----------------------------
VARIABLES sheet, busy, result, notice
vars == <<sheet, busy, result, notice>>
Init == /\ sheet = "open" /\ busy = FALSE /\ result = "none" /\ notice = "none"
Start == /\ sheet = "open" /\ ~busy /\ busy' = TRUE /\ UNCHANGED <<sheet, result, notice>>
Finish(r) == /\ busy /\ r \in {"done", "failed"} /\ busy' = FALSE /\ sheet' = "closed" /\ result' = r
             /\ UNCHANGED notice
Announce == /\ sheet = "closed" /\ result # "none" /\ notice = "none" /\ notice' = result
            /\ UNCHANGED <<sheet, busy, result>>
Cancel == /\ sheet = "open" /\ ~busy /\ sheet' = "closed" /\ UNCHANGED <<busy, result, notice>>
Next == Start \/ (\E r \in {"done", "failed"} : Finish(r)) \/ Announce \/ Cancel
Spec == Init /\ [][Next]_vars
BusyKeepsSheet == busy => sheet = "open"
NoticeAfterClose == notice # "none" => sheet = "closed"
=============================================================================
