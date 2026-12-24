# Playing online with a friend

Two players, two computers, one battle. The two games talk to each other directly and encrypted. No game server is
involved, and the game only connects to people you have invited. Each step below says who does it.

## Once: set up (both players)

1. **Install Tailscale** from https://tailscale.com/download and sign in (Google, Microsoft or GitHub; the free plan is
   enough). Tailscale makes a private, encrypted network between your computers.
2. **Connect the two computers.** The host opens the Tailscale admin page (https://login.tailscale.com/admin/machines),
   finds their own computer, chooses **Share…**, and sends the share link to the friend. The friend opens the link and
   accepts it. Now only your friend can reach your computer, and only that one computer.
3. **Note your Tailscale address.** It's shown in the Tailscale app, starts with `100.`, for example `100.74.5.53`.
4. **Get the game.** Both players need the *same version* of the game folder, so copy the whole folder to your friend.
   Then, in that folder, once: `npm install`.
5. **Use the same browser.** Both players should use Chrome (or both use Edge). Different browsers can count very
   slightly differently, and the game would then stop with "Your games no longer match".

## Each time: start a game

1. **Both:** in the game folder run `npm run dev`, then open the address it prints (`http://localhost:5177`) in Chrome.
2. **Both:** on the menu choose **Play online**. Type your name and your Tailscale address (the `100.` number) and
   press Keep. You only have to do this once.
3. **Host:** choose **Host a game**. Pick your army list, the scenario, the table and the points, then press Go. An
   **invite code** appears: press **Copy**, and send it to your friend over Signal, WhatsApp or another chat you trust.
4. **Friend:** choose **Join a game**, paste the invite code, and press Join. A **reply code** appears: press **Copy**
   and send it back to the host the same way.
5. **Host:** paste the reply code and press **Connect**.
6. **Both: read the 8 safety words aloud to each other**, by voice or video call. If they are the same on both screens,
   press **The words match**. If even one word is different, press **They don't match**, because someone may be
   between you.
7. **Friend:** pick your army list. Then you see the host's settings: press **Accept**, or Leave.
8. The battle starts. The host plays blue, the friend plays red.

Invite codes work once and expire after 15 minutes. If one runs out, the host simply makes a new one.

## During the battle

- When it is your turn your buttons work. When it is your friend's turn they're greyed out, and a banner says
  "Waiting for <friend>…".
- Questions for you appear on your screen, even in your friend's turn (for example dispelling a spell or reacting to a
  charge). Your friend sees "Waiting for <you> to answer…".
- Your mouse pointer is in your colour, and you can see your friend's pointer move on your table with their name.
- Only the host can **Save battle** and **End battle**. The friend has **Disconnect** instead.
- After every move the two games compare a fingerprint of the board. If they ever differ, both stop with "Your games
  no longer match". Nobody plays on with a wrong board.

## Stopping and carrying on another day

- **Host:** press **Save battle** before you stop. If the connection drops, the "Connection lost" box also has a Save
  battle button.
- **To carry on:** the host goes to **Load battle** on the menu and presses **Continue online** next to the battle.
  The host and friend connect as before with new codes and words. The friend's game receives the battle up to where you
  stopped, both games check the boards match, and play carries on.

## Why it's safe

- **Private network:** only people you shared your computer with in Tailscale can reach it. Nothing is opened to the
  internet, and the game uses no outside servers.
- **Encryption:** everything is encrypted twice, by Tailscale and by the browser's own connection.
- **The safety words** prove you're connected to your friend and not someone in between.
- **Fair dice:** both games pick a secret number and combine them, so neither player can choose the dice.
- **Every move is checked:** each move from your friend is checked by your own copy of the rules, and nothing they send
  is ever run as code or shown as anything but plain text.
- **What your friend's game sees:** only your name, your moves, your pointer and your Tailscale address.
