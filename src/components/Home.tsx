import { useStudio } from "../studio";
import { IconClap, IconFilm, IconPeople, IconPlay, IconUpload, Spark } from "./ui";

export function Home() {
  const studio = useStudio();
  const continueTarget = studio.focusedSeries?.episodes[0];
  const openContinue = () => {
    const series = studio.focusedSeries;
    const episode = series?.episodes[0];
    if (series && episode) studio.openEpisode(series.id, episode.id, "stage");
    else studio.setModal({ type: "new-series" });
  };
  return (
    <div className="home">
      <figure className="hero">
        <img src="/seed/plotline-cover.jpg" alt="Plotline cover. A director in a champagne-lit studio, with the title Plotline, AI Drama Studio, from idea to film." />
      </figure>
      <div className="action-grid">
        <button type="button" className="action-card purple" data-testid="home-new-series" onClick={() => studio.setModal({ type: "new-series" })}>
          <Spark />
          <strong>New Series</strong>
        </button>
        <button type="button" className="action-card" onClick={openContinue}>
          <IconPlay />
          <strong>Continue Series</strong>
          {continueTarget && <small>Ep. {continueTarget.number}</small>}
        </button>
        <button type="button" className="action-card" onClick={() => studio.openTab("cast")}>
          <IconPeople />
          <strong>Cast & Voices</strong>
          <small>Direct talent. Shape performances.</small>
        </button>
        <button type="button" className="action-card" onClick={() => studio.openTab("stage")}>
          <IconClap />
          <strong>Main Stage</strong>
          <small>Build. Block. Visualize.</small>
        </button>
        <button type="button" className="action-card" onClick={() => studio.openTab("scenes")}>
          <IconFilm />
          <strong>Scene Studio</strong>
          <small>Write. Visualize. Refine.</small>
        </button>
        <button type="button" className="action-card" onClick={() => studio.openTab("export")}>
          <IconUpload />
          <strong>Export & Study</strong>
          <small>Render. Analyze. Elevate.</small>
        </button>
      </div>
      <section className="series-block">
        <div className="section-head">
          <h2>Your series</h2>
          <button type="button" className="btn btn-purple" onClick={() => studio.setModal({ type: "new-series" })}>
            Start a fresh series
          </button>
        </div>
        {studio.series.length === 0 ? (
          <article className="card empty-note">
            <h3>The stage is empty</h3>
            <p>Create a series and Plotline opens Main Stage with three cast slots and a 30-second timeline.</p>
          </article>
        ) : (
          <div className="series-grid">
            {studio.series.map((item) => (
              <article key={item.id} className="card series-card">
                <header>
                  <h3>{item.name}</h3>
                  {item.isSample && <em className="demo-chip">Demo project</em>}
                </header>
                <p className="series-title">{item.title}</p>
                <p className="micro">{item.theme}</p>
                {item.isSample && <p className="micro">Edit this sample, or leave it and start a real show. The two never share a cast.</p>}
                <div className="episode-chips">
                  {item.episodes.map((episode) => (
                    <button key={episode.id} type="button" onClick={() => studio.openEpisode(item.id, episode.id, "stage")}>
                      Ep. {episode.number}: {episode.title}
                    </button>
                  ))}
                  {item.episodes.length === 0 && <span className="micro">No episodes yet</span>}
                </div>
                <div className="card-actions">
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={() => {
                      const episode = item.episodes[0];
                      if (episode) studio.openEpisode(item.id, episode.id, "stage");
                      else void studio.createEpisode(item.id);
                    }}
                  >
                    Open Main Stage
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost danger-text"
                    onClick={() =>
                      studio.setModal({
                        type: "confirm",
                        title: `Delete ${item.name}?`,
                        body: "The series, its cast, and its episodes will be removed.",
                        confirm: "Delete series",
                        danger: true,
                        action: () => studio.deleteSeries(item.id),
                      })
                    }
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
