// The Vacant Seat, parts two and three. Same shape and same house rule as js/story.js: short, dry, kind, and every scene turns on something.
// It has to be true whether the player sat down in the chair or left it empty.

// ---------- part two: The Queue ----------
// Word got round that a throne can be won at cards. Three hundred people stand in line for the chair; one of them only stands next to it.
export const QUEUE = {
  intro: [
    ["osric", "Tickets! Tickets for the chair! The queue ends at the harbour, please."],
    ["you", "What is this?"],
    ["osric", "It got about that one can win a throne at cards. I didn't say so. I sold maps to it.", "smug"],
    ["elspeth", "There are three hundred and six of them. I promised everybody a fair turn."],
    ["you", "And if I beat them all?"],
    ["elspeth", "Then there isn't a queue."],
  ],
  step: {
    talk: [["garrick", "I'm first. I was first before there was a queue."], ["you", "Do you want to be king?"], ["garrick", "Good grief, no. I want to be next.", "smug"]],
    say: ["garrick", "I've waited four days for this. I had better enjoy it."],
    after: ["garrick", "Right. I'll go to the back and come round again."],
  },
  tickets: {
    talk: [["quill", "Everyone has a ticket. I printed them myself."], ["you", "All of these say 'one'."], ["quill", "It was the most popular number.", "smug"], ["osric", "We charged double for it."]],
    say: ["quill", "Number one? Which number one?"],
    after: ["osric", "No refunds. I'd have to remember whom I sold to.", "hurt"],
  },
  tree: {
    talk: [["florian", "At last! I'm Florian. I'm the rightful heir. I brought the tree!"], [null, "The family tree is eleven yards long. Two footmen are holding the other end."], ["you", "Where are you on it?"], ["florian", "There's a twig. There. It's mostly a leaf.", "smug"]],
    say: ["florian", "Only fourteen people stand before me. They've been very decent about it."],
    after: ["florian", "Oh, well played! Mother will be livid. May I stay and watch?"],
  },
  soup: {
    talk: [["hob", "They queue, so they get hungry. Three hundred bowls! Pim! More bowls!"], ["rook", "I'm being paid to keep a place for somebody. Best soup I've had on a job."], ["you", "For whom?"], ["rook", "Never said. Grey gloves. Pays on the day."]],
    say: ["rook", "I'm keeping this place. Over my dead bowl."],
    after: ["rook", "He's hired forty of us, you know. I did think that was a lot of places for one man."],
  },
  beans: {
    talk: [["thessaly", "I am not in the queue, child. I am planting beans beside it."], ["you", "You could go in and sit down."], ["thessaly", "I buried four monarchs from that chair. I find I prefer beans. They come up.", "smug"], ["morwen", "Do mind the row, dear."]],
    say: ["morwen", "Three hundred people, and not one has looked where they were standing."],
    after: ["thessaly", "Take a bean. Whoever gets that chair will want something to look after."],
  },
  stands: {
    before: [["corvane", "Don't look surprised. In a queue, one stands."], ["you", "Do you want the chair?"], ["corvane", "I want to see who kneels to it."], ["you", "And?"], ["corvane", "Nobody has. They lean. They complain. One has brought a stool. I am almost moved.", "hurt"], ["aldric", "I'm here for the railing."]],
    say: ["corvane", "I have never knelt. I have now also never pushed in."],
    after: ["corvane", "Go on down. There's a man at the harbour end who doesn't shift his feet. I notice such things."],
  },
  buyout: {
    talk: [["midas", "I'm buying the queue."], ["you", "You want the throne?"], ["midas", "Not the throne. The queue! Look at it. Three hundred people, all wanting something.", "smug"], ["isolde", "He has been outbid. Somebody has already bought the last forty places. In coin. In grey gloves."]],
    say: ["midas", "One can always buy a chair. One can't buy people who would wait for it."],
    after: ["isolde", "I have his receipts here. Every one of them says 'furniture'."],
  },
  mother: {
    talk: [["florian", "Mother has written. I'm the rightful heir, you see, so I'm to win it by Friday, or not come home."], ["odile", "I know the boy's mother. She once tried to sell me a duke."], ["you", "What do you want, Florian?"], ["florian", "Nobody's ever... Could I think about it while we play?", "hurt"]],
    say: ["odile", "Play him properly. It will make a change for him."],
    after: ["florian", "I've thought. I don't want it. Goodness! Is that all one has to say?", "smug"],
  },
  forty: {
    talk: [["elspeth", "I've counted twice. Forty people here are keeping a place, and it is all the same place."], ["garrick", "I came round again. Now I'm two hundred and sixty-sixth."], ["you", "Who is at the very end?"], ["garrick", "Just a gentleman with a tape measure. He keeps saying 'after you'."]],
    say: ["elspeth", "Everybody here is holding it for someone else. I find that sad."],
    after: ["garrick", "That's the whole queue, then. There's only him. No, no. After you. He insisted."],
  },
  vane: {
    say: ["vane", "I am in no hurry. I never am, once the cart has left."],
    after: ["florian", "That's the Empress's flag. She came for ours when I was six. I never knew one could ask for it back.", "hurt"],
    before: [
      ["vane", "After you."],
      ["you", "There's nobody after me. You're last."],
      ["vane", "I generally am. People will look at a queue all day. They so seldom look at what it is for."],
      ["you", "What's the tape for?"],
      ["vane", "Doorways.", "smug"],
    ],
    scene: [
      ["vane", "Beaten. I had allowed for that. I allowed until four o'clock.", "hurt"],
      ["elspeth", "The hall! There are four dents in the carpet, and no chair!", "angry"],
      ["vane", "I was never in the queue, you understand. I was standing next to it.", "smug"],
      ["you", "Where have you taken it?"],
      ["vane", "Where they all go. Her Majesty is very careful with them."],
      [null, "He folds the tape, lifts his hat, and steps onto a boat that is already moving. Out on the water, under a sheet, something has the shape of a chair."],
    ],
  },
};

// ---------- part three: Forty-One Chairs ----------
// Over the sea an empress keeps the thrones of forty-one countries, so that nobody can fight over them. She has never sat down.
export const CHAIRS = {
  intro: [
    ["florian", "I'm coming with you! I know the way. Mother took me once. I was sick over most of it."],
    ["you", "How many thrones has she got?"],
    ["florian", "Forty, the last I heard. Yours makes it forty-one."],
    ["thessaly", "What does anybody want with forty-one chairs?"],
    ["florian", "That's what Mother said. Then she saw the size of the gate, and said it more quietly, and we went home."],
    ["aldric", "She's got my hinge.", "angry"],
  ],
  boat: {
    talk: [["wenna", "It's a ferry. It's only a longer one."], ["you", "How long?"], ["wenna", "I don't do how long. I do the other side.", "smug"], ["aldric", "Can't swim. Brought the hammer."]],
    say: ["wenna", "Sit in the middle. There's a good deal of middle."],
    after: ["aldric", "Land. Good. It holds still."],
  },
  customs: {
    talk: [["osric", "Anything to declare? I'm only helping out. They let me keep the biscuits."], ["you", "One chair. Missing."], ["quill", "These papers of yours are superb. Who made them?"], ["you", "You did."], ["quill", "I thought I knew the hand.", "smug"]],
    say: ["quill", "I've forged this stamp for years. It's a thrill to use the real one."],
    after: ["osric", "Straight up the hill. It's the palace where nobody is sitting down."],
  },
  ludo: {
    talk: [["ludo", "Mind the rope, please. Please do not sit on the exhibits."], ["you", "Are you the attendant?"], ["ludo", "These eleven years. Before that I was a king. The hours are better.", "smug"], ["you", "Which one was yours?"], ["ludo", "Number nineteen. I dust it last. One oughtn't to have favourites.", "hurt"]],
    say: ["ludo", "No sitting, no touching, no running. It doesn't mention cards."],
    after: ["ludo", "Well, well. Go through. You may lean on number six. Everybody does."],
  },
  ice: {
    talk: [["elspeth", "This one is made of ice. I promised to hold the window open."], ["ludo", "Somebody always has. They write from there every spring, to ask if it's still cold."], ["you", "Why?"], ["ludo", "I think they mean, do they still count.", "hurt"]],
    say: ["elspeth", "I can play with one hand. The other one is holding the window."],
    after: ["elspeth", "I've tied it open with my belt. It isn't a promise, but it's a good belt."],
  },
  kings: {
    talk: [["corvane", "That one. And those three. Four kings told me to kneel to those."], ["rook", "They're smaller than you said."], ["corvane", "I was smaller."], ["you", "Do you want them?"], ["corvane", "I came to see if I would still be angry. It appears that I am. How refreshing.", "smug"]],
    say: ["corvane", "My own chair is made of a door. Nobody ever came for it."],
    after: ["corvane", "Leave the four together. They only ever spoke through me."],
  },
  small: {
    talk: [["morwen", "Look, dear. This one has a little step, so that they could climb up."], ["thessaly", "Child kings. I never had to bury one. I was always glad of that."], ["you", "What became of them?"], ["ludo", "They grew up. One's a baker. He sends his chair a bun at New Year."]],
    say: ["morwen", "Five years old, and a whole country asking you things at bedtime."],
    after: ["thessaly", "They ought to be out of doors, chairs that size. In the sun, with jam on them."],
  },
  letters: {
    talk: [["isolde", "Forty-one countries. Each of them writes every week. Nobody has answered one."], ["you", "What do they want?"], ["isolde", "'Who decides about the bridge?' 'Who decides about the drains?' This one only says, 'Hello?'", "hurt"], ["midas", "I offered to decide for all of them. She said no. Nobody has said no to me since you.", "smug"]],
    say: ["isolde", "I have sorted them by subject. It is nearly all drains."],
    after: ["isolde", "I answered one while you were shuffling. I put, 'Ask each other.' I hope that's allowed."],
  },
  nineteen: {
    talk: [["florian", "That's ours! Number twelve! I fell off it when I was four. That's what the scar's from."], ["ludo", "And this one's mine. I've never sat in it. Not here. It's against the rules."], ["you", "Nobody's looking."], ["ludo", "I am.", "hurt"]],
    say: ["florian", "I'm playing for Ludo as well. He's on duty."],
    after: ["ludo", "I sat in it. While you were counting up. It's every bit as uncomfortable as I remember.", "smug"],
  },
  hinge: {
    talk: [["rook", "Don't look at me like that. He still owes me for the queue. I'm on his side till he pays."], ["you", "That one. That's ours."], ["vane", "I shouldn't think you can tell. I have measured them all. They are, all of them, a chair."], ["aldric", "That's my hinge."], ["vane", "I beg your pardon?", "hurt"], ["aldric", "Left arm. My hinge. Lean on it. It doesn't wobble.", "smug"]],
    say: ["vane", "You will find that it's screwed down. I am seldom careless twice."],
    after: ["vane", "She is in the last room. She never sits. You might ask her why. I never dared."],
  },
  empress: {
    say: ["berenice", "Win, and take it. When they fight over it, you may write to me."],
    after: ["berenice", "So that's what it's like. One sees so much less from down here. What a relief.", "smug"],
    before: [
      [null, "In the last room there is a plinth with nothing on it. The Empress stands beside it, like somebody who has been standing for years."],
      ["berenice", "You've come for your chair. People write. Nobody has ever come."],
      ["you", "Why do you want them all?"],
      ["berenice", "I don't want them. I was nine. I had two uncles, and there was one chair. There is a hill at home, made of what was left over.", "hurt"],
      ["berenice", "So I take them away before it begins. Forty-one countries, and not one war. Do sit... No. I'm sorry. There isn't anything."],
      ["you", "We can play standing up."],
    ],
    scene: [
      ["berenice", "Well. You have it. Will there be a war now?", "hurt"],
      ["you", "Ours stood empty for eleven years. Then I won it at cards, and somebody sold tickets."],
      ["berenice", "Tickets."],
      ["ludo", "They might ask each other, ma'am. They've begun writing to say so. It's mostly about drains."],
      ["florian", "Ma'am? Would you like to sit down? Ours is quite comfortable, if you mind the edge."],
      [null, "It takes her a while. Somebody has to show her where the arms go."],
    ],
  },
  choice: [["ours", "Take ours home"], ["all", "Take them all home"]],
  ours: [
    ["garrick", "I'm first!"],
    ["osric", "I've sold three hundred tickets to the homecoming. You'll have to come in slowly.", "smug"],
    ["aldric", "Put it down there. Lean on it. Doesn't wobble."],
    ["berenice", "I have written to the other forty. I said, 'Come and fetch it, and bring sandwiches.'"],
    [null, "The four dents are still in the carpet. They put the chair down a little to the left of them, by the window, next to a pot of beans."],
  ],
  all: [
    ["wenna", "Forty-one chairs? It's a ferry, not a... Fine. Two at a time."],
    ["florian", "Mother asked who's to have ours. I said I'd ask around. She's had to lie down.", "smug"],
    ["ludo", "Number nineteen's home. I've put a rope round it. Habit."],
    ["corvane", "Forty-one halls, and in not one of them did anybody kneel. I've never enjoyed a journey so much."],
    [null, "It takes two summers. At every quay they ask who will sit in it. You tell them what you know: it's cold, it faces the door, and it's better with another one beside it."],
  ],
};
