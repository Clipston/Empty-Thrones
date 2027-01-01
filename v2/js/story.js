// Everything that is said in the campaigns. A talk is a list of [who, line, mood?]: who is a roster id, "you", or null for the one line of telling a scene may have.
//   talk: heard on arriving, once · say: on the battle card · after: the loser's line · scene: what follows a boss · lose: the winner's line, if the table talk won't do
// House rule: people tell the story. Short, dry, kind, and every scene turns on something.
import { addLines } from "./roster.js";

// ---------- what the eight new lords say at the table (the same nine occasions as js/barks.js) ----------
export const NEW_LINES = {
  wenna: {   // everyone is a passenger; she reports what the river thinks
    intro: ["Mind the gap. It's a river.", "Sit in the middle. Less rocking.", "Evening. Can any of you swim?", "I do one crossing an hour. This is it."],
    hit: ["That's the current. I did say.", "You leaned. Never lean.", "Bump.", "Everyone gets wet once."],
    hurt: ["That'll want tar.", "She still floats.", "I've taken on worse than that.", "Hm. Pipe's gone out."],
    block: ["River's shut.", "Ropes held. They do.", "You want the next boat.", "Not at this hour, you don't."],
    rich: ["Fares. It's mostly wet.", "Exact money. There's a first.", "We sit a bit lower with this aboard."],
    throne: ["It's a seat. I'll row from it.", "Rides high, this chair.", "I've sat down. Nobody cross without me."],
    out: ["I'll swim. It isn't far.", "Well. I've seen the bottom before.", "Somebody tie her up for me.", "Keep the oar."],
    win: ["Other side. Off you get.", "There. Nobody drowned.", "That'll be one gold each.", "You just keep going until it's land."],
    taunt: ["I've carried calves with more balance.", "You play like you row. I've seen you row.", "No hurry. The water's got all day.", "I've looked at you. You'd float."],
  },
  rook: {   // has been paid by every side, and remembers them by the soup
    intro: ["I've a week between wars.", "Which side am I on? Mine? Lovely.", "Is there soup? I ask first, now.", "Captain Rook. Paid until Friday."],
    hit: ["That one was included.", "Sorry. Habit.", "Nothing in it. It's just work.", "I trained on a pumpkin. You're close."],
    hurt: ["Good. I was getting stiff.", "That's the side I sleep on.", "The last lot hit harder. Worse soup.", "I'll put that on the invoice."],
    block: ["Saw it. One eye's plenty.", "I've been shot at by professionals.", "You'd want a ladder for that.", "No. I've unpacked."],
    rich: ["That's a winter. Or one horse.", "Paid up front. I'm quite moved.", "Now I can afford principles."],
    throne: ["I usually stand next to these.", "Never been paid in chair before.", "So this is what they were shouting about."],
    out: ["Let it be noted I was only hired.", "Retreating. I'm very good at it.", "Short war. I've liked worse.", "Is the other side hiring?"],
    win: ["That's the contract. Sign here.", "We won? Who's we?", "I'll take mine in soup.", "Somebody tell the other army."],
    taunt: ["I've lost to better. For more money.", "I fought for your side once. Thin soup.", "I've seen sieges move quicker.", "Hold it by the other end."],
  },
  quill: {   // admits to forging everything, and is vain about the workmanship
    intro: ["Quill. That is nearly my real name.", "These cards are genuine. I'd know.", "I signed in for you. It's very like.", "Ignore the ink. It's evidence."],
    hit: ["An original. I rarely do those.", "Signed and dated.", "Observe the line. No wobble.", "I practised that one on a baron."],
    hurt: ["That was real. How vulgar.", "You've smudged me.", "Not the writing hand.", "I'd have put more shading on that."],
    block: ["That shield is a copy. A good one.", "Returned. It was misspelt.", "I have a note here excusing me.", "You want my other address."],
    rich: ["Some of these are even the Crown's.", "Two are mine. Guess which.", "So that's what real ones weigh."],
    throne: ["The chair is real. The claim is mine.", "I drew this once. It sits lower.", "I have the papers. They're still drying."],
    out: ["Tell them it was somebody else.", "I was never here. I've a letter saying so.", "I'll be back, under another name.", "That isn't even my signature."],
    win: ["It's genuine! Hold it to the light.", "A perfect likeness of winning.", "Nobody will believe it. I'd better sign.", "I had the certificate made already."],
    taunt: ["Your face needs another draft.", "I know that bluff. I sell it.", "I could do a better one of you by noon.", "You press too hard. It shows."],
  },
  hob: {   // runs a kitchen over his shoulder, to a boy called Pim
    intro: ["Sit. Have you eaten? Sit anyway.", "Pim! More chairs!", "You're thin. We'll fix that after.", "Hands washed? Let me see."],
    hit: ["Hot! I did say hot!", "That's how you joint a chicken.", "Pim! Did you see that? Pim!", "Mind. Ladle coming through."],
    hurt: ["Ow. Pim! Butter!", "I've had worse off the oven door.", "That's my stirring arm.", "Is that blood? It's jam. Is it jam?"],
    block: ["Not in my kitchen.", "Lid's on.", "Cast iron, that pan.", "Nobody touches it till it's ready."],
    rich: ["That's butter till spring.", "Pim! Get the good onions!", "I keep it in the flour. Forget I said."],
    throne: ["I've been on my feet since four.", "Pim! I'm sitting down! Come and look!", "Nice chair. Nobody's ever fed it."],
    out: ["Somebody stir that. Clockwise!", "Pim! You're in charge! Oh dear.", "Done to a turn, I am.", "I'll be by the oven. It's warm."],
    win: ["Right. Everybody eats.", "Pim! We won! Put the big pot on!", "It only wanted time.", "Nobody leaves without a plate."],
    taunt: ["You want salt, you do.", "I've seen dough make up its mind faster.", "Pim could beat you. Pim's holding a tray.", "Are you playing that, or resting it?"],
  },
  tansy: {   // speaks for a goose named Chancellor, who is in charge
    intro: ["This is Chancellor. She's the clever one.", "Don't look her in the eye.", "She's already decided about you.", "We can't stay. She's got the common to run."],
    hit: ["She told me to.", "That's for not bringing bread.", "She'd have gone for the knees.", "Chancellor says: again."],
    hurt: ["Ow! Chancellor, are you having that?", "She saw. She doesn't forget.", "That's a feather you owe us.", "I've been bitten harder at breakfast."],
    block: ["Nobody gets past her. Ask the bull.", "She's got her wings out. I'd stop.", "She hissed first. I only ducked.", "Nice try. She yawned."],
    rich: ["She sits on it. You try taking it.", "That's a lot of corn.", "I said spend some. She said no."],
    throne: ["Chancellor's having the chair. I'll stand.", "Budge up, she says.", "She's nesting. That's that."],
    out: ["We're off. She's not even upset.", "I'm out. She says she isn't.", "Somebody shut the gate after us.", "She let that happen. We'll be talking."],
    win: ["She'd like you all to leave now.", "We won! She thinks she did.", "Who's a good goose? She is. She knows.", "Home in a line, please. Smallest last."],
    taunt: ["She's seen ducks do better.", "She says you smell of fox.", "You're scared of her. That's sensible.", "She isn't angry. That's her face."],
  },
  anselm: {   // up all night with his lamps, so half asleep; the lamps have names
    intro: ["Is it evening? Then good evening.", "Sit by the light. That one's Ruth.", "Wake me when it's my turn.", "I've two hundred and four lamps to see to."],
    hit: ["Oh. Was that me?", "I dreamed you'd do that.", "Mind the wick.", "Forgive me. I was aiming at a moth."],
    hurt: ["I'm awake.", "That went right through the cowl.", "You've singed the beard. I do it weekly.", "Mm. There's a draught now."],
    block: ["The glass is on. It won't blow out.", "My eyes were shut. Did it work?", "The wind tries that every night.", "Hush. Some of them are asleep."],
    rich: ["Oil for the winter.", "It shines. I keep trying to trim it.", "So much light in one purse."],
    throne: ["May I? I've been up since dusk.", "It has a very good back for sleeping.", "I'll just close my eyes on it."],
    out: ["Good night.", "Leave one lit for me.", "Oh, is it over? Lovely.", "At last. Somebody mind Ruth."],
    win: ["Did I? I must have been awake.", "There. Now everyone can see to go home.", "That's the last one lit.", "Softly, please. It's nearly morning."],
    taunt: ["You play like a draught.", "I've watched moths think harder.", "Take your time. I'll just rest these.", "You'd be lamp forty. It flickers."],
  },
  odile: {   // shutting up the family house; speaks to everyone as if they were seven and up past bedtime
    intro: ["Sit up. Elbows.", "I have one hour. Then I lock up.", "I play to win. You have been told.", "Is that how you shuffle? Never mind."],
    hit: ["That is for fidgeting.", "Again, and properly this time.", "I don't say sorry. I say next.", "Nailed shut."],
    hurt: ["That was allowed. I checked.", "Better. You meant that one.", "One does not say ouch.", "I grew up with the monarch. I've had worse."],
    block: ["That door has been shut for years.", "No. And use the handle.", "I saw that coming up the drive.", "Shutters."],
    rich: ["One keeps it in a tin, like a person.", "It was in the piano.", "I don't spend. I put away."],
    throne: ["I have dusted it more than they sat in it.", "It is furniture. Watch.", "They had it first. I have it last."],
    out: ["Correctly done. I hated it.", "Then you may lock up.", "I'll see myself out. I know the way.", "Nobody let you have that. Remember it."],
    win: ["Nobody let me win. I asked.", "Bed.", "That is how it's done. Lights out.", "Put the cards back in order, please."],
    taunt: ["The monarch sulked, too. At seven.", "You have jam on your cards.", "I can wait. I taught a monarch to tie boots.", "Speak up, or don't."],
  },
  monarch: {   // cannot bear to be let off; delighted by every honest blow
    intro: ["No bowing. It puts me off.", "Budge up. My feet hurt.", "I've walked a long way for this.", "Look at the cards, please. Not the coins."],
    hit: ["You could have stopped that. Couldn't you?", "Was that polite? Be honest.", "Tell me you tried.", "Sorry. No. I'm not."],
    hurt: ["Ow! Oh, well done!", "Do that again.", "You meant it. I could tell.", "Nobody's done that since the goose."],
    block: ["Good thick coat. It's mostly patches.", "I've slept under worse weather.", "Not yet. Ask me again.", "Rained off."],
    rich: ["That's me on there. Terrible likeness.", "My own face, over and over.", "I never used to carry any. People said keep it."],
    throne: ["Oh. This again.", "It wobbles on the left, you know.", "I'll sit. Only for the view."],
    out: ["I lost! Did everybody see?", "Beaten. Say it again, slowly.", "Wonderful. Help me up.", "That's my hat, then."],
    win: ["Did you let me? You did, didn't you?", "Oh. I won. Again.", "Honestly, now. Was that your best?", "Never mind. Same time tomorrow?"],
    taunt: ["Don't be nice. I can smell it.", "Play the good one. I know you have it.", "I've had blisters with more nerve.", "I've a hat I can leave in, you know."],
  },
};
addLines(NEW_LINES);

// ---------- The Vacant Seat ----------
// The classic campaign's own paragraphs, given to the people who were standing in them. Boss talks are the classic ones.
export const SEAT = {
  intro: [
    ["regent", "The monarch is not at home. A walk, I understand."],
    ["you", "When did they leave?"],
    ["regent", "Eleven years ago, in the evening. It is a temporary arrangement."],
    ["regent", "Three locks on this door. Three keys, three halls, three lords who like things as they are."],
    ["you", "Which one first?"],
    ["regent", "Whichever you please. I should pack a clean shirt.", "smug"],
  ],
  iron1: {
    talk: [["garrick", "Halt! This bridge is held."], ["you", "Who asked you to hold it?"], ["garrick", "Nobody. I was hoping for company.", "smug"]],
    say: ["garrick", "Cross, by all means. After we've argued."],
    after: ["garrick", "Fine. Cross. I'll walk with you, I hadn't finished my point."],
  },
  iron2: {
    talk: [["aldric", "Hinges. Market days only."], ["garrick", "Aldric! Tell them they cheated on my bridge."], ["aldric", "I don't do bridges. Sit. We'll see."]],
    say: ["garrick", "I'd like a second opinion. He agrees with me."],
    after: ["aldric", "Here. A hinge. You'll know when you need it."],
  },
  iron3: {
    talk: [["elspeth", "Nobody sees the Warlord without crossing the yard. I promised to say so."], ["you", "And those two?"], ["elspeth", "They are here because it is loud."]],
    say: ["aldric", "What? Speak up."],
    after: ["aldric", "Put the hinge away. It isn't for this gate."],
  },
  iron4: { say: ["corvane", "Four kings told me to kneel. I have the same chair still. They do not."], after: ["corvane", "Shut the door behind you. I like it barred."] },
  stone1: {
    talk: [["elspeth", "I'm sorry about the wait. I promised the Abbess nobody gets in without a game."], ["you", "I haven't been waiting."], ["elspeth", "Then I'm sorry about what comes next."]],
    say: ["elspeth", "I did apologise first. I wrote it down."],
    after: ["elspeth", "Sign the guest book, please. Under the last one who won. You'll see that ink has gone brown."],
  },
  stone2: {
    talk: [["morwen", "Supper is taken in silence here. One can win a great deal at a silent table."], ["elspeth", "Lady Morwen, you're talking."], ["morwen", "I have finished my soup, dear.", "smug"]],
    say: ["morwen", "Hush. And pass the bread."],
    after: ["morwen", "Here is the salt. Nobody else has been given the salt."],
  },
  stone3: {
    talk: [["aldric", "Bell's cracked. I'll mend it."], ["isolde", "He has not told me what that costs."], ["morwen", "Elspeth and I are keeping those two apart. Do come and sit in the middle."]],
    say: ["isolde", "One bell, cracked. One smith, hopeful."],
    after: ["aldric", "Hit it once, to be sure. Still cracked. But the Abbess knows you're coming up."],
  },
  stone4: { say: ["thessaly", "I have outlived four kings, and the man who carved these stairs."], after: ["thessaly", "Go down slowly, child. You know which one."] },
  gold1: {
    talk: [["osric", "Onto the scale, friend. Everything that comes ashore is weighed."], ["you", "And?"], ["osric", "A little light. Shall we play for the difference?", "smug"]],
    say: ["osric", "I'd put you down as luggage, but luggage pays."],
    after: ["osric", "Your stamp. The ink is one gold. No, no. Let it go. I feel quite unwell.", "hurt"],
  },
  gold2: {
    talk: [["isolde", "This ledger is the Magnate's. That one is mine. They are a cup of wine apart."], ["osric", "And a very good cup it was."], ["isolde", "Sit. You are about to be entered in one of them."]],
    say: ["isolde", "Please keep your sleeves off the remainder."],
    after: ["isolde", "I have put you in the second ledger. It is the one I believe."],
  },
  gold3: {
    talk: [["osric", "Bids until the candle goes out! Today's lot: an introduction to Magnate Vael."], ["garrick", "I don't want to meet him. I want to outbid you."], ["morwen", "It is a very short candle. I brought it.", "smug"]],
    say: ["osric", "Do I hear two? I hear two. I said it myself."],
    after: ["garrick", "Somebody light that again. I can't see who I'm arguing with."],
  },
  gold4: { say: ["midas", "I bought the sea. I have been short of things to want ever since."], after: ["midas", "So that is what losing is like. I may buy some more."] },
  regent: { say: ["regent", "Three keys, three locks, five chairs. That one is yours."], after: ["monarch", "Do mind the left arm.", "calm"] },
  choice: [["sit", "Sit down"], ["leave", "Leave it empty"]],
  sit: [
    [null, "You mend the left arm first, with Aldric’s hinge. Then you sit. The chair is colder than it looks, and it faces the door."],
    ["osric", "A licence, if you please. I've been queueing since noon."],
    ["garrick", "I'm in the queue. I only came in to argue."],
    ["elspeth", "What have you promised so far? I'll write it down."],
    ["monarch", "Don't get up. I'm only leaving through the kitchen. Is this jam anybody's?", "smug"],
  ],
  leave: [
    ["aldric", "So that's what the hinge was for."],
    ["you", "It wobbled."],
    ["thessaly", "Then I have one grave to spare. I'll put beans in it."],
    ["monarch", "Keep the window open for it, would you? I was going for a walk."],
    [null, "The doors stay open. People come in out of the rain, look at the chair, and after a while begin to talk to each other instead."],
  ],
};

// ---------- The Long Walk ----------
// What was being looked for: one person who wouldn't let the monarch win. Sixty-one villages, and everybody was polite.
export const WALK = {
  intro: [
    ["isolde", "This was in the monarch's other coat. Debts, promises, and sixty-one games of cards."],
    ["you", "Who won?"],
    ["isolde", "That column is empty. I have not slept since I saw it."],
    ["you", "Where does it start?"],
    ["isolde", "At the ferry. One crossing, unpaid, eleven years ago. Do keep receipts."],
  ],
  ferry: {
    talk: [["you", "I've come to pay for a crossing. It's eleven years late."], ["wenna", "I never charged for it. I saw the coin, I saw the face, and I said no, majesty, you keep that."], ["wenna", "I've fished drowned men out who looked more cheerful.", "hurt"]],
    say: ["wenna", "You'll pay or you'll win. Either gets you over."],
    after: ["wenna", "There. You won and you paid. That's all anybody wants, I think."],
  },
  inn: {
    talk: [["quill", "This coin is my work. The nose alone took nine days."], ["osric", "The monarch sat in that very chair, and played him for the bill."], ["quill", "I let them win, naturally. They thanked me, went out to look at the moon, and left the bill.", "smug"]],
    say: ["osric", "The bill is still open. So is the bar."],
    after: ["quill", "You've paid in real money. I'd forgotten the colour."],
  },
  geese: {
    talk: [["you", "It only says, 'Sorry about the goose.'"], ["tansy", "It was the goose did it! Bit them on the first day, just there. They laughed till they had to sit down.", "smug"], ["tansy", "Stayed three weeks. Then my cousin showed me a coin, so I curtsied. Gone by morning.", "hurt"]],
    say: ["tansy", "Chancellor says you can go first. She doesn't mean it."],
    after: ["tansy", "She's let go of your sleeve. That's as good as a medal."],
  },
  mill: {
    talk: [["garrick", "I'd shake hands, but I'm holding this beam. 'Just for a moment,' says the monarch."], ["you", "When was that?"], ["garrick", "Spring before last. Best argument I ever had, until somebody called them majesty. Then I had to agree with everything.", "hurt"], ["aldric", "I brought a nail."]],
    say: ["aldric", "Wheel turns. Beam doesn't. That's a mill."],
    after: ["garrick", "Look, no hands! What do people do with these all day?"],
  },
  causeway: {
    talk: [["you", "It says, 'The last lamp.'"], ["anselm", "We lit two hundred and three of them together. They asked me to leave one dark, for the way home."], ["wenna", "I've rowed into it twice."]],
    say: ["anselm", "We'll play until it gets light. Then I can't see."],
    after: ["anselm", "You won. I saw most of it."],
  },
  light: {
    talk: [["isolde", "I came by carriage. Sixty-one villages, sixty-one games, and each one stops while the monarch is winning."], ["quill", "Far too tidy. I'd have put in a loss or two, for the look of it."], ["you", "Nobody is that good."], ["isolde", "No. I have seen them play."]],
    say: ["isolde", "It turns every nine seconds. I make it ten. Somebody is keeping one."],
    after: ["isolde", "One loss, mine, in ink. So it can be done."],
  },
  market: {
    talk: [["osric", "The soft hat? I sold them that hat! 'Something nobody will know me in.' I charged double, since I knew them."], ["tansy", "It says here they owe you for a herring."], ["osric", "The herring was a gift. I put it on the bill, as a gift."]],
    say: ["osric", "Fresh this morning. Which morning is between me and the herring."],
    after: ["osric", "You didn't go easy on me at all. How refreshing. Ow.", "hurt"],
  },
  border: {
    talk: [["rook", "Halt. This is the border. It used to be over there, but this side has soup."], ["elspeth", "The monarch asked me to hold the gate until they came back. I am holding it."], ["you", "There's no fence."], ["elspeth", "Nobody asked me about a fence."]],
    say: ["rook", "No war this week. You'll do."],
    after: ["elspeth", "You may cross. You could have walked round. Thank you for not walking round."],
  },
  odile: {
    say: ["odile", "I am closing things up. Mind the nails."],
    after: ["odile", "Well? It's uphill. Off you go."],
    before: [
      ["odile", "Boots. I have done the shutters and the piano. The throne is next: two planks, six nails, and nobody has to sit in it again."],
      ["you", "You're on the list. It only says, 'Odile, sorry.'"],
      ["odile", "Does it.", "hurt"],
      ["odile", "Win, and you may keep your chair. I shall play properly. I always have, bar once."],
    ],
    scene: [
      ["odile", "Well. That is how it's done.", "hurt"],
      ["odile", "On the day they were crowned I let them win. I thought it would be a nice present. They never asked me to play again."],
      ["odile", "After that, everybody did it.", "hurt"],
      ["you", "You could go up and tell them."],
      ["odile", "At my age, uphill? You tell them. Say I had the better hand.", "smug"],
    ],
  },
  orchard: {
    talk: [["morwen", "The monarch was to come and prune in March. I ought to have asked which March."], ["hob", "I'm here for the plums. Six jars a month, and nobody will say who eats it."], ["you", "Did they play you?"], ["morwen", "I was ahead, so I put a good card back. One is kind to guests. They noticed, dear. They thanked me for the tea, and found their hat.", "hurt"]],
    say: ["hob", "You're thin. We'll play, then you'll eat."],
    after: ["morwen", "You didn't spare me at all. Take a plum."],
  },
  table: {
    talk: [["wenna", "We thought we'd walk up behind you. See how it comes out."], ["rook", "I let the old one win, by the way. I thought that was only me."], ["quill", "I did."], ["anselm", "I was asleep, but I believe I did."], ["wenna", "All that way on foot to lose one game of cards, and nobody would let them.", "hurt"]],
    say: ["tansy", "Nobody's letting you win. We've talked about it."],
    after: ["wenna", "Go on up, then. We'll sit here and not look."],
  },
  bench: {
    say: ["monarch", "It's a bench. That's a chair with room for somebody else."],
    after: ["monarch", "That's two losses, counting the goose. I shall need a longer list.", "smug"],
    before: [
      ["monarch", "You'll have come about the money."],
      ["you", "Everyone's paid. The goose wouldn't settle."],
      ["monarch", "No. She's the only honest one on the road.", "smug"],
      ["monarch", "I suppose you know who I am."],
      ["you", "Yes."],
      ["monarch", "Ah. Well. I'll get my hat.", "hurt"],
      ["you", "Sit down. I'm going to beat you."],
      ["monarch", "You had better mean that.", "smug"],
    ],
    scene: [
      ["monarch", "I lost.", "hurt"],
      ["you", "You did."],
      ["monarch", "You weren't being kind?"],
      ["you", "I was cold. Your sister says she had the better hand."],
      ["monarch", "She did! I saw it! Forty years I've been waiting for her to say so.", "smug"],
    ],
  },
  choice: [["again", "Deal again"], ["home", "Walk home"]],
  again: [
    ["monarch", "Again? Are you sure? People usually have somewhere to be."],
    ["you", "Deal."],
    [null, "It gets too dark to see the cards, and neither of you mentions it. Down on the causeway one lamp is still unlit. It can wait."],
  ],
  home: [
    ["monarch", "I think I'd like to go home. Is it far?"],
    ["you", "Eleven years, the way you came. About an hour if we go straight down."],
    [null, "The old monarch lights the last lamp on the causeway. Odile is standing under it with a pack of cards, looking as if she had only just arrived."],
  ],
};

// ---------- One Night in the Kitchens ----------
export const KITCHEN = {
  intro: [
    ["hob", "Kitchen's shut! There's one jar of plum jam left in this palace, and it's for tomorrow's tart."],
    ["you", "What happened to the other five?"],
    ["hob", "If I knew that, I'd sleep.", "hurt"],
    ["hob", "Nobody goes near it tonight. Pim! Bolt the door!"],
    ["you", "Is that a coal chute?"],
  ],
  coal: {
    talk: [["tansy", "Mind out. Chancellor went down first."], ["you", "Why is there a goose in the coal?"], ["tansy", "She can smell plum. What's your excuse?", "smug"]],
    say: ["tansy", "She went in white. We don't talk about it."],
    after: ["tansy", "Go on, then. She says bring her a spoonful."],
  },
  cellar: {
    talk: [["garrick", "Shh! I'm hiding. He says I owe him for a barrel."], ["osric", "I can see you, Garrick. You are holding a candle."], ["garrick", "It's dark!"]],
    say: ["osric", "Tasting is free. Swallowing is two gold."],
    after: ["garrick", "Up those stairs, and keep quiet. Somebody else went by, before you."],
  },
  scullery: {
    talk: [["elspeth", "I promised to dry. I didn't ask how many plates there were."], ["isolde", "Four hundred and twelve. One has jam on it."], ["you", "Fresh?"], ["isolde", "Still tacky. An hour at most."]],
    say: ["elspeth", "Please mind the plates. They aren't playing."],
    after: ["isolde", "Small steps, a walking boot, and they don't wash up. I've made a note."],
  },
  hearth: {
    talk: [["hob", "Who let you in? Pim! Who let them in?", "angry"], ["you", "The goose."], ["hob", "There's a goose? No. Sit. I can't throw out anybody that thin."]],
    say: ["hob", "Lose, you get soup. Win, you get soup. Sit."],
    after: ["hob", "Beaten on my own hearth. Take some bread for the road. Pim! Bread!", "hurt"],
  },
  larder: {
    talk: [["rook", "I'm guarding the cheese. Best-run war I've been in."], ["morwen", "They were my plums, you understand. I came to see how they were getting on."], ["you", "In the dark?"], ["morwen", "They prefer it, dear.", "smug"]],
    say: ["rook", "Cheese behind me, one door in front. I've held worse."],
    after: ["morwen", "Go in, dear. I think somebody has beaten us both to it."],
  },
  jam: {
    say: ["monarch", "One jar. One spoon. You see how it is."],
    after: ["hob", "Lick the spoon, not the jar. Pim! Not the jar!", "smug"],
    names: { monarch: "The Night Gardener" },
    before: [
      ["you", "There's somebody in the cupboard."],
      ["monarch", "No there isn't."],
      ["you", "You've jam on your chin."],
      ["monarch", "I'm the night gardener."],
      ["you", "It's a cupboard."],
      ["monarch", "It's a small garden.", "smug"],
      ["hob", "Two of them! Pim! There's two of them!", "angry"],
    ],
    scene: [
      ["monarch", "Fairly won. It's a good one, that. We had a hot July.", "hurt"],
      ["hob", "I know your face from somewhere."],
      ["monarch", "People say so. It's a common face. You'll have seen it on the money."],
      ["hob", "You only had to ask, you know. Nobody ever asks.", "hurt"],
      ["monarch", "Is there any bread?"],
      ["hob", "Is there any bread! Pim! Is there any bread!", "smug"],
      [null, "It takes four spoons in the end, and the goose has the jar."],
    ],
  },
};
