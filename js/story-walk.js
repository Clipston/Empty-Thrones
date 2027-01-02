// The Long Walk, parts two and three.

// ---------- part two: The Winter Road ----------
// A letter comes eleven years late. There is a sixty-second village, in the fold of the map, and it has been laying the table ever since.
export const WINTER = {
  intro: [
    ["pell", "Letter for the Monarch. Sorry about the delay. There was a dog."],
    ["monarch", "How long a delay?"],
    ["pell", "Eleven years. It was quite a young dog.", "smug"],
    [null, "It says, 'The table is laid. Come when you like.' It is signed by the sixty-second village."],
    ["monarch", "There are sixty-one. I walked them. I counted.", "hurt"],
    ["isolde", "There is a fold in the map."],
    ["you", "I'll go."],
  ],
  post: {
    talk: [["pell", "I'd better come along. I've never delivered an answer before."], ["you", "Do you know the way?"], ["pell", "I know the way as far as the dog."]],
    say: ["pell", "I've a very good card here. It's from about March."],
    after: ["pell", "I meant to play that one hours ago. It came to me late.", "hurt"],
  },
  iceferry: {
    talk: [["you", "The river's frozen. We could walk across."], ["wenna", "You could. Then what would I be?", "hurt"], ["anselm", "She pushes, and I hold the lamp. Nobody mentions the ice."], ["you", "One crossing, then, please."]],
    say: ["wenna", "Mind the gap. It's under there somewhere."],
    after: ["wenna", "Same fare. You had the same river."],
  },
  sledge: {
    talk: [["tansy", "Chancellor won't walk in snow. She says it's beneath her."], ["osric", "I hired them the sledge. By the goose."], ["you", "Who pulls it?"], ["osric", "It turns out that was in the small print.", "hurt"]],
    say: ["tansy", "She's sitting on the blankets. You can ask her for one. I wouldn't."],
    after: ["osric", "Take the rope, would you? I have a doctor's note. Quill wrote it."],
  },
  smithy: {
    talk: [["garrick", "Don't open the... Now there's snow in. I was holding that door."], ["aldric", "He holds things."], ["garrick", "I begin to think it's what I'm for.", "smug"], ["you", "Have you heard of a sixty-second village?"], ["aldric", "Made them a gate once. Good gate. Never saw who it was for."]],
    say: ["aldric", "Fire's on that side. Losers sit on this side."],
    after: ["aldric", "Nails, for your boots. Hit them in. Take the boots off first."],
  },
  bed: {
    talk: [["odile", "There is one bed in this hut, and there are three of us. The postman is asleep in the woodpile."], ["monarch", "I followed you. I'd said I wouldn't. My feet said otherwise."], ["odile", "We shall play for it. Nobody is to be noble."], ["you", "What does the loser get?"], ["monarch", "The dog. It's been following Pell for eleven years. It's very warm.", "smug"]],
    say: ["odile", "No one is to let anybody win. I've had a lifetime of that."],
    after: ["monarch", "I lost! Again! Move over, dog.", "smug"],
  },
  signpost: {
    talk: [["isolde", "Sixty-one names on this post, and one bare board."], ["quill", "I was paid to letter it. Then the map was folded, and I couldn't find the place, to ask how it's spelt."], ["you", "Did you tell anyone?"], ["quill", "I put it on a list. It's a long list. I see now that it was somebody's village.", "hurt"]],
    say: ["quill", "It points that way. I can vouch for the pole."],
    after: ["isolde", "I have unfolded the map. It goes on a good deal further than we thought."],
  },
  drift: {
    talk: [["elspeth", "The border is under here somewhere. I'm standing where I think it is."], ["rook", "We've dug up two gates and a cow. The cow was surprised."], ["you", "When did anyone last come through from the other side?"], ["elspeth", "Nobody comes through. Every winter somebody walks to the edge, looks down the road, and goes back again.", "hurt"]],
    say: ["elspeth", "I thought they were lost. I'd have waved."],
    after: ["rook", "Up through the pass. If you find another cow, she's ours."],
  },
  snowed: {
    talk: [["hob", "Nobody's going out in that. There's soup. It's mostly snow."], ["tansy", "It's been two days. We know all each other's stories."], ["garrick", "I don't know mine. I keep being interrupted."], ["anselm", "I have left a lamp at the turning, in case of anybody."], ["you", "There's nobody up here."], ["anselm", "That's what the lamp is for."]],
    say: ["hob", "Deal. If we stop playing, somebody will sing."],
    after: ["anselm", "Look, up there. Another lamp. I didn't light that one."],
  },
  gate: {
    talk: [["hild", "You're late.", "angry"], ["pell", "There was a dog."], ["hild", "Eleven winters. I've swept this path every morning, in case."], ["monarch", "I didn't know you were here.", "hurt"], ["hild", "No. Nobody does. That's why we wrote."]],
    say: ["hild", "Wipe your boots. I've waited too long to be angry out of doors."],
    after: ["hild", "Hm. Come in, then. Not by that door, that's the good door. No. Yes. That door."],
  },
  laid: {
    say: ["hild", "Elbows off. That cloth was my mother's."],
    after: ["hild", "Leave the plate. You'll be wanting it again. Won't you?"],
    before: [
      [null, "The cloth has been ironed until the roses came off it. One plate, one cup, one chair. Nobody has ever sat there."],
      ["monarch", "All this is for me?"],
      ["hild", "That's the good plate."],
      ["you", "Where do the rest of you eat?"],
      ["hild", "In the kitchen. Standing up. One doesn't like to use it.", "hurt"],
      ["monarch", "For eleven years?"],
      ["hild", "Sit down, majesty. You, bring the log box. I'm going to beat somebody at this table if it's the last thing I do.", "angry"],
    ],
    scene: [
      ["hild", "Lost. At my own table.", "hurt"],
      ["monarch", "You've spilt something. On the cloth."],
      ["hild", "So I have."],
      [null, "She looks at the stain for some time. Then she shouts, and the whole village comes in, and everybody has brought a chair."],
      ["hild", "Mind the one under the table. That's Wick. There's no other child up here, so Wick plays both sides."],
      ["wick", "I always win. I always lose, as well.", "smug"],
      ["you", "Who taught you?"],
      ["wick", "My left hand. It cheats."],
    ],
  },
};

// ---------- part three: Midsummer ----------
// Everybody the player has beaten has practised all winter. And the best of them is ten years old, and they all let Wick win.
export const MIDSUMMER = {
  intro: [
    ["tansy", "Sixty-two villages, one common, and Chancellor's the judge!"],
    ["you", "Of what?"],
    ["tansy", "Cards! You've beaten everybody, so everybody's been practising. All winter. It's been horrible.", "smug"],
    ["isolde", "The column that says 'Who won?' used to be empty. Now it has the same name all the way down."],
    ["you", "Whose?"],
    ["isolde", "Yours. They have noticed."],
  ],
  wicket: {
    talk: [["quill", "Programmes! Full results inside!"], ["you", "It hasn't started yet."], ["quill", "I had to guess. I put you down to win. It was that, or draw you a moustache."], ["tansy", "Chancellor's put you down to lose. She knows something.", "smug"]],
    say: ["tansy", "She's the judge, so don't argue. Also, don't run."],
    after: ["quill", "There! Page four, as printed. The price has just gone up."],
  },
  bell: {
    talk: [["garrick", "Ring the bell with one blow and win a ham! I've been at it since breakfast."], ["aldric", "He argues with it."], ["you", "Have you rung it?"], ["aldric", "Took it down. Mended it. It was flat.", "smug"]],
    say: ["garrick", "I practised all winter. I've won four arguments. One was with a person."],
    after: ["garrick", "Beaten! But it was close, wasn't it? Say it was close. No! Don't say it!"],
  },
  pies: {
    talk: [["hob", "First prize for pies goes to whoever beats the cook."], ["osric", "I've entered one. I bought it from him. It's very good."], ["hob", "You're still thin. I take that personally."]],
    say: ["hob", "You'll taste all nine. Then we'll see who can think."],
    after: ["osric", "I came second to him with his own pie. And he's told everybody.", "hurt"],
  },
  oriel: {
    talk: [["oriel", "Come in. You were about to knock."], ["you", "It's a tent."], ["oriel", "You were about to say so.", "smug"], ["you", "So who wins?"], ["oriel", "I see a great many cards, and somebody small. Sit down. I saw you sit down."]],
    say: ["oriel", "I know what you'll play. I don't always know what I will."],
    after: ["oriel", "I saw that coming. I only hoped I was wrong. It's the worst of the work.", "hurt"],
  },
  raft: {
    talk: [["rook", "It's a race. She won't have it that it's a race."], ["wenna", "You get there when you get there."], ["you", "Who's winning?"], ["rook", "We are. There's only us."], ["wenna", "There was a duck.", "smug"]],
    say: ["rook", "I've trained for this. I got up early. Twice."],
    after: ["wenna", "You beat us, and we still came down the same river. I like that about it."],
  },
  flowers: {
    talk: [["morwen", "Hers is bigger, of course. One can always use horse."], ["odile", "It is a marrow. It isn't meant to be subtle."], ["you", "Who's judging?"], ["odile", "You are. Choose carefully. One of us knows where you sleep.", "smug"]],
    say: ["morwen", "I have waited all winter for this, dear. It's what I'm good at."],
    after: ["odile", "We shall share the cup. She can have it in winter, when nothing grows."],
  },
  rain: {
    talk: [["pell", "It's going to rain. I've a letter here to say so. Oh."], ["hild", "Forty people under one cart. It's the best party I was ever at.", "smug"], ["oriel", "It stops at four."], ["you", "Did you see that?"], ["oriel", "I asked a farmer."]],
    say: ["hild", "Budge up. And pass the good plates along."],
    after: ["hild", "It's pouring, and nobody's gone home. Look at that. Nobody's gone home.", "hurt"],
  },
  four: {
    talk: [["monarch", "We've been beating each other since November. It's been glorious."], ["odile", "Forty-one games to forty."], ["you", "To whom?"], ["odile", "We aren't saying. We'd have to stop.", "smug"]],
    say: ["monarch", "Nobody's let me win in months. I've never slept better."],
    after: ["monarch", "Lost, in front of sixty-two villages! And somebody booed! Did you hear it?", "smug"],
  },
  bonfire: {
    talk: [["anselm", "It's Wick you'll play in the final. Wick has beaten everyone else."], ["hob", "Ten years old! You'll go easy."], ["rook", "Drop a card. Nobody would mind."], ["you", "Did you all go easy?"], [null, "Nobody says anything. The fire does, for a bit."], ["anselm", "We meant it kindly.", "hurt"]],
    say: ["rook", "It's only a child. Where's the harm?"],
    after: ["isolde", "I've looked it up. That is what everybody said about the Monarch."],
  },
  wick: {
    say: ["wick", "Don't do the kind face. Do your real one."],
    after: ["odile", "Nobody helped. Did you see? Nobody helped at all.", "hurt"],
    before: [
      ["wick", "Are you going to let me?"],
      ["you", "Let you what?"],
      ["wick", "They all drop cards. They think I can't see. I play both sides. I know what losing on purpose looks like.", "hurt"],
      ["you", "No. I'm going to beat you."],
      ["wick", "Promise?"],
      ["you", "I'll try as hard as I can."],
      ["wick", "Good. So will I. I've got a trick you haven't seen.", "smug"],
    ],
    scene: [
      [null, "Sixty-two villages hold their breath. Somebody's goose does not."],
      ["wick", "I lost.", "hurt"],
      ["you", "You did."],
      ["wick", "Properly?"],
      ["you", "You nearly had me, in the middle. I was frightened."],
      ["wick", "I knew it! You went quiet! You go quiet when you're frightened!", "smug"],
      ["monarch", "There. It took me sixty-one villages to find somebody who'd do that."],
      ["wick", "Again?"],
    ],
  },
  choice: [["show", "Show Wick how"], ["ask", "Ask Wick how"]],
  show: [
    ["you", "You held your Shield too long. Look."],
    ["wick", "Oh. Oh, that's good. Do that again."],
    [null, "You show Wick everything. By the time the fire is low there's a game you don't win, and you look it over twice, and it was fair."],
    ["wick", "Were you letting me?"],
    ["you", "No."],
    ["wick", "I know. I just like hearing it.", "smug"],
  ],
  ask: [
    ["you", "How did you do that, in the middle?"],
    ["wick", "You don't know? Really?"],
    ["you", "Really."],
    ["wick", "It's the left hand. You have to think what you'd do if you were cross.", "smug"],
    ["isolde", "I am starting a new column. It says, 'Who learned something?'"],
    [null, "It is full before the bread comes round."],
  ],
};
