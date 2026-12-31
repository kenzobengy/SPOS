cd /home/claude/wii/rep; ./mkjs.sh; git add -A; git commit -q --amend -m "Super Peppe per Wii: ${1:-prova}

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EConweMn9nTQFSUt6yREdy"; O=$(git ls-remote origin wii-esito | cut -f1); git push -qf origin wii-demo 2>/dev/null; echo "$O" > /tmp/old_es; git rev-parse --short HEAD
