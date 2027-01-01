// What the lords say at the table. bark(rosterId, occasion) -> a short line, or null.
// intro: sitting down · hit: their Strike landed · hurt: they lost hearts · block: their Shield held · rich: plenty of gold
// throne: they play a Throne · out: knocked out · win · taunt: idle talk
import { LATER_LINES } from "./barks-later.js";
const LINES = {
  morwen: {   // waits. Gardens, weather, tea; never hurries a sentence
    intro: ["Sit. I have cleared the afternoon.", "I was here early. I usually am.", "Take your time. I intend to.", "The kettle is on. Shall we begin?"],
    hit: ["I did wait for you to look up.", "That one has been ready since breakfast.", "One must prune, now and then.", "You left the gate open, dear."],
    hurt: ["Noted.", "Hm. I shall remember the hour.", "I have had worse from roses.", "That will want a stitch."],
    block: ["I heard you on the stairs.", "The wall was here before you were.", "Do wipe your feet first.", "I had planned for rain."],
    rich: ["Autumn. One stores things.", "It adds up, if left alone.", "I keep a jar. It is now a large jar."],
    throne: ["I believe this is my chair.", "I have dusted it already.", "There. It only wanted patience."],
    out: ["Well. I shall see to the garden.", "I will wait outside, then.", "Do finish without me. I'll listen.", "Not today, it seems. I have others."],
    win: ["There, now. That was not so long.", "Everyone else was in such a hurry.", "I had this down for four o'clock.", "You may help me with the chairs."],
    taunt: ["Are you quite sure, dear?", "I have watched moss with more plan.", "No rush. Your tea is only cold.", "I can sit like this until spring."],
  },
  aldric: {   // blunt. Hammers, nails, planks; counts on his fingers
    intro: ["Aldric. This is my hammer.", "Good table. Oak. It'll hold.", "I know one way to do this.", "Right. Who's first?"],
    hit: ["Nail. Hammer.", "That's one.", "It fits if you hit it.", "I did say."],
    hurt: ["That was my good shoulder.", "Hah. Again.", "I've dropped anvils on that foot.", "Fair. My turn."],
    block: ["That's what the door is for.", "Thick, isn't it?", "You'll blunt that.", "Knock louder."],
    rich: ["Enough here for a bigger hammer.", "Heavy, this. Good.", "I don't count it. I weigh it."],
    throne: ["It'll take my weight.", "I made the legs of this one.", "Sitting down now."],
    out: ["Broke. Happens to the best steel.", "I'll be at the forge.", "Good swing, that.", "Huh. The floor's oak too."],
    win: ["Done. What's for supper?", "Simple work. Good work.", "Told you. One way.", "Somebody help me sweep up."],
    taunt: ["You think loudly.", "Bring a bigger shield.", "I can hear your gold rattle.", "Plan all you like. I've got this."],
  },
  osric: {   // a genial merchant: food, prices, discounts
    intro: ["Friends! Who is paying for lunch?", "I brought pastries. They are for sale.", "Shall we say, a small wager?", "Lovely hall. What did it cost you?"],
    hit: ["Consider that an invoice.", "Payable on delivery.", "Nothing personal. It rarely is.", "I had one left on account."],
    hurt: ["Oof. That was imported velvet.", "I shall be writing to someone.", "Mind the hat!", "That goes on your bill."],
    block: ["Insured, my friend. Fully insured.", "No callers before noon, thank you.", "I pay a man to stand there.", "Refused. Return to sender."],
    rich: ["I need a second belt for the purse.", "Listen to it. Like a little choir.", "I do so love a round number.", "My pockets have pockets."],
    throne: ["I'll take it. Do wrap it.", "A chair, and at such a price!", "One careful owner, I'm told."],
    out: ["I was just leaving. For the buffet.", "Bankrupt? No, no. Between fortunes.", "Someone catch the hat.", "Put it on my account."],
    win: ["Drinks! At a modest markup.", "A pleasure doing business.", "You all bid so bravely.", "I'd like a receipt for this hall."],
    taunt: ["Have you tried simply paying?", "I'd buy your spot, but look at it.", "Everything has a price. You're a bargain.", "Pastry? Two gold. For you, three."],
  },
  elspeth: {   // young, formal, earnest; keeps a written list of promises
    intro: ["Dame Elspeth. I gave my word I'd come.", "I'll play fair. I ask the same.", "I have read the rules. Twice.", "Good day to you. Shields up."],
    hit: ["I did announce it.", "Your guard was low. I'm sorry.", "That was owed.", "As promised."],
    hurt: ["A fair blow.", "I'm still standing.", "I'll write that one down.", "Yes. I felt that."],
    block: ["I swore this would hold.", "Not past me.", "This is the part I'm good at.", "You may try again."],
    rich: ["This is for the roof fund.", "I keep it for those I owe.", "I'd rather have a good wall."],
    throne: ["I'll keep it until it's asked for.", "I swear to sit up straight.", "By my oath, then."],
    out: ["I kept my word. I didn't keep my seat.", "Well fought. Truly.", "I yield. My list is not finished.", "Please look after my shield."],
    win: ["It's done. Is everyone all right?", "I said I would. So I did.", "Thank you all for a fair game.", "One more crossed off the list."],
    taunt: ["You promised us a contest.", "I can hold this all day. I have.", "Say it plainly, then do it.", "I once guarded a door for a week."],
  },
  garrick: {   // cheerful, talkative, always in a quarrel; the nose
    intro: ["Did you look at me? Good. Let's go.", "Who broke my nose? Form a queue.", "I only came in to argue.", "Oh, you'll do nicely."],
    hit: ["Ha! Ask me why. No reason!", "That's for whatever you said.", "Did you see that? Somebody saw that.", "And I wasn't even cross yet."],
    hurt: ["Not the nose!", "Ow. Do you know, I like you.", "Now we're talking.", "My brother hits harder. He's nine."],
    block: ["Missed! Go on, be upset.", "I do own a shield. Surprised me too.", "Clang. Lovely sound.", "Is that all? I got up for that."],
    rich: ["Gold! I'll lose it by Tuesday.", "This'll pay for the last tavern.", "Look at me, a man of means."],
    throne: ["Get up, get up, that's mine!", "A chair! I could throw this.", "Does it come with an argument?"],
    out: ["Fine. But I was winning the argument.", "Best fight all week.", "Is it still straight? The nose?", "I'll have you next time. Lunch?"],
    win: ["I won? I won! Who wants to dispute it?", "Told you. I'll tell you again.", "Drinks! Then a rematch.", "Quick, someone write this down."],
    taunt: ["Your crest looks like a turnip.", "Say that again. You didn't? Pity.", "I've had tougher soup.", "Is that your plan or your lunch?"],
  },
  isolde: {   // an accountant: columns, remainders, exactness
    intro: ["I have opened a page for each of you.", "Let us begin at nought.", "Hearts here, gold there. Correct.", "Please keep your totals legible."],
    hit: ["Subtracted.", "I have corrected your balance.", "That column was overdue.", "Carried over, from me to you."],
    hurt: ["An error. I'll find it.", "Entered in red.", "I had allowed for some loss.", "That is not what I budgeted."],
    block: ["Declined.", "Your claim is not in order.", "Nothing owed. Good day.", "I balanced for that."],
    rich: ["It balances. It more than balances.", "I'll need a wider column.", "Interest is a patient animal.", "Kindly don't lean on the stacks."],
    throne: ["Item one: a chair.", "I have the deed here somewhere. Yes.", "The sum was always going to be this."],
    out: ["Account closed.", "I seem to have miscounted. Once.", "Please initial here, and here.", "Zero is also a number."],
    win: ["And that is the total.", "Checked twice. It still says me.", "The books are closed. Thank you.", "I'll send each of you a summary."],
    taunt: ["Do you do your sums on your fingers?", "I can see your mistake from here.", "Your figures are mostly hope.", "I rounded you down."],
  },
  corvane: {   // terse. Doors, knees that do not bend
    intro: ["I don't stand for guests. Nor kneel.", "You walked in. Few bother.", "The door was barred. It is now again.", "Speak up. The helm rings."],
    hit: ["Down.", "The hammer asked for you.", "You bend. I wondered.", "Everything is an anvil, once."],
    hurt: ["Good.", "The cloak was torn already.", "A dent. Leave it.", "That one, I'll keep."],
    block: ["No.", "You struck the door. I am the door.", "This door doesn't answer knocking.", "Try the wall. It's softer."],
    rich: ["Gold is soft. It'll do.", "Coins. Small shields.", "I'll melt it."],
    throne: ["Mine. I never asked.", "I sat before there was a chair.", "Look. It fits the armour."],
    out: ["Still not kneeling. Lying down.", "So. It can be done.", "Take the key. Leave the helm.", "Hm. The floor is cold."],
    win: ["Go home. Walk upright.", "The bar goes back on the door.", "Again next year, then.", "That's all."],
    taunt: ["Kings asked me to kneel. Ask them.", "Your knees are shaking the table.", "You hold that sword like a spoon.", "I have been bored by better."],
  },
  thessaly: {   // ancient and mild; bells, stairs, everyone she has outlived
    intro: ["Come in, child. Mind the third step.", "I buried four kings. Do sit.", "The bell rang. That would be you.", "We have an hour before vespers."],
    hit: ["Forgive me. There.", "A small penance.", "Towers fall, too, on occasion.", "That was for your own good."],
    hurt: ["Ah. I still have some of those.", "The roof has leaked worse.", "Gently. I am older than the door.", "I shall offer it up."],
    block: ["Eight hundred winters tried that wall.", "No, child.", "The hinges are on this side.", "It's thick because we are few."],
    rich: ["For the roof. It is always the roof.", "The poor box is quite heavy today.", "Gold keeps badly in the damp."],
    throne: ["I'll rest here a moment. Or a century.", "The chair remembers who sat.", "They carved it for somebody taller."],
    out: ["Ring the small bell, not the big one.", "So the wall had a door after all.", "Good. I was wanted at prayers.", "I'll outlive this as well."],
    win: ["Go in peace. Mind the third step.", "There is soup, for the losers.", "You were very loud. It passed.", "And the wall is still here."],
    taunt: ["I have fasted longer than you've lived.", "You fidget like a novice.", "Hush. You'll wake the abbots.", "I knew your grandmother. Better guard."],
  },
  midas: {   // Magnate Vael. Languid; owns the sea, is bored by it
    intro: ["You came by water. That was mine.", "Don't touch the walls. It comes off.", "Name a figure. I'll name the next.", "I own the tide. It is always late."],
    hit: ["I've had you marked down.", "The tide collects.", "Paid for. Delivered.", "I hired that done. Neatly, too."],
    hurt: ["You've scratched the gilding.", "I had a spare.", "How novel. What did that cost you?", "Put it with the other losses."],
    block: ["The harbour is closed.", "I bought that shield. And its maker.", "Your credit does not reach me.", "One does not simply land here."],
    rich: ["More? Put it by the window.", "I weigh it. Counting took all year.", "At some point it is merely furniture.", "Even my shadow clinks."],
    throne: ["I don't sit on it. I hold it.", "Every seat is for sale. This one sold.", "Add it to the inventory."],
    out: ["So there was something I couldn't buy.", "Sell the ships. Keep the gulls.", "Mind where I land. It's wet paint.", "How odd. The purse is still full."],
    win: ["I'll have you framed.", "You were outbid. It happens hourly.", "Do take the stairs. The sea is private.", "And what else is for sale?"],
    taunt: ["I tip more than you own.", "Your boat is on my sea. Rent is due.", "I keep a hall like yours for the dogs.", "Smile. I may be buying."],
  },
  regent: {   // polite, administrative, evasive; this is all only temporary
    intro: ["The seat is taken. By no one. Do sit.", "You are expected. You were always.", "This is only a temporary arrangement.", "Everyone behind this mask is pleased."],
    hit: ["In the absent monarch's name.", "It gives me no expression at all.", "That will be in the minutes.", "A formality. Hold still."],
    hurt: ["Careful. Porcelain.", "The office is wounded. I am fine.", "I'll have that struck from the record.", "Ah. Somebody is under here."],
    block: ["The Regent is not at home.", "Petition denied.", "Come back on a Thursday.", "Your request has been received. No."],
    rich: ["Held in trust. For whom, I forget.", "The treasury is in good order. Mine.", "An empty chair is cheap to keep."],
    throne: ["I'm only keeping it warm.", "Merely testing the cushion.", "One of us ought to. Briefly."],
    out: ["Then the arrangement is over.", "You may see who has been minding it.", "How quiet it is out here.", "Do mind the left arm. It wobbles."],
    win: ["The seat remains vacant. Next.", "Nothing has changed. That's my task.", "Thank you for your interest.", "The doors open again in the morning."],
    taunt: ["You slouch. It would never suit you.", "I've read your letters. All of them.", "They all look at the chair like that.", "I know which step creaks. Do you?"],
  },
};
Object.assign(LINES, LATER_LINES);
const last = {};
export function bark(rosterId, occasion) {
  const all = LINES[rosterId]?.[occasion]; if (!all?.length) return null;
  const key = rosterId + occasion, pool = all.filter(l => l !== last[key]);
  return (last[key] = pool[Math.floor(Math.random() * pool.length)] || all[0]);
}
export { LINES };
