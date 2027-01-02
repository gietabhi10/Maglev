# Browser menu and link choices

The full-width menu opens at its root. Site and Saved are groups; Back returns to the root. Home and the current tab's history are not menu rows.

The browser setting for an ordinary link tap is Current (the default), New tab or Ask. Current leaves navigation to the WebView. New tab opens an eligible link in a tab. Ask offers a new tab, a private tab, a group and Done. Done closes the choice without navigation. A long press always opens the full link menu, including its private action, independently of this setting.

Only an explicit user-gesture HTTP(S) main-frame GET link navigation can be diverted. Redirects, POSTs, special schemes, sign-in views and other navigation keep the existing path. The app accepts a proposal only for its still-active source tab and document; a missing identity, a changed document, leaving the tab, or cancellation discards it. A private choice first establishes the private session and only then loads the destination. Ordinary tabs are kept.

`Open`, `Group`, `Back` and `Close` model the menu. `Tap`, `Receive`, `Discard`, `Choose`, `ChoosePrivate`, `PrivateReady`, `OpenPrivate`, `Cancel` and `Move` model the choice and its document identity. A native event may arrive after `Move`; `Discard` drops it. The model represents the native eligibility decision as `eligible`; tests must prove that the real WebView sends only eligible taps. `CurrentSource` rejects an old document's choice, `CancelDoesNotOpen` rejects navigation on dismissal, `PrivateBeforeLoad` requires a private session before the load, and `NormalTabsKept` preserves the other tabs. `TypeOK`, `BackReturns` and `OpenAtRoot` cover menu navigation.
