# Security

## LeetCode cookie

The optional `LEETCODE_SESSION` and `csrftoken` values are stored in
`~/.dsh/dsh-leetcode-notebook/config.json` on the local machine. The plugin
tries to set mode `0600` and never returns the values to the browser. The page
only learns whether a cookie is configured and, after an explicit check,
whether it is still valid.

If you believe the cookie leaked, sign out of LeetCode to invalidate the
session, then clear the login in the plugin settings.

## Local code runner

The local runner executes the code you type. It is a convenience, not a
security sandbox. It runs in a short-lived child process with a timeout, but
it runs with your user permissions. Do not paste untrusted code.

## AI editing

AI edit mode sends the selected note to the configured model and asks for a
small set of local patch operations, not a full-file rewrite. The page applies
those operations to a preview and writes only after the user chooses **Apply to
note**. Front matter and unrelated sections are preserved. It does not silently
modify files.

## Review notes

Notes are ordinary Markdown files. Path traversal is rejected, reads and writes
are restricted to the configured review folder, and files are capped at 2 MB
for reading and 4 MB for saving. Deleting a note deletes the file directly;
there is no trash.
