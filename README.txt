RAJINI CARD BATTLE (v35 - real cards in collection/packs, back navigation, readable stat numbers)

DEPLOY (GitHub Pages)
1. Extract this ZIP and upload ALL 13 files in this folder to your repository root (replace old files).
2. Open your GitHub Pages HTTPS link and tap Settings > Refresh App Cache so the browser loads v35.

NEW IN v35: security - player names from other players are now escaped before being shown, so a name can never run code in your game.

NEW IN v34: the bottom bar (Home, Cards, Awards, Settings) now works on every screen size and replaces the Collection, Achievements and Settings buttons on the home page.

NEW IN v33: the screen stays awake during a match and in the lobby (Screen Wake Lock), and is released when you leave.

NEW IN v32: the outer edge line, glow and rarity label now use the card's GRADE colour (S gold, A rose, B violet, C green, D steel blue), so the border matches the card inside.

NEW IN v31: 2v2 option removed from the home screen. Stat bars are now a thin line under each stat row, so the number is never covered, and the picked stat is highlighted without a gold fill.

NEW IN v30:
- Collection and card packs now show the SAME card as in the match (grade medallion, frame, Tamil title, stat plates), scaled to fit.
- Stat numbers always sit on top of the bar and stay readable, even for very high values.
- (2v2 Teams removed from the menu in v31.) 2v2 Teams mode was: vs computer pick your team (Gold or Blue) before starting; your partner is opposite you. Online: players see team colours in the lobby and tap Switch Team (2 per team; empty seats become bots). Team score = sum of both players' round wins. Steal never targets your teammate.
- Mobile navigation: the phone Back button/gesture now goes back inside the app (closes popups first, asks before leaving a match), plus a bottom bar (Home, Cards, Awards, Settings).

NEW IN v29 (gameplay):
- Difficulty (home screen): Easy computer picks stats at random most of the time; Normal picks its highest stat; Thalaivar computer compares each stat against the whole deck to pick its best one and can double its stakes.
- Double stakes (vs computer only): tap DOUBLE STAKES x2 before choosing a stat. The round is worth double points for whoever wins it. Each side gets 2 per match. Not available in online matches yet.
- Punch lines: when a card with a famous line wins a round, the line flashes on screen (English or Tamil). Other Legendary/Superstar winners show "THALAIVAR STYLE!".

NEW IN v28: swagger style - diagonal corner cuts, gold speed-slash across the poster, bold italic title, Tamil title + year line, star emblem (sunglasses on Superstar), parallelogram stat plates, star on the card back.

NEW IN v27: every grade has its own card colour - S brown & gold, A crimson & rose-gold, B royal purple, C emerald, D steel blue. Also applies to collection and pack tiles.

NEW IN v26: Elite card theme - espresso-brown leather, antique-gold double frame, serif titles, rank medallion, gold stat plates, brown card back, matching collection and pack tiles.

FIXES AND NEW IN v25
- Card look: gloss highlight, rarity glow, Epic rainbow foil, Superstar spinning gold border + looping shine, bigger card text, posters fill the frame, stat bars coloured by value (green 85+, gold 70+).
- Haptics: short vibration on tap, flip, win, lose, tie, ability and victory (follows the Sound setting).
- Update toast: when a new version is ready the app shows "Update ready - tap to reload".
- Tamil: How to Play now says 63 cards and includes the Card Packs and Gold Theme section; better Tamil line height and font.
- Manifest: added "id" so installs stay consistent across updates.
- UI: focus outlines, press feedback, lighter muted text, soft stage background, win glow.
- Sound/background fix: no sound while the app is in the background or after leaving a match; the game keeps running when you switch apps (timer and bot continue) but stays silent; pack and fx timers are cancelled when you leave their screen.
- Service Worker cache bumped to rajini-battle-v25.

NOT DONE YET (ideas for later): mulligan, combo bonus, daily reward pack, emoji reactions, reconnect option, turn-timer ring, first-launch tutorial, collection badges.
