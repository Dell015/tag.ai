/** The longer explanations behind the small "i" buttons (InfoTip). [title, text]. Rules are in docs/COPY_GUIDE.md. */
export const INFO = {
  seats: ["About seats", "Add people in the order they sit, going clockwise. Seat 1 plays first, then the phone goes to seat 2. Use the arrows to move someone, or Shuffle seats for a random order. Your friends do not need the app: everyone plays on this phone."],
  nondrink: ["About non-drinking mode", "Every drink on a card becomes a dare. Refuse a truth and you do a dare. Refuse a dare and you answer a truth. Nobody drinks."],
  free: ["About free cards", "Every deck has 30 free cards. Unlock a deck once with coins to play all of its cards for good, plus every card we add to it later."],
  topics: ["About skipped topics", "Cards about these topics are left out of the whole game. Choose together before you start. Your usual list is saved in Settings."],
  skip: ["Skip or refuse?", "Skip swaps the card for a new one. It is free and it is still your turn. Refuse means you keep the card but will not do it, so you take what the bottom line says."],
  wild: ["About wild cards", "A rare challenge for the table. It also ends any rule that is on. Fail it and you take 2 or 3 shots."],
  coins: ["About coins", "Coins unlock decks and looks for good. Playing is always free. Pay by GCash or bank transfer QR. We check every payment by hand and add your coins within 15 minutes."],
  invite: ["About invites", "Your friend must be 18 or older and sign up with your link or code. You each get 30 coins after they finish their first game, about an hour after they sign up. You can earn from up to 20 friends."],
  posting: ["About posting", "Other players see your card and your name right away. You can post 5 cards a day. Say it plainly, like \"take a shot\". No real names, phone numbers or links."],
  suggest: ["About suggestions", "An admin reads every card before it joins a deck. You can see here if yours is waiting, in the game or not used, and why. You can send 5 a day."],
} as const satisfies Record<string, readonly [string, string]>;

export type InfoKey = keyof typeof INFO;
