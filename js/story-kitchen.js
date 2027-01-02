// One Night in the Kitchens, parts two and three. Hob has been shouting for Pim since the first page. Nobody has ever looked.

// ---------- part two: Where's Pim? ----------
export const BELOW = {
  intro: [
    ["hob", "Pim! More wood! Pim!"],
    ["hob", "Pim?", "hurt"],
    ["you", "Does he usually answer?"],
    ["hob", "Never. But he usually doesn't answer from over there.", "hurt"],
    [null, "On Pim's hook there is a note. It says, 'Gone down. P.'"],
    ["hob", "Down? There isn't any down. There's only the old... Nobody goes there."],
    ["you", "Is that a trapdoor?"],
  ],
  trap: {
    talk: [["hob", "I'll come as far as the bottom step. I've a knee."], ["tansy", "Chancellor's been down already. She came up thoughtful."], ["you", "Is there a light?"], ["hob", "Pim sees to the lights.", "hurt"]],
    say: ["hob", "One game, while my eyes get used to it."],
    after: ["hob", "You go on. If you find him, tell him I'm not cross. Tell him loudly."],
  },
  laundry: {
    talk: [["elspeth", "I promised to fold. I did ask how many, this time. They all looked at their feet."], ["isolde", "One apron, still wet. Very small stitches. He mends his own."], ["you", "Is it Pim's?"], ["isolde", "It says 'P'. In my accounts he comes under 'sundries'.", "hurt"]],
    say: ["elspeth", "Hold that corner, please. No, the other corner. No."],
    after: ["elspeth", "He's mended everybody's. Look, here's my cuff. I thought it had got better by itself."],
  },
  rats: {
    talk: [["grizel", "Stand still. You're on my best run."], ["you", "Have you seen Pim?"], ["grizel", "I see rats. I'm paid by the tail, and I'm owed for nine hundred."], ["you", "I can't see any rats."], ["grizel", "No. That's what nine hundred looks like.", "smug"]],
    say: ["grizel", "I wait, it twitches, I've got it. Go on. Twitch."],
    after: ["grizel", "Your man's been through. He leaves cheese out for them. Undoes half my work, the kind little beggar."],
  },
  icehouse: {
    talk: [["rook", "I'm hiding from a war. It's very quiet, as hiding goes."], ["aldric", "Door stuck. I'm in no hurry."], ["you", "Did Pim come by?"], ["rook", "Somebody left two blankets and a candle. I didn't know we'd been noticed.", "hurt"]],
    say: ["rook", "Play fast. It's that, or lose a toe."],
    after: ["aldric", "Somebody's oiled this hinge. Good hand with a hinge."],
  },
  bells: {
    talk: [["osric", "A bell for every room in the palace! I've been ringing for wine."], ["quill", "He's been ringing the wrong end."], [null, "One of the bells rings. It has no label."], ["you", "What room is that?"], ["quill", "I lettered this board. There is no such room.", "hurt"]],
    say: ["osric", "Once for wine, twice for me."],
    after: ["quill", "There it goes again. Further down. I should take a spoon."],
  },
  well: {
    talk: [["morwen", "There used to be a garden down here, dear. Mushrooms. Somebody still waters them."], ["grizel", "That's him again. Tuesdays."], ["you", "When does he sleep?"], ["morwen", "I don't believe anyone has asked."]],
    say: ["morwen", "Hush. One can hear somebody chopping."],
    after: ["morwen", "Follow the onions, dear."],
  },
  crumb: {
    say: ["crumb", "There's one way to do it, and he does the other one."],
    after: ["crumb", "I'm coming up with you. That tin's mine. So's that recipe."],
    before: [
      ["crumb", "Shut the door. You're letting the century in."],
      ["you", "Who are you?"],
      ["crumb", "I'm the cook. I came down for a jar of something, and when I went back up there was a man with a moustache, shouting."],
      ["you", "When was that?"],
      ["crumb", "What year is it? No, don't tell me. The dough's resting.", "smug"],
      ["you", "Is Pim here?"],
      ["crumb", "Play me for it. Nobody's played me since the old king's gravy."],
    ],
    scene: [
      ["crumb", "Beaten. Well. I used to be nearer the shops.", "hurt"],
      ["you", "Where's Pim?"],
      ["crumb", "He comes on Sundays, and washes up. Forty years. I thought he was shy. Now I think it's only that nobody ever asked him anything."],
      ["crumb", "He's gone back up. He took my tart tin, and the jar I came down for. He said something, too, for once."],
      ["you", "What did he say?"],
      ["crumb", "He said, 'What's it like at the table?'", "hurt"],
      ["hob", "Is he there? Did you tell him I'm not cross? Did you say it loudly?", "hurt"],
    ],
  },
};

// ---------- part three: Breakfast ----------
export const BREAKFAST = {
  intro: [
    ["hob", "The tart's gone! I made it, I turned round, and it's gone!", "angry"],
    ["crumb", "You made it in my tin?"],
    ["hob", "Who's this?"],
    ["crumb", "I'm the cook."],
    ["hob", "I'm the cook!", "angry"],
    ["you", "Where does a tart go, when it's done?"],
    [null, "Everybody looks at the dumb waiter. The rope is still swinging."],
  ],
  pastry: {
    talk: [["crumb", "He puts sugar in it."], ["hob", "She doesn't!"], ["you", "Have you ever tasted each other's?"], ["hob", "I'd sooner eat the table.", "angry"], ["crumb", "He would. It wants salt, as well."]],
    say: ["crumb", "We'll settle this like cooks. Mind the rolling pin."],
    after: ["hob", "I tasted it. It needs sugar. That's all I'll say. It needs sugar, and it's very good.", "hurt"],
  },
  lift: {
    talk: [["garrick", "Don't pull the rope! I'm in it!"], ["tansy", "He got in to argue with whoever sends the soup up."], ["garrick", "There's nobody there! Two hundred dinners a night, and they think it's magic!"], ["you", "Who pulls it?"], ["tansy", "Well, it isn't Chancellor."]],
    say: ["garrick", "Deal me in. I can reach, if nobody sneezes."],
    after: ["tansy", "Next floor. Smell that, she says. That's warm plum."],
  },
  stairs: {
    talk: [["elspeth", "Nobody is supposed to use these stairs. I promised to say so."], ["grizel", "Two hundred and eleven steps, and he's worn a dip in every one."], ["you", "Pim?"], ["grizel", "Up at five and down at midnight. I'd put him down as a draught.", "hurt"]],
    say: ["grizel", "Nothing gets past me on a stair. Bar one, it turns out."],
    after: ["elspeth", "I've only ever used the front stairs. I think I owe these an apology."],
  },
  silver: {
    talk: [["pomfret", "One does not come up this way."], ["you", "I'm looking for Pim."], ["pomfret", "There is no such person. There is a person who does the spoons. I have never enquired."], ["you", "In how long?"], ["pomfret", "Thirty years. One says 'good morning', naturally. To the spoons.", "smug"]],
    say: ["pomfret", "You will be announced. I have not decided as what."],
    after: ["pomfret", "How odd. There are two hundred and one places laid. I laid two hundred.", "hurt"],
  },
  gallery: {
    talk: [["quill", "All the cooks, and the under-cooks, and a man who only did eggs. I painted most of them."], ["isolde", "Look behind them. There's a hand in every picture, holding up the lamp."], ["osric", "I always took that for a smudge."], ["you", "It's the same hand.", "calm"]],
    say: ["isolde", "Forty years of hand. I have no column for this."],
    after: ["quill", "I remember now. He held it very steady. I never asked him to step in.", "hurt"],
  },
  doors: {
    talk: [["pomfret", "The guests are seated. I can't admit a person without an invitation."], ["morwen", "I have two, dear. One's for my hat."], ["rook", "There's somebody in the Monarch's place. Asked me for a spoon, very politely. Nobody likes to tell him."], ["you", "Let me in."], ["pomfret", "Then I shall have to announce you."]],
    say: ["rook", "I was hired to guard a breakfast. I do like peace."],
    after: ["pomfret", "Whom shall I say is... Oh, go in. Go in! I want to hear what he says.", "smug"],
  },
  pim: {
    say: ["pim", "I've seen every game in this palace. Over the shoulder, mostly."],
    after: ["pim", "It's hot! I'd always wondered. It's hot when it gets here, if somebody runs.", "smug"],
    before: [
      [null, "At the end of two hundred people, in the big chair, sits a very small man with a tea towel on his shoulder. He has cut the tart. He hasn't touched it."],
      ["hob", "Pim?", "hurt"],
      ["pim", "I'm sorry about the tart, Mr Hob."],
      ["you", "What are you doing up here?"],
      ["pim", "I've carried up forty years of dinners. I wanted to see what it looks like from this end."],
      ["pim", "They talk ever so much. Nobody looks at the food at all.", "hurt"],
      ["you", "Shall we play for the first slice?"],
      ["pim", "Me? Nobody's ever dealt me in."],
    ],
    scene: [
      ["pim", "You won. That's all right. I'll get the plates."],
      ["hob", "Sit down, Pim."],
      ["pim", "Somebody has to do the..."],
      ["hob", "Sit down. What will you have?"],
      [null, "He thinks about it for so long that the goose sits down."],
      ["pim", "Toast, please. With the crusts on."],
      ["pomfret", "Toast! For Mr Pim!", "smug"],
      ["hob", "Pim! Toast! ...No. Right. I'll go.", "smug"],
    ],
  },
  choice: [["stay", "Sit with Pim"], ["wash", "Do the washing-up"]],
  stay: [
    ["pim", "Budge up, everybody. Mind the goose."],
    ["monarch", "Is this seat... Oh. It's mine. No, no, stay there! I'll have the little one."],
    ["crumb", "It wants salt."],
    ["hob", "It wants sugar!"],
    [null, "The tart goes round the table. There's one slice left at the end, and for the first time in forty years Pim is asked whether he would like it."],
  ],
  wash: [
    [null, "Two hundred and one plates. You wash and Hob dries. Sir Pomfret has to be shown where the taps are."],
    ["pomfret", "It's warm! Nobody ever told me that the water was warm."],
    ["hob", "Where does this go? Where does anything go? Pim!"],
    ["pim", "Top shelf, Mr Hob. I'll just... No. I'm sitting. Top shelf!", "smug"],
  ],
};
