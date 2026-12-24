# Pasko Palaro 🎄

A mobile-friendly web app for hosting Filipino Christmas party games.

**Play it here:** https://cabbagespinach.github.io/Pasko-Palaro-App/

## Games

| Game | How it works |
|---|---|
| Christmas Song Relay | Sing a song that contains the word shown. |
| Pasko Category Game | Give answers that fit the category. |
| Jumbled Letters | Unscramble the 6-letter word. |
| Password | Guess the word from one-word clues, revealed one at a time. The answer is on screen for the host. |
| Guess the Song | Name the song from a line of its lyrics. The title is on screen for the host. |
| Pinoy Henyo | Guess the word by asking yes-or-no questions. |

## How to use

1. Pick a game and tap **Start game**.
2. Tap **Next** or swipe left for the next item. Items don't repeat within a session.
3. Tap **Pause** to hide the current item, or **Quit** to end the session.

Turn on **Test mode** on the home page to try the games with sample items that never appear in the real ones.

## Editing the words

The game words in `words.js` are encoded to avoid accidental spoilers. To change them, you need [Node.js](https://nodejs.org):

```sh
node tools/bank.mjs decode bank.txt   # spoilers! writes the real words to bank.txt
# edit bank.txt
node tools/bank.mjs encode bank.txt   # checks the words and updates words.js
```

Don't commit `bank.txt`, since it contains the readable words.

## Running locally

Open `index.html` in a browser. There is nothing to install or build.
