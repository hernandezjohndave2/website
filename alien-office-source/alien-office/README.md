# Alien Office

An office floor of terminal coding agents, each drawn as an alien at a desk.

    npm install
    npm start

Needs Node 18+, a C/C++ toolchain for node-pty, and at least one agent CLI on your PATH (`claude`, `codex`, ...).

- Every agent is a real process in a pseudo-terminal (node-pty), shown with xterm.js.
- An alien types while its terminal is producing output, then goes idle and reports to Memeguel (the first agent). Idle aliens wander to the printer, coffee machine or whiteboard.
- Add up to 5 agents with any command. Use the box under the floor to message the selected agent.

## Using the CraftPix sprites
Download the pack, export frames to `renderer/sprites/<color>/<animation>_<n>.png`, then replace `alien()` in `renderer/renderer.js` with `g.drawImage(...)` calls. Check the CraftPix license page first.
