---------------------------- MODULE AnswerSheet ----------------------------
VARIABLES sheet, result, busy, notice
vars == <<sheet, result, busy, notice>>
Init == /\ sheet = "open" /\ result = "none" /\ busy = FALSE /\ notice = FALSE
Answer == /\ sheet = "open" /\ ~busy /\ busy' = TRUE /\ result' = "none"
          /\ UNCHANGED <<sheet, notice>>
Fail == /\ busy /\ busy' = FALSE /\ result' = "error"
        /\ UNCHANGED <<sheet, notice>>
Keep == /\ busy /\ busy' = FALSE /\ sheet' = "closed" /\ result' = "none" /\ notice' = TRUE
Success == /\ busy /\ busy' = FALSE /\ result' = "none"
           /\ UNCHANGED <<sheet, notice>>
Close == /\ sheet = "open" /\ ~busy /\ sheet' = "closed" /\ result' = "none"
         /\ UNCHANGED <<busy, notice>>
Next == Answer \/ Fail \/ Keep \/ Success \/ Close
Spec == Init /\ [][Next]_vars
ErrorVisible == result = "error" => sheet = "open" /\ ~busy
NoticeVisible == notice => sheet = "closed"
=============================================================================
