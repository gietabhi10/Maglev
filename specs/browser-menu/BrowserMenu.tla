----------------------------- MODULE BrowserMenu -----------------------------
EXTENDS Naturals
VARIABLES page, last, mode, doc, source, prompt, opened, privateReady, normalKept
vars == <<page, last, mode, doc, source, prompt, opened, privateReady, normalKept>>

Init == /\ page = "closed" /\ last = "initial" /\ mode = "current"
        /\ doc = 0 /\ source = 0 /\ prompt = "none" /\ opened = "none"
        /\ privateReady = FALSE /\ normalKept = TRUE

Open == /\ page = "closed" /\ page' = "root" /\ last' = "open"
        /\ UNCHANGED <<mode, doc, source, prompt, opened, privateReady, normalKept>>
Group(g) == /\ page = "root" /\ g \in {"site", "saved"} /\ page' = g /\ last' = "menuGroup"
            /\ UNCHANGED <<mode, doc, source, prompt, opened, privateReady, normalKept>>
Back == /\ page \in {"site", "saved"} /\ page' = "root" /\ last' = "back"
        /\ UNCHANGED <<mode, doc, source, prompt, opened, privateReady, normalKept>>
Close == /\ page # "closed" /\ page' = "closed" /\ last' = "close"
         /\ UNCHANGED <<mode, doc, source, prompt, opened, privateReady, normalKept>>
SetMode(m) == /\ m \in {"current", "new", "ask"} /\ mode' = m
              /\ UNCHANGED <<page, last, doc, source, prompt, opened, privateReady, normalKept>>

\* Only an explicit ordinary web link tap is eligible. Other navigations use the existing native path.
Tap(eligible) ==
  /\ prompt = "none" /\ opened = "none"
  /\ IF ~eligible \/ mode = "current"
        THEN /\ opened' = "native" /\ prompt' = "none" /\ source' = doc /\ last' = "native"
        ELSE IF mode = "new"
          THEN /\ opened' = "none" /\ prompt' = "newEvent" /\ source' = doc /\ last' = "event"
          ELSE /\ opened' = "none" /\ prompt' = "askEvent" /\ source' = doc /\ last' = "event"
  /\ UNCHANGED <<page, mode, doc, privateReady, normalKept>>
Receive == /\ prompt \in {"newEvent", "askEvent"} /\ source = doc
           /\ IF prompt = "newEvent"
                 THEN /\ prompt' = "none" /\ opened' = "new" /\ last' = "new"
                 ELSE /\ prompt' = "choose" /\ opened' = "none" /\ last' = "ask"
           /\ UNCHANGED <<page, mode, doc, source, privateReady, normalKept>>
Discard == /\ prompt \in {"newEvent", "askEvent"} /\ source # doc
           /\ prompt' = "none" /\ last' = "discard"
           /\ UNCHANGED <<page, mode, doc, source, opened, privateReady, normalKept>>
Cancel == /\ prompt \in {"choose", "private"} /\ prompt' = "none" /\ last' = "cancel"
          /\ UNCHANGED <<page, mode, doc, source, opened, privateReady, normalKept>>
Choose(kind) == /\ prompt = "choose" /\ source = doc /\ kind \in {"new", "group"}
                /\ prompt' = "none" /\ opened' = kind /\ last' = kind
                /\ UNCHANGED <<page, mode, doc, source, privateReady, normalKept>>
ChoosePrivate == /\ prompt = "choose" /\ source = doc /\ prompt' = "private" /\ last' = "privateStart"
                 /\ privateReady' = FALSE
                 /\ UNCHANGED <<page, mode, doc, source, opened, normalKept>>
PrivateReady == /\ prompt = "private" /\ source = doc /\ privateReady' = TRUE /\ last' = "ready"
                /\ UNCHANGED <<page, mode, doc, source, prompt, opened, normalKept>>
OpenPrivate == /\ prompt = "private" /\ source = doc /\ privateReady
               /\ prompt' = "none" /\ opened' = "private" /\ last' = "private"
               /\ UNCHANGED <<page, mode, doc, source, privateReady, normalKept>>
\* A document change also invalidates any outstanding choice or private-session preparation.
Move == /\ doc = 0 /\ doc' = 1
        /\ prompt' = IF prompt \in {"newEvent", "askEvent"} THEN prompt ELSE "none"
        /\ opened' = "none" /\ last' = "move"
        /\ UNCHANGED <<page, mode, source, privateReady, normalKept>>
Reset == /\ opened # "none" /\ opened' = "none" /\ last' = "reset"
         /\ UNCHANGED <<page, mode, doc, source, prompt, privateReady, normalKept>>
Next == Open \/ (\E g \in {"site", "saved"} : Group(g)) \/ Back \/ Close
        \/ (\E m \in {"current", "new", "ask"} : SetMode(m))
        \/ (\E eligible \in BOOLEAN : Tap(eligible)) \/ Receive \/ Discard \/ Cancel
        \/ (\E kind \in {"new", "group"} : Choose(kind)) \/ ChoosePrivate \/ PrivateReady \/ OpenPrivate \/ Move \/ Reset
Spec == Init /\ [][Next]_vars
TypeOK == /\ page \in {"closed", "root", "site", "saved"} /\ mode \in {"current", "new", "ask"}
          /\ prompt \in {"none", "newEvent", "askEvent", "choose", "private"} /\ opened \in {"none", "native", "new", "group", "private"}
BackReturns == last = "back" => page = "root"
OpenAtRoot == last = "open" => page = "root"
CurrentSource == last \in {"new", "group", "private"} => source = doc
CancelDoesNotOpen == last = "cancel" => opened = "none"
PrivateBeforeLoad == last = "private" => privateReady
NormalTabsKept == normalKept
=============================================================================
