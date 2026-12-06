// Know Me v3 content: every screen the person sees, in order.
// Research tags [R..] point to docs/SCIENCE-INDEX.md. Pictures come from the shared library in v2/question-assets.
// Rule for pictures: they show the situation, never the answer.
(function (root) {
  "use strict";

  const version = "3.0-pilot.5";

  const chapters = [
    { id: "warm", title: "Warm-up", intro: "Two quick picks to get going. There are no right answers." },
    { id: "everyday", title: "Everyday you", intro: "Think about the last month. Tap whether each line is true for you, then how true." },
    { id: "day", title: "A day in your life", intro: "Eight moments from an ordinary day. Pick what you would most likely do." },
    { id: "decide", title: "How you decide", intro: "A few choices about choices." },
    { id: "values", title: "What matters", intro: "Each round shows four cards. Pick the one that matters most to you right now, then the one that matters least." },
    { id: "ai", title: "You and AI", intro: "How should an AI assistant talk to you? Pick the replies and settings you would rather get." },
    { id: "bonus", title: "Bonus", intro: "One quick extra, just for fun. It is not scored." }
  ];

  // Answer sets: shown as four answers on one screen, then Next (3.0-pilot.2). Values run 0 to 3.
  const twoTap = {
    statement: {
      first: [{ id: "yes", label: "True for me" }, { id: "no", label: "Not true" }],
      second: {
        yes: [{ id: "y3", label: "Very true", value: 3 }, { id: "y2", label: "A bit true", value: 2 }],
        no: [{ id: "n1", label: "Not really", value: 1 }, { id: "n0", label: "Not at all", value: 0 }]
      }
    },
    picture: {
      first: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }],
      second: {
        yes: [{ id: "y3", label: "Very likely", value: 3 }, { id: "y2", label: "Maybe", value: 2 }],
        no: [{ id: "n1", label: "Probably not", value: 1 }, { id: "n0", label: "Not at all", value: 0 }]
      }
    }
  };

  const traits = {
    E: { name: "Time with people", science: "extraversion" },
    O: { name: "Trying new things", science: "openness" },
    A: { name: "Listening and making room", science: "agreeableness" },
    S: { name: "Handling everyday stress", science: "emotional stability" },
    C: { name: "Planning and follow-through", science: "conscientiousness" }
  };

  const values = {
    selfDirection: { short: "Own choices", label: "Making my own choices", img: "f11", alt: "A printmaker pauses before carving a blank block." },
    stimulation: { short: "Novelty", label: "New and exciting things", img: "f01", alt: "Two adults sit side by side at a pottery class." },
    hedonism: { short: "Enjoyment", label: "Enjoying life", img: "f02", alt: "A garden with a wooden bench and a picnic table." },
    achievement: { short: "Achievement", label: "Being good at what I do", img: "v04", alt: "A potter sets a finished cup on the counter." },
    power: { short: "Leading", label: "Being the one who leads", img: "p11", alt: "Two adults look at a board with two material samples." },
    security: { short: "Security", label: "Feeling safe and secure", img: "d03", alt: "A coat and bike helmet hang by the door." },
    conformity: { short: "Rules", label: "Following the rules", img: "p02", alt: "A stack of books sits next to a library return slot." },
    tradition: { short: "Tradition", label: "Keeping family traditions", img: "f12", alt: "A woman looks at an open notebook beside worn journals." },
    benevolence: { short: "Helping", label: "Helping people close to me", img: "f15", alt: "Two adults sit facing each other on a park bench." },
    universalism: { short: "Fairness", label: "Caring for people and nature everywhere", img: "v02", alt: "Two planting beds with different arrangements." }
  };

  const S = (id, trait, dir, text, img, alt, extra = {}) =>
    ({ id, chapter: "everyday", format: "statement", trait, dir, text, img, alt, ...extra });
  // "usually" because one gallery visit is not a habit (tester, 2026-12-05); a few scenes ask their own question so it is clear who "you" are.
  const P = (id, trait, dir, scene, img, alt, text = "Would you usually do this?") =>
    ({ id, chapter: "everyday", format: "picture", trait, dir, scene, text, img, alt, ref: ["R42", "R43"] });

  const screens = [
    // 1. Warm-up: picture pairs, a cross-check only [R44] [R45]
    { id: "W01", chapter: "warm", format: "pair", prompt: "A free Saturday.", sub: "Both may fit. Pick the one you'd choose more often.",
      options: [
        { id: "a", label: "See a new exhibit", img: "t16", alt: "A museum visitor stands beside a shell and coral display.", keys: { O: 3, C: 1 } },
        { id: "b", label: "Finish the shelf you started", img: "v06", alt: "A man pauses beside a partly built shelf.", keys: { C: 3, O: 1 } }
      ], ref: ["R44"] },
    { id: "W02", chapter: "warm", format: "pair", prompt: "At a friend's party.", sub: "Both may fit. Pick the one you'd choose more often.",
      options: [
        { id: "a", label: "Join the big group", img: "v05", alt: "Four neighbors gather around a garden plan.", keys: { E: 3 } },
        { id: "b", label: "Find one friend for a quiet talk", img: "t10", alt: "Two people sit across from each other with books and mugs.", keys: { E: 1 } }
      ], ref: ["R44"] },

    // 2. Everyday you: 15 statements and 10 pictures, 5 per trait, never more than 4 of one format in a row [R38] [R40] [R57]
    S("E01", "E", 1, "I start talking with people I don't know.", "t01", "Adults stand beside a lunch table at a community gathering."),
    S("C01", "C", 1, "When I have several things to do, I decide what comes first.", "t11", "A plant, sewing supplies and dishes share one table."),
    P("O04", "O", 1, "In a gallery, someone stops to think about why a painting works.", "t18", "A visitor faces two paintings in a gallery."),
    S("A01", "A", 1, "I make time to listen when someone is upset.", "t06", "One person sits beside a friend in a kitchen."),
    S("S01", "S", 1, "When a small plan goes wrong, I move on without staying upset.", "t21", "Rain begins to fall over a picnic table set with food."),
    P("E04", "E", 1, "Three friends plan a day out. One of them speaks up first and suggests where to go.", "t03", "Three people sit around a map on a table.", "Would you be the one who suggests?"),
    S("O01", "O", 1, "I look into new things just because I'm curious.", "f07", "A library visitor looks across a row of books."),
    S("C02", "C", -1, "I leave big jobs to the last minute.", "t12", "A clock hangs above an unfinished model building."),
    P("A04", "A", -1, "A neighbor asks for a small, easy favor. The person says no, just because they don't feel like it.", "t09", "Two neighbors stand by a box at a front door."),
    S("S02", "S", -1, "I keep thinking about an embarrassing mistake long after.", "t22", "A cup has tipped over on a shared meeting table."),
    S("E02", "E", -1, "In a group conversation, I mostly stay quiet and listen.", "t04", "Adults sit on chairs in a loose circle."),
    P("C04", "C", 1, "Before going out, someone gets their coat, bag and shoes ready early.", "t15", "A coat, bag and shoes sit near a front door."),
    S("A02", "A", -1, "When someone disagrees with me, I decide they're wrong before I hear them out.", "t07", "Two people face one another across a pair of clay shapes."),
    S("O02", "O", -1, "I stick with my usual way, even when a new way looks just as good.", "t17", "Two different jar openers lie beside the same closed jar."),
    { id: "Q01", chapter: "everyday", format: "statement", check: true, text: "To show you're reading, tap Not at all for this one.", img: "p07", alt: "Closed notebooks sit on an empty meeting table." },
    P("S04", "S", 1, "The copier jams and everyone around it gets frustrated. One person stays calm.", "t23", "Three people gather around a copier with paper caught inside.", "Would you be the calm one?"),
    S("C03", "C", -1, "When I put a task off, I forget to go back to it.", "t14", "A wooden stool stands beside tools and unfinished pieces."),
    S("E03", "E", 1, "Time with people gives me energy.", "t05", "Three friends stand near the coat hooks after a visit."),
    P("O05", "O", -1, "A friend shares a new idea that isn't useful yet. The person loses interest.", "t19", "Two people sit with a folded paper model between them."),
    S("A03", "A", 1, "I give new people a fair chance.", "p05", "Two neighbors pass in a shared courtyard."),
    S("S03", "S", -1, "Worry before everyday things makes it hard for me to focus.", "t24", "A person waits on a bench beside a closed door."),
    P("E05", "E", -1, "With a free hour, someone picks the armchair in a quiet corner to be alone.", "t02", "An empty lounge offers a single armchair and a group of seats."),
    S("O03", "O", 1, "When I have a problem, I think of more than one way to fix it.", "t20", "Several loose boards lie next to an unfinished shelf."),
    P("C05", "C", 1, "Someone returns a borrowed shovel on the day they said, without a reminder.", "t13", "Two neighbors stand at a fence with a shovel between them."),
    P("A05", "A", 1, "Planning a day out with a friend, someone asks what the friend wants to do.", "t08", "A pair sits together with a park map spread out."),
    P("S05", "S", 1, "Groceries, a phone call and the laundry all need doing at once. The person stays calm.", "t25", "Groceries, a phone and a laundry basket share a counter."),

    // 3. A day in your life: picture scenarios, each answer keyed to the trait it shows [R46] [R47] [R48]
    { id: "D1", chapter: "day", format: "scenario", time: "Morning", img: "s01", alt: "Three people arrive at a hall with chairs stacked.",
      prompt: "Your volunteer group meets in ten minutes to plan a neighborhood event, and nobody has a plan. What do you do first?",
      options: [
        { id: "a", label: "Suggest a plan and ask who wants each part", keys: { E: 3 }, story: "suggest a plan and ask who wants each part" },
        { id: "b", label: "Ask each person what they need from the meeting", keys: { A: 3 }, story: "ask each person what they need" },
        { id: "c", label: "Wait and see who starts", keys: { E: 0 }, story: "wait and see who starts" },
        { id: "d", label: "Write a quick agenda on your own", keys: { C: 3 }, story: "write a quick agenda on your own" }
      ] },
    { id: "D2", chapter: "day", format: "scenario", time: "On the way", img: "f06", alt: "A cyclist finds a fallen tree across the path.",
      prompt: "A fallen tree blocks your usual way. What do you do?",
      options: [
        { id: "a", label: "Shrug and find another way", keys: { S: 3 }, story: "shrug and find another way" },
        { id: "b", label: "Feel annoyed for a while, then go around", keys: { S: 1 }, story: "feel annoyed for a while, then go around" },
        { id: "c", label: "Look up a new route before moving", keys: { C: 3 }, story: "look up a new route before moving" },
        { id: "d", label: "Take it as a chance to explore", keys: { O: 3 }, story: "take it as a chance to explore" }
      ] },
    { id: "D3", chapter: "day", format: "scenario", time: "Late morning", img: "s02", alt: "Two people study a model of a stage.",
      prompt: "You and a friend disagree about how to set up an event. What do you do?",
      options: [
        { id: "a", label: "Ask questions until I understand their side", keys: { A: 3 }, story: "ask questions until you understand their side" },
        { id: "b", label: "Explain why my way is better", keys: { A: 1 }, story: "explain why your way is better" },
        { id: "c", label: "Suggest we try both and compare", keys: { O: 3 }, story: "suggest trying both and comparing" },
        { id: "d", label: "Let it go to keep the peace", keys: { A: 2 }, story: "let it go to keep the peace" }
      ] },
    { id: "D4", chapter: "day", format: "scenario", time: "Midday", img: "s03", alt: "A potter looks up beside her unfinished work and a clock.",
      prompt: "Something you promised is due sooner than you thought. What do you do first?",
      options: [
        { id: "a", label: "Make a plan for the time left", keys: { C: 3 }, story: "make a plan for the time left" },
        { id: "b", label: "Bring everyone together to sort it out", keys: { E: 3 }, story: "bring everyone together" },
        { id: "c", label: "Feel the pressure and push through", keys: { S: 1 }, story: "feel the pressure and push through" },
        { id: "d", label: "Ask for more time", keys: { C: 1 }, story: "ask for more time" }
      ] },
    { id: "D5", chapter: "day", format: "scenario", time: "Afternoon", img: "f08", alt: "A cook considers a rolling pin and a pasta roller.",
      prompt: "A friend shows you a new way to do something you do every week. What do you do?",
      options: [
        { id: "a", label: "Try it right away", keys: { O: 3 }, story: "try it right away" },
        { id: "b", label: "Ask how it works, then try it", keys: { O: 2 }, story: "ask how it works, then try it" },
        { id: "c", label: "Keep my usual way, since it works", keys: { O: 0 }, story: "keep your usual way" },
        { id: "d", label: "Try it if other people say it's good", keys: { O: 1 }, story: "try it if others say it's good" }
      ] },
    { id: "D6", chapter: "day", format: "scenario", time: "Late afternoon", img: "p10", alt: "Two people stand beside shelf parts in a hallway.",
      prompt: "Halfway through putting a shelf together, you spot a mistake. What happens next?",
      options: [
        { id: "a", label: "I laugh it off and fix it", keys: { S: 3 }, story: "laugh it off and fix it" },
        { id: "b", label: "It bugs me for the rest of the day", keys: { S: 0 }, story: "let it bug you for the rest of the day" },
        { id: "c", label: "I start over and follow each step", keys: { C: 3 }, story: "start over and follow each step" },
        { id: "d", label: "I ask someone to help", keys: { E: 2 }, story: "ask someone to help" }
      ] },
    { id: "D7", chapter: "day", format: "scenario", time: "Evening", img: "f10", alt: "A man waits by a window with his phone nearby.",
      prompt: "A friend calls, upset, on a busy day. What do you do?",
      options: [
        { id: "a", label: "Stop what I'm doing and listen", keys: { A: 3 }, story: "stop what you're doing and listen" },
        { id: "b", label: "Listen for a few minutes, then set a time to talk more", keys: { A: 2 }, story: "listen briefly and set a time to talk more" },
        { id: "c", label: "Give quick advice so they can sort it out", keys: { A: 1 }, story: "give quick advice" },
        { id: "d", label: "Send a kind text and call back later", keys: { A: 2 }, story: "send a kind text and call back later" }
      ] },
    { id: "D8", chapter: "day", format: "scenario", time: "The weekend", img: "s04", alt: "A man with a backpack pauses at the front door.",
      prompt: "A free Saturday with no plans. What sounds best?",
      options: [
        { id: "a", label: "Get a group of friends together", keys: { E: 3 }, story: "get a group of friends together" },
        { id: "b", label: "Explore somewhere I've never been", keys: { O: 3 }, story: "explore somewhere new" },
        { id: "c", label: "Catch up on chores and plan the week", keys: { C: 3 }, story: "catch up on chores and plan the week" },
        { id: "d", label: "A quiet day at home to recharge", keys: { E: 0 }, story: "spend a quiet day at home" }
      ] },

    // 4. How you decide [R19] [R20]
    { id: "K1", chapter: "decide", format: "choice", img: "d01", alt: "A visitor pauses in an apartment doorway.",
      prompt: "Think of a recent choice that mattered, like a big purchase, a trip or a job change. What did you do first?",
      options: [
        { id: "a", label: "Worked out what I wanted", tag: "rational" },
        { id: "b", label: "Looked at my options", tag: "rational" },
        { id: "c", label: "Asked someone what they thought", tag: "dependent" },
        { id: "d", label: "Tried a small step to see what happened", tag: "test" },
        { id: "e", label: "Went with my first instinct", tag: "intuitive" }
      ] },
    { id: "K2", chapter: "decide", format: "choice", img: "d04", alt: "A coat and bike helmet seen from inside the kitchen.",
      prompt: "You're about to make a change that would be hard to undo, like moving or leaving a job. What do you do first?",
      options: [
        { id: "a", label: "Go ahead if it feels right", tag: "intuitive" },
        { id: "b", label: "Check the facts and what could happen", tag: "rational" },
        { id: "c", label: "Ask someone outside it what they think", tag: "dependent" },
        { id: "d", label: "Find a smaller change I can undo", tag: "test" },
        { id: "e", label: "Put it off for now", tag: "avoidant" }
      ] },
    { id: "K3", chapter: "decide", format: "pair", prompt: "You're choosing between two ways to learn something new. One is cheap to try, like a short class. The other could pay off more, like a full course.", sub: "Which would you do first?",
      img: "d07", alt: "A potter looks at a sample tile and a bowl.",
      options: [
        { id: "a", label: "Try the cheap one and see what I learn", tag: "test" },
        { id: "b", label: "Go for the bigger payoff if I can live with the risk", tag: "payoff" }
      ] },
    { id: "K4", chapter: "decide", format: "choice", img: "d06", alt: "A gardener holds a guide beside a planting bed.",
      prompt: "The facts point one way. Your own experience points another. What do you do?",
      options: [
        { id: "a", label: "Trust my experience", tag: "intuitive" },
        { id: "b", label: "Check which facts I can trust", tag: "rational" },
        { id: "c", label: "Try a small test to see which is right", tag: "test" },
        { id: "d", label: "Ask someone who knows both sides", tag: "dependent" }
      ] },
    { id: "K5", chapter: "decide", format: "choice", img: "d08", alt: "A shopper studies three table lamps.",
      prompt: "You've found something that works. When do you stop looking for something better?",
      options: [
        { id: "a", label: "Right away, once I have what I need", tag: "satisfice" },
        { id: "b", label: "After I check a few more", tag: "middle" },
        { id: "c", label: "When I've used the time I planned", tag: "budget" },
        { id: "d", label: "Only when I'm sure there's nothing better", tag: "maximize" }
      ], ref: ["R20"] },
    { id: "K6", chapter: "decide", format: "choice", img: "d05", alt: "Two people sit across a table with a floor plan.",
      prompt: "You feel sure about a choice, but someone you trust might disagree. What do you do?",
      options: [
        { id: "a", label: "Decide, then explain why", tag: "independent" },
        { id: "b", label: "Ask if they agree with me", tag: "check" },
        { id: "c", label: "Ask them to find the weak spot in my thinking", tag: "challenge" },
        { id: "d", label: "Ask them to decide with me", tag: "shared" }
      ] },
    { id: "K7", chapter: "decide", format: "multi", max: 2, img: "d10", alt: "Clothes and shoes sit beside an open suitcase.",
      prompt: "When you make a big choice, like a purchase or a project, what matters most to you?", sub: "Pick two.",
      options: [
        { id: "a", label: "What it costs", tag: "cost" },
        { id: "b", label: "How long it takes", tag: "time" },
        { id: "c", label: "How good the result will be", tag: "quality" },
        { id: "d", label: "How it affects other people", tag: "people" },
        { id: "e", label: "What could go wrong", tag: "risk" },
        { id: "f", label: "What I could learn", tag: "learning" },
        { id: "g", label: "Whether I can undo it", tag: "reversibility" }
      ] },

    // 5. What matters: best-worst value cards, each value shown twice [R21] [R52] [R53]
    { id: "V1", chapter: "values", format: "bestworst", cards: ["selfDirection", "security", "benevolence", "achievement"] },
    { id: "V2", chapter: "values", format: "bestworst", cards: ["stimulation", "tradition", "universalism", "power"] },
    { id: "V3", chapter: "values", format: "bestworst", cards: ["hedonism", "conformity", "selfDirection", "universalism"] },
    { id: "V4", chapter: "values", format: "bestworst", cards: ["achievement", "stimulation", "security", "tradition"] },
    { id: "V5", chapter: "values", format: "bestworst", cards: ["benevolence", "power", "hedonism", "conformity"] },

    // 6. You and AI: reply picks, thinking-style statements, settings [R31] [R54] [R55]
    { id: "AI1", chapter: "ai", format: "reply", ask: "Should I lease or buy my next car?",
      replies: [
        { id: "a", tag: "answerFirst", text: "Lease. You change cars every three years, so leasing costs less. Here's the math." },
        { id: "b", tag: "walkThrough", text: "It depends on three things: how long you keep a car, how far you drive and your cash flow. Let's go through each." }
      ] },
    { id: "AI2", chapter: "ai", format: "statement", trait: "NFC", dir: 1, text: "I enjoy figuring out hard problems.", img: "f13", alt: "Two adults study a small model with wooden gears." },
    { id: "AI3", chapter: "ai", format: "reply", ask: "Help me plan a weekend trip for my family.",
      replies: [
        { id: "a", tag: "onePick", text: "Go to St. Augustine. It's a short drive, there's a beach and an old fort, and here's a day-by-day plan." },
        { id: "b", tag: "options", text: "Here are three ideas: a beach town, a state park with cabins, or a city with museums. Here's what each is best for. You pick." }
      ] },
    { id: "AI4", chapter: "ai", format: "statement", trait: "NFCL", dir: 1, text: "I want a clear answer, even if it might turn out wrong.", img: "p12", alt: "A visitor meets an attendant at an information desk." },
    { id: "AI5", chapter: "ai", format: "statement", trait: "NFC", dir: -1, text: "I'd rather get a short answer than a long explanation.", img: "p01", alt: "Two neighbors meet at a garden gate." },
    { id: "AI6", chapter: "ai", format: "reply", ask: "Can you check my email to my landlord?",
      replies: [
        { id: "a", tag: "blunt", text: "Two problems: it's long, and your request is buried in the last line. Put the request first." },
        { id: "b", tag: "gentle", text: "It's polite and clear. Two ideas would make it even stronger: shorten it, and move your request to the top." }
      ] },
    { id: "AI7", chapter: "ai", format: "statement", trait: "NFCL", dir: -1, text: "I like to keep my options open.", img: "v01", alt: "Keys lie on a ledge beside an open doorway." },
    { id: "AI15", chapter: "ai", format: "statement", trait: "NFC", dir: -1, text: "I'd rather do a simple task than one that makes me think hard.", img: "f05", alt: "A woodworker pauses beside an unfinished birdhouse." },
    { id: "AI8", chapter: "ai", format: "reply", ask: "Compare these two laptops for me.",
      replies: [
        { id: "a", tag: "table", table: [["", "Laptop A", "Laptop B"], ["Price", "$899", "$1,099"], ["Battery", "10 hours", "15 hours"], ["Weight", "3.1 lb", "2.7 lb"]] },
        { id: "b", tag: "prose", text: "Laptop A costs $200 less. Laptop B lasts about five hours longer on a charge and is a little lighter, so it suits travel better." }
      ] },
    { id: "AI9", chapter: "ai", format: "statement", trait: "NFC", dir: 1, text: "I like to understand how things work, as well as what to do.", img: "p04", alt: "A bicycle wheel and patch kit lie on a workbench." },
    { id: "AI10", chapter: "ai", format: "statement", trait: "NFCL", dir: 1, text: "Unclear plans make me uneasy.", img: "d09", alt: "A folded map and a new envelope share a table." },
    { id: "AI11", chapter: "ai", format: "choice", img: "v08", alt: "An adult looks into a shared workspace.",
      prompt: "When you get an update, from a person or an AI, how do you like it?",
      options: [
        { id: "a", label: "A short table", tag: "table" },
        { id: "b", label: "A few bullet points", tag: "bullets" },
        { id: "c", label: "A few plain sentences", tag: "sentences" },
        { id: "d", label: "A voice note I can listen to", tag: "audio" }
      ] },
    { id: "AI12", chapter: "ai", format: "choice", img: "p06", alt: "A mechanic and a visitor stand beside an open hood.",
      prompt: "When you learn something new, what helps most?",
      options: [
        { id: "a", label: "A short demo or video", tag: "video" },
        { id: "b", label: "Step-by-step written steps", tag: "steps" },
        { id: "c", label: "One worked example", tag: "example" },
        { id: "d", label: "Trying it myself, with help nearby", tag: "doing" }
      ] },
    { id: "AI13", chapter: "ai", format: "choice", img: "p08", alt: "A phone rests beside a mug at a window.",
      prompt: "How should an AI talk to you?",
      options: [
        { id: "a", label: "Direct and to the facts", tag: "direct" },
        { id: "b", label: "Warm and friendly", tag: "warm" },
        { id: "c", label: "Casual, with a little humor", tag: "casual" },
        { id: "d", label: "Polite and formal", tag: "formal" }
      ] },
    { id: "AI14", chapter: "ai", format: "choice", img: "p09", alt: "Two people sit with a draft between them.",
      prompt: "When your request is unclear, what should an AI do?",
      options: [
        { id: "a", label: "Ask me before it guesses", tag: "ask" },
        { id: "b", label: "Make its best guess and say so", tag: "guess" }
      ] },

    // Bonus, not scored [R56]
    { id: "X1", chapter: "bonus", format: "order", prompt: "Six things to do this week. Tap them in the order you'd do them.",
      items: [
        { id: "bill", label: "Pay a bill", kind: "duty" },
        { id: "call", label: "Call a friend back", kind: "people" },
        { id: "door", label: "Fix a squeaky door", kind: "fix" },
        { id: "recipe", label: "Try a new recipe", kind: "new" },
        { id: "email", label: "Answer emails", kind: "duty" },
        { id: "plan", label: "Plan next week", kind: "plan" }
      ] }
  ];

  // Friend version: ten picture items, asked about the person [R24] [R25]
  // One test, no chapters (James, 2026-12-05): questions are mixed so no topic label changes how a question is read.
  // The chapter field stays as an internal tag for scoring. Warm-up first, the not-scored bonus last.
  const ORDER = ["W01", "W02",
    "E01", "D1", "C01", "K1", "O04", "V1", "A01", "AI7", "S01", "D2", "AI2", "K2", "E04", "AI15", "O01",
    "C02", "V2", "A04", "D3", "AI4", "K3", "S02", "AI3", "E02", "D4", "C04", "V3", "A02", "K4", "AI5",
    "O02", "AI12", "Q01", "D5", "S04", "K5", "C03", "AI6", "AI1", "E03", "V4", "O05", "D6", "A03", "AI13",
    "AI11", "S03", "K6", "E05", "D7", "O03", "AI8", "AI9", "C05", "V5", "A05", "K7", "AI10", "AI14", "S05", "D8",
    "X1"];
  screens.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

  const friendIds = ["E04", "E05", "A04", "A05", "C04", "C05", "O04", "O05", "S04", "S05"];

  const api = { version, chapters, twoTap, traits, values, screens, friendIds };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KnowMe3Content = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
