import { useState } from "react";
import { useStudio } from "../studio";

const LESSONS = [
  {
    title: "The 3-Second Hook",
    tab: "stage" as const,
    body: [
      "Seconds 0–3 decide whether anyone stays. Open on a line that asks a question or makes a threat. No names, no weather, no backstory.",
      "Write the hook as something a person can say out loud. If a stranger would not stop scrolling, rewrite the line before you touch anything else.",
      "On Main Stage, lock the hook once it works. Refresh will keep it and only rewrite the beats you left open.",
    ],
  },
  {
    title: "The 3-Character Rule",
    tab: "cast" as const,
    body: [
      "A 30-second episode can hold three faces: one desire, one opposition, one wildcard. A fourth person becomes a blur.",
      "Keep a larger bench in the series library. Assign only three handles — @01, @02, and @03 — to the episode you are shooting today.",
      "If a scene needs a crowd, imply it with sound. Do not spend a frame introducing someone who will not speak.",
    ],
  },
  {
    title: "Character & Continuity Lock",
    tab: "cast" as const,
    body: [
      "Lock wardrobe, hair, and the telling detail (a scar, a necklace, a watch) before you generate images. The same words should appear in every prompt.",
      "Voice is part of continuity. Pick tone, accent, energy, and pacing once, then lock cast and voice. The spoken preview uses those settings.",
      "If the look must change, unlock, edit the note, and lock again. Do not hope the next image guesses correctly.",
    ],
  },
  {
    title: "Mid-Episode Plot Twist",
    tab: "stage" as const,
    body: [
      "At about 15 seconds, reverse what the viewer believes. One new fact, said out loud. It has to change what the last three seconds mean.",
      "The twist is not a louder argument. It is information: the letter, the will, the wrong wrist, the name on the chart.",
      "Write it as a single sentence in the Plot Twist field, then make sure someone in the timed script actually says it.",
    ],
  },
  {
    title: "Freeze-Frame Cliffhanger",
    tab: "stage" as const,
    body: [
      "Seconds 27–30 are a picture the viewer can describe tomorrow. A weapon, a confession, a door. Cut on the inhale.",
      "End the line unfinished. Do not explain, apologize, or show the reaction shot that resolves it. That is tomorrow's episode.",
      "In Video Clips, the last card should be a snap zoom or a held freeze. Three seconds, then stop.",
    ],
  },
  {
    title: "Visual & Voice Prompting",
    tab: "scenes" as const,
    body: [
      "Every image prompt names the handle, the locked wardrobe, the 9:16 frame, and one action. One action per shot.",
      "Voice lines name the emotion and where the breath is. Dialect notes belong on the line, not in a separate document you will lose.",
      "Copy the prompt pack when you leave Plotline to generate stills, then upload the results back onto the matching beat so the storyboard can play.",
    ],
  },
  {
    title: "Daily Publishing Cadence",
    tab: "export" as const,
    body: [
      "Ship one 30-second episode a day. Lock the cast once. After that, duplicate yesterday, rewrite the unlocked beats, and export.",
      "The production pack is the handoff: series bible, locked cast, beats, timed script, image prompts, and motion prompts, as Markdown or JSON.",
      "Post the storyboard or the rendered clip, then increment the episode number. The number is editable, so a show can start at episode 10.",
    ],
  },
];

export function StudyGuide() {
  const { setStudyOpen, openTab } = useStudio();
  const [index, setIndex] = useState(0);
  const lesson = LESSONS[index];
  return (
    <div className="overlay" role="presentation" onMouseDown={() => setStudyOpen(false)}>
      <div
        className="modal study"
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">Study Guide</p>
            <h2 id="study-title">Seven lessons for a 30-second drama</h2>
          </div>
          <button type="button" className="icon-btn" onClick={() => setStudyOpen(false)} aria-label="Close study guide">
            ×
          </button>
        </header>
        <div className="study-grid">
          <ol className="lesson-nav">
            {LESSONS.map((item, lessonIndex) => (
              <li key={item.title}>
                <button type="button" className={lessonIndex === index ? "active" : ""} onClick={() => setIndex(lessonIndex)}>
                  <span>{lessonIndex + 1}</span>
                  {item.title}
                </button>
              </li>
            ))}
          </ol>
          <article>
            <h3>
              {index + 1}. {lesson.title}
            </h3>
            {lesson.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => {
                setStudyOpen(false);
                openTab(lesson.tab);
              }}
            >
              Open this in the studio
            </button>
          </article>
        </div>
      </div>
    </div>
  );
}
