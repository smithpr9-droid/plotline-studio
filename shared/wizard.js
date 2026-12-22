/**
 * Premise helpers for the new-series wizard and Cast Lock wardrobe suggestions.
 */

export const PREMISE_CHIPS = [
  "Nollywood romantic suspense in Ikoyi, Lagos",
  "My husband cheated on me with my best friend",
  "My best friend took my husband, but he has to want to come back",
  "Billionaire family betrayal & secret heir",
];

export const LOOK_CHIPS = [
  "Sassy",
  "Sultry",
  "Classy Boss",
  "Soft Glam",
  "Muscular Build",
  "Bodybuilder",
  "Athletic",
  "Sharp Executive",
  "Brooding & Dangerous",
  "Sweet & Innocent",
];

const LOOKS = {
  Sassy: {
    wardrobe: "Hot-pink tailored mini dress, gold hoops, strappy heels, a tiny designer clutch.",
    hairstyle: "High sleek ponytail with face-framing pieces and a sharp side part.",
    visualDetails: "Bright liner, glossy lip, chin lifted, one brow slightly raised.",
    voiceTone: "bright",
    voiceEnergy: "high",
    voicePacing: "brisk",
  },
  Sultry: {
    wardrobe: "Black silk slip dress under an open tailored coat, thin gold chain, pointed heels.",
    hairstyle: "Loose glossy waves falling over one shoulder.",
    visualDetails: "Soft smoky eye, warm skin, a slow knowing look just off camera.",
    voiceTone: "velvet",
    voiceEnergy: "low",
    voicePacing: "slow",
  },
  "Classy Boss": {
    wardrobe: "Ivory column dress or cream power suit, pearl studs, nude pumps, structured bag.",
    hairstyle: "Smooth low bun with a clean middle part.",
    visualDetails: "Polished skin, quiet confidence, shoulders squared, no extra jewelry.",
    voiceTone: "commanding",
    voiceEnergy: "medium",
    voicePacing: "measured",
  },
  "Soft Glam": {
    wardrobe: "Champagne satin blouse, wide cream trousers, delicate gold jewelry, soft loafers.",
    hairstyle: "Bouncy blowout with curtain bangs.",
    visualDetails: "Dewy skin, rose lip, gentle eyes, a small beauty mark kept consistent.",
    voiceTone: "warm",
    voiceEnergy: "medium",
    voicePacing: "measured",
  },
  "Muscular Build": {
    wardrobe: "Fitted black crew-neck that shows the arms, dark tailored trousers, steel watch.",
    hairstyle: "Short cropped hair, clean hairline, light stubble.",
    visualDetails: "Broad shoulders, defined arms, steady gaze, no bulky jacket hiding the build.",
    voiceTone: "commanding",
    voiceEnergy: "medium",
    voicePacing: "measured",
  },
  Bodybuilder: {
    wardrobe: "Charcoal compression shirt under an open blazer, black trousers, heavy steel watch.",
    hairstyle: "Close fade, sharp lineup, clean-shaven jaw.",
    visualDetails: "Very muscular arms and chest, thick neck, intense eye contact.",
    voiceTone: "commanding",
    voiceEnergy: "high",
    voicePacing: "measured",
  },
  Athletic: {
    wardrobe: "Crisp white tee under a navy unstructured blazer, tailored joggers or slim trousers, clean sneakers.",
    hairstyle: "Short textured crop, natural and neat.",
    visualDetails: "Lean athletic frame, healthy skin, relaxed shoulders, easy half-smile.",
    voiceTone: "warm",
    voiceEnergy: "medium",
    voicePacing: "brisk",
  },
  "Sharp Executive": {
    wardrobe: "Charcoal three-piece suit, white shirt, no tie, discreet watch, polished oxfords.",
    hairstyle: "Neat side part, freshly cut, light stubble or clean shave.",
    visualDetails: "Controlled expression, straight posture, cufflinks catching the light.",
    voiceTone: "icy",
    voiceEnergy: "medium",
    voicePacing: "measured",
  },
  "Brooding & Dangerous": {
    wardrobe: "Black leather jacket over a dark shirt, charcoal trousers, worn boots, no bright colors.",
    hairstyle: "Dark hair slightly undone, a little length at the front.",
    visualDetails: "Shadowed eyes, closed mouth, a faint scar or tension in the jaw.",
    voiceTone: "icy",
    voiceEnergy: "low",
    voicePacing: "slow",
  },
  "Sweet & Innocent": {
    wardrobe: "Soft powder-blue knit, cream skirt or light trousers, small stud earrings, ballet flats.",
    hairstyle: "Loose natural hair with a simple clip.",
    visualDetails: "Open expression, minimal makeup, gentle posture, no harsh lines.",
    voiceTone: "breathy",
    voiceEnergy: "low",
    voicePacing: "slow",
  },
};

const REROLL_NOTES = [
  "Keep the same face in every frame.",
  "Add a thin gold bracelet on the left wrist and keep it in every frame.",
  "Keep one signature accessory visible: a watch, a ring, or a small pendant.",
  "Hold the same color story: no sudden costume change between scenes.",
];

export function isLagosPremise(premise) {
  return /nollywood|ikoyi|lagos|nigeria|naija/i.test(String(premise || ""));
}

function lagosWardrobe(wardrobe) {
  return `${wardrobe} Lagos luxury finish: rich silk or tailored aso-oke accent, warm gold jewelry, Ikoyi evening polish.`;
}

export function lookFor(look, premise = "", seed = 0) {
  const base = LOOKS[look] || LOOKS["Classy Boss"];
  const lagos = isLagosPremise(premise);
  const note = REROLL_NOTES[Math.abs(seed) % REROLL_NOTES.length];
  return {
    look: LOOKS[look] ? look : "Classy Boss",
    wardrobe: `${lagos ? lagosWardrobe(base.wardrobe) : base.wardrobe} ${note}`.trim(),
    hairstyle: lagos ? `${base.hairstyle} Keep the same Lagos glam finish in every scene.` : base.hairstyle,
    visualDetails: base.visualDetails,
    voiceTone: base.voiceTone,
    voiceAccent: lagos ? "Nigerian" : "General American",
    voiceEnergy: base.voiceEnergy,
    voicePacing: base.voicePacing,
  };
}

export function suggestRoles(premise) {
  const text = String(premise || "").toLowerCase();
  const lagos = isLagosPremise(premise);
  const women = lagos ? ["Amara", "Zainab", "Chioma", "Tolu"] : ["Elena", "Maya", "Sofia", "Naomi"];
  const men = lagos ? ["Tunde", "Chidi", "Emeka", "Kelechi"] : ["David", "Julian", "Marcus", "Adrian"];
  const rivals = lagos ? ["Adaeze", "Ngozi", "Funke", "Ifeoma"] : ["Camille", "Ava", "Lila", "Noelle"];
  if (/best friend took my husband|want to come back/.test(text)) {
    return [
      { role: "Betrayed Lead", names: women, defaultLook: "Classy Boss" },
      { role: "Husband", names: men, defaultLook: "Brooding & Dangerous" },
      { role: "Best Friend", names: rivals, defaultLook: "Sultry" },
    ];
  }
  if (/cheat|husband|wife|best friend|partner/.test(text)) {
    return [
      { role: "Betrayed Lead", names: women, defaultLook: "Classy Boss" },
      { role: "Husband or Partner", names: men, defaultLook: "Sharp Executive" },
      { role: "Best Friend or Rival", names: rivals, defaultLook: "Sultry" },
    ];
  }
  if (/billionaire|heir|family|empire|inheritance/.test(text)) {
    return [
      { role: "The Heir", names: lagos ? ["Amara", "Zainab", "Tunde", "Chioma"] : ["Elena", "Julian", "Maya", "Adrian"], defaultLook: "Sharp Executive" },
      { role: "The Patriarch", names: men, defaultLook: "Brooding & Dangerous" },
      { role: "The Rival", names: rivals, defaultLook: "Sassy" },
    ];
  }
  if (lagos) {
    return [
      { role: "Lead", names: women, defaultLook: "Classy Boss" },
      { role: "Partner", names: men, defaultLook: "Sharp Executive" },
      { role: "Rival", names: rivals, defaultLook: "Sultry" },
    ];
  }
  return [
    { role: "Lead", names: women, defaultLook: "Soft Glam" },
    { role: "Partner", names: men, defaultLook: "Athletic" },
    { role: "Rival", names: rivals, defaultLook: "Sassy" },
  ];
}

export function suggestTitles(premise) {
  const text = String(premise || "").trim();
  const lower = text.toLowerCase();
  if (/best friend took my husband|want to come back/.test(lower)) {
    return ["He Has to Come Back", "The Want", "Come Back to Me", "Not Without Him", "The Long Way Home"];
  }
  if (/cheat|best friend/.test(lower)) {
    return ["The Spare Key", "Best Friend, Worst Night", "What She Left Behind", "His Other Promise", "The Guest Room"];
  }
  if (isLagosPremise(text)) {
    return ["Ikoyi After Dark", "The Lagos Promise", "Gold on the Mainland", "Suite 14, Ikoyi", "Before the Owambe"];
  }
  if (/billionaire|heir|betrayal/.test(lower)) {
    return ["The Hidden Heir", "Blood and Shares", "The Family Seat", "Midnight Inheritance", "The Other Child"];
  }
  const words = text
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3)
    .slice(0, 2);
  const lead = words[0] ? words[0][0].toUpperCase() + words[0].slice(1).toLowerCase() : "Secret";
  return [`The ${lead} Secret`, "Before Midnight", "Say It Out Loud", "The Last Look", "No Way Back"];
}

export function suggestLook({ premise = "", roleIndex = 0, look, seed = 0 } = {}) {
  const roles = suggestRoles(premise);
  const chosen = look || roles[roleIndex % roles.length].defaultLook;
  return lookFor(chosen, premise, seed);
}

export function draftShow({ premise, title, cast }) {
  const text = String(premise || "").trim();
  const lower = text.toLowerCase();
  const a = cast?.[0]?.name || "the lead";
  const b = cast?.[1]?.name || "the partner";
  const c = cast?.[2]?.name || "the rival";
  const place = isLagosPremise(text) ? "an Ikoyi penthouse in Lagos" : "the room where the secret has been hiding";
  let episodeTitle = "The First Lie";
  let hook = `(0-3s) ${a} looks straight into the lens and refuses to smile.`;
  let twist = `(15s) ${c} puts the proof on the table.`;
  let cliffhanger = `(27-30s) ${a} asks for the truth, and nobody answers.`;
  let story = `${a} walks into ${place} already knowing something is wrong.\n${c} arrives before ${b} can explain.`;

  if (/best friend took my husband|want to come back/.test(lower)) {
    episodeTitle = "He Has to Want It";
    story = `${a} will not beg ${b} to come home. He has to want to come back.\n${c} is still standing in the doorway, sure that he already chose.`;
    hook = `(0-3s) He has to want to come back.`;
    twist = `(15s) ${b} packed a bag, and it is not for leaving.`;
    cliffhanger = `(27-30s) Ask me again, ${b}, and mean it.`;
  } else if (/cheat|best friend|husband/.test(lower)) {
    episodeTitle = "The Spare Key";
    story = `${a} finds ${c}'s spare key in ${b}'s coat.\nThe marriage looks perfect until the best friend walks in wearing ${a}'s perfume.`;
    hook = `(0-3s) You brought her into my house.`;
    twist = `(15s) ${c} still has the key to our bedroom.`;
    cliffhanger = `(27-30s) Tell me you choose me, or watch me leave.`;
  } else if (isLagosPremise(text)) {
    episodeTitle = "Ikoyi After Dark";
    story = `${a} hosts a quiet dinner in ${place}, and every guest is hiding a debt.\n${b} smiles for the room while ${c} records the toast.`;
    hook = `(0-3s) In Ikoyi, secrets wear gold.`;
    twist = `(15s) The toast was never for the engagement. It was a warning.`;
    cliffhanger = `(27-30s) Lock the gate, ${b}. Nobody leaves until I hear the truth.`;
  } else if (/billionaire|heir|family|empire/.test(lower)) {
    episodeTitle = "The Hidden Heir";
    story = `${a} is called back to the family house the night the will is read.\n${b} already knows ${c} is not who the company thinks.`;
    hook = `(0-3s) The heir was never supposed to walk in.`;
    twist = `(15s) The will names someone who is not family.`;
    cliffhanger = `(27-30s) Sign it, or lose the company tonight.`;
  } else if (text) {
    const short = text.length > 90 ? `${text.slice(0, 87).trim()}…` : text;
    episodeTitle = title || "The First Night";
    story = `${a} is living this story: ${short}\n${b} and ${c} are already in the room when the truth slips out.`;
    hook = `(0-3s) You already know how this started.`;
    twist = `(15s) ${c} says the quiet part out loud.`;
    cliffhanger = `(27-30s) ${a} has one question left, and no one wants to answer it.`;
  }

  return {
    theme: text || "A secret that will not stay quiet",
    episodeTitle,
    story,
    hook,
    twist,
    cliffhanger,
  };
}
