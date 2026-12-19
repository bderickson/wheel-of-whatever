// Each mode is a wheel. `items` are { label, text } — label goes on the wheel,
// text shows in the result card (falls back to label).
//
// `rigged` names the label the wheel will ALWAYS land on.
// `editable` lets the user change the slices (saved in localStorage).

export const MODES = {
  elizabeth: {
    name: "What Elizabeth Wants",
    short: "🐶 Elizabeth",
    tagline: "Spin to discover what Elizabeth truly desires. Results are 100% scientific.",
    rigged: "🐶 Puppy",
    editable: false,
    items: [
      { label: "💰 Money", text: "Money" },
      { label: "🚗 New Car", text: "A shiny new car" },
      { label: "🖋️ Tattoo", text: "A new tattoo" },
      { label: "🐶 Puppy", text: "A PUPPY" },
      { label: "🏖️ Beach Trip", text: "A beach trip" },
      { label: "📚 Cozy Book", text: "Curled up with a good book" },
      { label: "✈️ Paris", text: "A trip to Paris" },
      { label: "💆 Spa Day", text: "A spa day" },
    ],
  },

  insults: {
    name: "Classroom Insults",
    short: "🔥 Insults",
    tagline: "Gentle roasts for deserving students. Teacher-approved, parent-safe.",
    rigged: null,
    editable: true,
    items: [
      { label: "🐠 Goldfish Brain", text: "You have the attention span of a goldfish." },
      { label: "🥔 Potato Stare", text: "You'd lose a staring contest to a potato." },
      { label: "🦖 T-Rex Typing", text: "You type like a T-rex with oven mitts on." },
      { label: "🕷️ Spider Writing", text: "Your handwriting looks like a spider fell in ink and panicked." },
      { label: "🧪 Backpack Lab", text: "Your backpack is technically a science experiment." },
      { label: "🌀 Too Many Tabs", text: "Your brain has 47 tabs open and one is playing music." },
      { label: "🦫 Pencil Beaver", text: "You chew pencils like a beaver on a deadline." },
      { label: "🔮 Marble Sharp", text: "You're about as sharp as a marble." },
      { label: "📉 Monday Energy", text: "You have the energy of a Monday morning." },
      { label: "🤖 Autocorrect Quit", text: "Even autocorrect gave up on you." },
      { label: "🐌 Snail Mode", text: "A snail just lapped you. Twice." },
      { label: "🍝 Wet Noodle", text: "You have the backbone of a wet noodle." },
    ],
  },
};

export const DEFAULT_MODE = "elizabeth";

// Puppy-mode result flavor text, picked at random.
export const PUPPY_LINES = [
  "It was always going to be puppy.",
  "The wheel has spoken. The wheel is never wrong.",
  "Science confirms: puppy.",
  "Did you really think it'd be anything else?",
  "Puppy. Final answer. No refunds.",
];
