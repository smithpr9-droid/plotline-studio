import { useEffect, useRef, useState } from "react";
import { TABS } from "../lib/options";
import type { TabId } from "../types";
import { useStudio } from "../studio";
import { Home } from "./Home";
import { CastLock } from "./CastLock";
import { MainStage } from "./MainStage";
import { SceneImages } from "./SceneImages";
import { VoiceSfx } from "./VoiceSfx";
import { VideoClips } from "./VideoClips";
import { ExportView } from "./ExportView";
import { StudyGuide } from "./StudyGuide";
import { IconBook, Spark } from "./ui";

export function Shell() {
  const studio = useStudio();
  if (studio.error) {
    return (
      <div className="loading">
        <p className="wordmark static">PLOTLINE</p>
        <h1>Plotline could not open</h1>
        <p>{studio.error}</p>
        <button className="btn btn-gold" type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!studio.ready) {
    return (
      <div className="loading">
        <p className="wordmark static">
          PLOTLINE <Spark />
        </p>
        <p>Opening the studio…</p>
      </div>
    );
  }
  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to the studio
      </a>
      <TopBar />
      {studio.route.view === "workspace" && studio.activeEpisode && <EpisodeBar />}
      <main id="main">
        {studio.route.view === "home" ? <Home /> : <Workspace />}
      </main>
      {studio.studyOpen && <StudyGuide />}
      <Modals />
      <div className="toast-wrap" aria-live="polite">
        {studio.toasts.map((item) => (
          <div className="toast" key={item.id}>
            {item.message}
          </div>
        ))}
      </div>
    </div>
  );
}

function Workspace() {
  const { route, activeEpisode, activeSeries } = useStudio();
  if (route.view !== "workspace" || !activeSeries || !activeEpisode) {
    return (
      <div className="workspace">
        <section className="card empty-note">
          <h2>Choose an episode</h2>
          <p>Open a series from the menu, or start a fresh one. Main Stage is where each episode begins.</p>
        </section>
      </div>
    );
  }
  if (activeSeries.episodes.length === 0) {
    return (
      <div className="workspace">
        <section className="card empty-note">
          <h2>No episodes yet</h2>
          <p>Create the first episode and Plotline will number it for you. You can change that number afterward.</p>
        </section>
      </div>
    );
  }
  switch (route.tab) {
    case "cast":
      return <CastLock />;
    case "stage":
      return <MainStage />;
    case "scenes":
      return <SceneImages />;
    case "voice":
      return <VoiceSfx />;
    case "clips":
      return <VideoClips />;
    case "export":
      return <ExportView />;
    default:
      return <MainStage />;
  }
}

function TopBar() {
  const { route, openTab, go, setStudyOpen, focusedSeries } = useStudio();
  const activeTab = route.view === "workspace" ? route.tab : null;
  return (
    <header className="topbar">
      <div className="brand-cluster">
        <button type="button" className="wordmark" data-testid="wordmark" onClick={() => go("/home")}>
          PLOTLINE <Spark size={15} />
        </button>
        <SeriesMenu />
        <button type="button" className="study-btn" data-testid="study-guide" onClick={() => setStudyOpen(true)}>
          <IconBook /> Study Guide
        </button>
      </div>
      <nav className="tabs" aria-label="Episode workflow">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? "tab active" : "tab"}
            data-testid={`tab-${tab.id}`}
            onClick={() => openTab(tab.id as TabId)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <button type="button" className="btn btn-gold export-btn" data-testid="export-button" onClick={() => openTab("export")}>
        Export
      </button>
      <span className="sr-only">{focusedSeries?.name}</span>
    </header>
  );
}

function SeriesMenu() {
  const studio = useStudio();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = studio.activeSeries ?? studio.focusedSeries;
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onPointer);
    return () => window.removeEventListener("mousedown", onPointer);
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      <button type="button" className="series-btn" data-testid="series-menu" title={current?.name || "No series yet"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>{current?.name || "No series yet"}</span>
        {current?.isSample && <em className="demo-chip">Demo</em>}
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="menu" role="menu">
          <p className="menu-label">Your series</p>
          {studio.series.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === current?.id ? "menu-item active" : "menu-item"}
              onClick={() => {
                const episode = item.episodes[0];
                setOpen(false);
                if (episode) studio.openEpisode(item.id, episode.id, "stage");
                else studio.go("/home");
              }}
            >
              <span>{item.name}</span>
              {item.isSample && <em className="demo-chip">Demo</em>}
            </button>
          ))}
          <button
            type="button"
            className="menu-item strong"
            data-testid="new-series"
            onClick={() => {
              setOpen(false);
              studio.setModal({ type: "new-series" });
            }}
          >
            + New Series
          </button>
          <button
            type="button"
            className="menu-item"
            onClick={() => {
              setOpen(false);
              studio.go("/home");
            }}
          >
            Series Home
          </button>
          {current && (
            <>
              <label className="menu-rename">
                Project name
                <input
                  value={current.name}
                  aria-label="Project name"
                  onChange={(event) => studio.updateSeries(current.id, { name: event.target.value })}
                  onBlur={() => studio.repairSeriesField(current.id, "name")}
                />
              </label>
              <button
                type="button"
                className="menu-item danger"
                onClick={() => {
                  setOpen(false);
                  const id = current.id;
                  studio.setModal({
                    type: "confirm",
                    title: `Delete ${current.name}?`,
                    body: "This removes the series, its cast, episodes, and uploads from the studio.",
                    confirm: "Delete series",
                    danger: true,
                    action: () => studio.deleteSeries(id),
                  });
                }}
              >
                Delete this series
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function EpisodeBar() {
  const studio = useStudio();
  const series = studio.activeSeries;
  const episode = studio.activeEpisode;
  if (!series || !episode || studio.route.view !== "workspace") return null;
  return (
    <div className="epbar">
      <label className="ep-switch">
        <span>Episode</span>
        <select
          aria-label="Switch episode"
          value={episode.id}
          onChange={(event) => studio.openEpisode(series.id, event.target.value, studio.route.view === "workspace" ? studio.route.tab : "stage")}
        >
          {series.episodes.map((item) => (
            <option key={item.id} value={item.id}>
              Ep. {item.number}: {item.title}
            </option>
          ))}
        </select>
      </label>
      <label className="ep-number">
        <span>No.</span>
        <input
          data-testid="episode-number"
          inputMode="numeric"
          aria-label="Episode number"
          value={episode.number}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isInteger(next) && next >= 1 && next <= 999) studio.updateEpisode(episode.id, { number: next });
          }}
        />
      </label>
      <input
        className="ep-title"
        data-testid="episode-title"
        aria-label="Episode title"
        value={episode.title}
        onChange={(event) => studio.updateEpisode(episode.id, { title: event.target.value })}
        onBlur={() => studio.repairEpisodeTitle(episode.id)}
      />
      <div className="ep-actions">
        <button type="button" className="btn btn-ghost" data-testid="new-episode" onClick={() => void studio.createEpisode(series.id)}>
          + New
        </button>
        <button type="button" className="btn btn-ghost" data-testid="duplicate-episode" onClick={() => void studio.duplicateEpisode(episode.id)}>
          Duplicate
        </button>
        <button
          type="button"
          className="btn btn-ghost danger-text"
          data-testid="delete-episode"
          onClick={() =>
            studio.setModal({
              type: "confirm",
              title: `Delete episode ${episode.number}?`,
              body: `${episode.title} will leave this series. The cast library stays.`,
              confirm: "Delete episode",
              danger: true,
              action: () => studio.deleteEpisode(episode.id),
            })
          }
        >
          Delete
        </button>
      </div>
      <p className={`save-state ${studio.saveState}`} aria-live="polite">
        {studio.saveState === "saving" ? "Saving…" : studio.saveState === "error" ? "Save needs a retry" : "All changes saved"}
      </p>
    </div>
  );
}

function Modals() {
  const studio = useStudio();
  if (!studio.modal) return null;
  if (studio.modal.type === "new-series") return <NewSeriesModal />;
  const modal = studio.modal;
  return (
    <div className="overlay" role="presentation" onMouseDown={() => studio.setModal(null)}>
      <div className="modal narrow" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="confirm-title">{modal.title}</h2>
        <p>{modal.body}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => studio.setModal(null)}>
            Cancel
          </button>
          <button
            type="button"
            className={modal.danger ? "btn btn-danger" : "btn btn-gold"}
            onClick={() => {
            void Promise.resolve(modal.action()).catch((caught: Error) => studio.toast(caught.message));
          }}
          >
            {modal.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

function NewSeriesModal() {
  const studio = useStudio();
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState("High-Stakes Micro-Drama");
  const [episodeNumber, setEpisodeNumber] = useState("1");
  const [episodeTitle, setEpisodeTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <div className="overlay" role="presentation" onMouseDown={() => studio.setModal(null)}>
      <form
        className="modal narrow"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-series-title"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          const number = Number(episodeNumber);
          if (!name.trim()) {
            setProblem("Give the project a name.");
            return;
          }
          if (!Number.isInteger(number) || number < 1 || number > 999) {
            setProblem("Episode numbers start at 1. Episode 10 is a fine place to begin.");
            return;
          }
          setBusy(true);
          void studio
            .createSeries({
              name: name.trim(),
              title: title.trim() || name.trim(),
              theme: theme.trim(),
              episodeNumber: number,
              episodeTitle: episodeTitle.trim() || "Untitled Episode",
            })
            .catch((caught: Error) => {
              setProblem(caught.message);
              setBusy(false);
            });
        }}
      >
        <p className="eyebrow">Fresh series</p>
        <h2 id="new-series-title">Start a show of your own</h2>
        <p className="micro">The sample stays where it is. This series gets its own cast and episode list.</p>
        <label>
          Project name
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="The Holding" autoFocus required />
        </label>
        <label>
          Series title
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Same as the project, or the in-world title" />
        </label>
        <label>
          Theme
          <input value={theme} onChange={(event) => setTheme(event.target.value)} />
        </label>
        <div className="split">
          <label>
            First episode number
            <input value={episodeNumber} inputMode="numeric" onFocus={(event) => event.currentTarget.select()} onChange={(event) => setEpisodeNumber(event.target.value)} />
          </label>
          <label>
            Episode title
            <input value={episodeTitle} onChange={(event) => setEpisodeTitle(event.target.value)} placeholder="Untitled Episode" />
          </label>
        </div>
        {problem && <p className="form-error">{problem}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={() => studio.setModal(null)}>
            Cancel
          </button>
          <button type="submit" className="btn btn-purple" disabled={busy} data-testid="create-series-submit">
            {busy ? "Creating…" : "Create series"}
          </button>
        </div>
      </form>
    </div>
  );
}
