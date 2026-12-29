'use strict';
// Normal regression entry point retained. The V27 tokenized recovery supersedes
// the previous fixture's exception-on-any-background-board policy: an error is
// now isolated, other boards may finish, and explicit retry is mandatory.
// Both underlying fixtures are run here, including the former bounded PBN cases
// and stale-room/background/no-auto-retry cases retained in the recovery gate.
require('./test-robot-recovery.cjs');
require('./test-bounded-pbn-read.cjs');
