import { useMemo, useState } from "react";
import { draftShow, LOOK_CHIPS, lookFor, PREMISE_CHIPS, suggestRoles, suggestTitles } from "../../shared/wizard.js";
import { useStudio } from "../studio";

type RoleChoice = {
  role: string;
  name: string;
  look: string;
};

export function NewSeriesWizard() {
  const studio = useStudio();
  const [step, setStep] = useState(1);
  const [premise, setPremise] = useState("");
  const [title, setTitle] = useState("");
  const [roles, setRoles] = useState<RoleChoice[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const titles = useMemo(() => suggestTitles(premise), [premise]);
  const rolePlan = useMemo(() => suggestRoles(premise), [premise]);

  const goRoles = () => {
    setRoles(
      rolePlan.map((role) => ({
        role: role.role,
        name: role.names[0],
        look: role.defaultLook,
      })),
    );
    setStep(3);
  };

  const create = () => {
    const chosenTitle = title.trim();
    if (!premise.trim() || !chosenTitle || roles.some((role) => !role.name.trim() || !role.look)) {
      setProblem("Finish the premise, title, and all three characters first.");
      return;
    }
    const cast = roles.map((role, index) => {
      const look = lookFor(role.look, premise, index);
      return {
        name: role.name.trim(),
        wardrobe: look.wardrobe,
        hairstyle: look.hairstyle,
        visualDetails: look.visualDetails,
        voiceTone: look.voiceTone,
        voiceAccent: look.voiceAccent,
        voiceEnergy: look.voiceEnergy,
        voicePacing: look.voicePacing,
        locked: true,
      };
    });
    const draft = draftShow({ premise, title: chosenTitle, cast });
    setBusy(true);
    setProblem("");
    void studio
      .createSeries({
        name: chosenTitle,
        title: chosenTitle,
        theme: draft.theme,
        premise: premise.trim(),
        episodeNumber: 1,
        episodeTitle: draft.episodeTitle,
        story: draft.story,
        hook: draft.hook,
        twist: draft.twist,
        cliffhanger: draft.cliffhanger,
        cast,
      })
      .catch((caught: Error) => {
        setProblem(caught.message);
        setBusy(false);
      });
  };

  return (
    <div className="overlay" role="presentation" onMouseDown={() => studio.setModal(null)}>
      <div
        className="modal wizard"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-series-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Step {step} of 4</p>
        {step === 1 && (
          <>
            <h2 id="new-series-title">What's your show about?</h2>
            <p className="micro">Say it in your own words. You can tap a starter if you want a head start.</p>
            <label>
              Your premise
              <textarea
                rows={4}
                value={premise}
                autoFocus
                placeholder="My husband cheated on me with my best friend"
                onChange={(event) => setPremise(event.target.value)}
              />
            </label>
            <div className="choice-row">
              {PREMISE_CHIPS.map((chip) => (
                <button key={chip} type="button" className={premise === chip ? "chip on" : "chip"} onClick={() => setPremise(chip)}>
                  {chip}
                </button>
              ))}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h2 id="new-series-title">Pick your show title</h2>
            <p className="micro">Tap one of these, or type your own.</p>
            <div className="choice-row">
              {titles.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className={title === suggestion ? "chip on" : "chip"}
                  onClick={() => setTitle(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <label>
              Or write your own title
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="The Spare Key" />
            </label>
          </>
        )}
        {step === 3 && (
          <>
            <h2 id="new-series-title">Pick your characters & looks</h2>
            <p className="micro">Three people. Tap a name and a look. The clothes, hair, and voice fill in for you.</p>
            <div className="wizard-roles">
              {roles.map((role, index) => (
                <section key={role.role} className="wizard-role">
                  <strong>{role.role}</strong>
                  <div className="choice-row">
                    {rolePlan[index].names.map((name) => (
                      <button
                        key={name}
                        type="button"
                        className={role.name === name ? "chip on" : "chip"}
                        onClick={() => setRoles((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, name } : item)))}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <label>
                    Or type a name
                    <input
                      value={role.name}
                      aria-label={`${role.role} name`}
                      onChange={(event) =>
                        setRoles((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, name: event.target.value } : item)))
                      }
                    />
                  </label>
                  <div className="choice-row">
                    {LOOK_CHIPS.map((look) => (
                      <button
                        key={look}
                        type="button"
                        className={role.look === look ? "chip on" : "chip"}
                        onClick={() => setRoles((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, look } : item)))}
                      >
                        {look}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <h2 id="new-series-title">Create My Show</h2>
            <p className="micro">Plotline will lock these three people and write Episode 1, including the five scene pictures' prompts.</p>
            <dl className="wizard-summary">
              <div>
                <dt>Show</dt>
                <dd>{title}</dd>
              </div>
              <div>
                <dt>About</dt>
                <dd>{premise}</dd>
              </div>
              {roles.map((role) => (
                <div key={role.role}>
                  <dt>{role.role}</dt>
                  <dd>
                    {role.name} · {role.look}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {problem && <p className="form-error">{problem}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => (step === 1 ? studio.setModal(null) : setStep((value) => value - 1))}>
            {step === 1 ? "Cancel" : "Back"}
          </button>
          {step === 1 && (
            <button
              type="button"
              className="btn btn-purple"
              disabled={!premise.trim()}
              onClick={() => {
                setTitle(suggestTitles(premise)[0] || "");
                setStep(2);
              }}
            >
              Next
            </button>
          )}
          {step === 2 && (
            <button type="button" className="btn btn-purple" disabled={!title.trim()} onClick={goRoles}>
              Next
            </button>
          )}
          {step === 3 && (
            <button type="button" className="btn btn-purple" disabled={roles.some((role) => !role.name.trim() || !role.look)} onClick={() => setStep(4)}>
              Next
            </button>
          )}
          {step === 4 && (
            <button type="button" className="btn btn-gold" disabled={busy} data-testid="create-series-submit" onClick={create}>
              {busy ? "Creating…" : "Create My Show"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
