import Head from "next/head";
import { useMemo, useState } from "react";
import styles from "./index.module.css";

const MAX_PLAYERS = 5;
const DEFAULT_PLAYERS = [
  "Alex",
  "Bianca",
  "Chris",
  "Daria",
  "Emir",
  "Frida",
  "Gian",
  "Helena",
];

function getRandomPlayers(players, count) {
  const shuffled = [...players].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function formatTimeStamp(date) {
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function createMatchId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `match-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function Home() {
  const [players, setPlayers] = useState(DEFAULT_PLAYERS);
  const [newPlayer, setNewPlayer] = useState("");
  const [selectedCount, setSelectedCount] = useState(4);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [scores, setScores] = useState({});
  const [history, setHistory] = useState([]);

  const ranking = useMemo(() => {
    const totals = history.reduce((acc, match) => {
      match.results.forEach((entry) => {
        const current = acc[entry.name] ?? { points: 0, goals: 0, matches: 0 };
        acc[entry.name] = {
          points: current.points + entry.points,
          goals: current.goals + entry.goals,
          matches: current.matches + 1,
        };
      });
      return acc;
    }, {});

    return Object.entries(totals)
      .map(([name, stats]) => ({ name, ...stats }))
      .sort((a, b) => b.points - a.points || b.goals - a.goals);
  }, [history]);

  const canAddPlayer = newPlayer.trim().length > 0;
  const canGenerate = players.length >= 2;
  const canSaveMatch =
    selectedPlayers.length > 0 &&
    selectedPlayers.every((player) => Number.isFinite(scores[player]));

  function handleAddPlayer(event) {
    event.preventDefault();
    const trimmed = newPlayer.trim();
    if (!trimmed) {
      return;
    }
    if (players.includes(trimmed)) {
      setNewPlayer("");
      return;
    }
    setPlayers((prev) => [...prev, trimmed]);
    setNewPlayer("");
  }

  function handleRemovePlayer(player) {
    setPlayers((prev) => prev.filter((name) => name !== player));
    setSelectedPlayers((prev) => prev.filter((name) => name !== player));
    setScores((prev) => {
      const updated = { ...prev };
      delete updated[player];
      return updated;
    });
  }

  function handleGeneratePlayers() {
    const count = Math.min(selectedCount, players.length, MAX_PLAYERS);
    const selected = getRandomPlayers(players, count);
    const freshScores = selected.reduce((acc, player) => {
      acc[player] = 0;
      return acc;
    }, {});

    setSelectedPlayers(selected);
    setScores(freshScores);
  }

  function handleScoreChange(player, value) {
    const parsed = Number(value);
    setScores((prev) => ({
      ...prev,
      [player]: Number.isNaN(parsed) ? 0 : parsed,
    }));
  }

  function handleSaveMatch() {
    if (!canSaveMatch) {
      return;
    }

    const sortedScores = selectedPlayers
      .map((player) => ({ name: player, goals: scores[player] ?? 0 }))
      .sort((a, b) => b.goals - a.goals);

    const results = sortedScores.map((entry, index) => ({
      ...entry,
      points: Math.max(0, sortedScores.length - index),
    }));

    setHistory((prev) => [
      {
        id: createMatchId(),
        playedAt: formatTimeStamp(new Date()),
        results,
      },
      ...prev,
    ]);
  }

  return (
    <div className={styles.page}>
      <Head>
        <title>Kicker Arena</title>
        <link rel="icon" href="/dog.png" />
      </Head>

      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Kicker Club</p>
            <h1>Kicker Arena</h1>
            <p className={styles.subtitle}>
              Wähle bis zu fünf Spieler per Zufall, trage die Ergebnisse ein und
              lass die Rangliste automatisch leuchten.
            </p>
          </div>
          <div className={styles.heroCard}>
            <div>
              <p className={styles.heroLabel}>Aktive Spieler</p>
              <p className={styles.heroValue}>{players.length}</p>
            </div>
            <div>
              <p className={styles.heroLabel}>Gespeicherte Spiele</p>
              <p className={styles.heroValue}>{history.length}</p>
            </div>
          </div>
        </header>

        <section className={styles.grid}>
          <div className={styles.card}>
            <h2>Spieler-Pool</h2>
            <p className={styles.cardHint}>
              Pflege deinen Kader und mixe neue Namen dazu.
            </p>
            <form className={styles.inlineForm} onSubmit={handleAddPlayer}>
              <input
                type="text"
                placeholder="Spielername hinzufügen"
                value={newPlayer}
                onChange={(event) => setNewPlayer(event.target.value)}
              />
              <button type="submit" disabled={!canAddPlayer}>
                Hinzufügen
              </button>
            </form>
            <div className={styles.playerList}>
              {players.map((player) => (
                <div className={styles.playerPill} key={player}>
                  <span>{player}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePlayer(player)}
                    aria-label={`${player} entfernen`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <h2>Randomizer</h2>
            <p className={styles.cardHint}>
              Lege die Anzahl fest und lass das Team per Zufall wählen.
            </p>
            <div className={styles.selector}>
              <label htmlFor="player-count">Spieleranzahl</label>
              <input
                id="player-count"
                type="range"
                min="2"
                max="5"
                value={selectedCount}
                onChange={(event) =>
                  setSelectedCount(Number(event.target.value))
                }
              />
              <span>{selectedCount}</span>
            </div>
            <button
              className={styles.primaryButton}
              type="button"
              onClick={handleGeneratePlayers}
              disabled={!canGenerate}
            >
              Zufällig wählen
            </button>
            <div className={styles.selectedList}>
              {selectedPlayers.length === 0 ? (
                <p className={styles.emptyState}>
                  Noch keine Spieler ausgewählt.
                </p>
              ) : (
                selectedPlayers.map((player) => (
                  <div className={styles.selectedItem} key={player}>
                    <span>{player}</span>
                    <input
                      type="number"
                      min="0"
                      value={scores[player] ?? 0}
                      onChange={(event) =>
                        handleScoreChange(player, event.target.value)
                      }
                    />
                  </div>
                ))
              )}
            </div>
            <button
              className={styles.secondaryButton}
              type="button"
              onClick={handleSaveMatch}
              disabled={!canSaveMatch}
            >
              Ergebnis speichern
            </button>
          </div>
        </section>

        <section className={styles.grid}>
          <div className={styles.card}>
            <h2>Rangliste</h2>
            <p className={styles.cardHint}>
              Punkte werden pro Spiel automatisch vergeben (1. Platz = 5
              Punkte).
            </p>
            <div className={styles.rankingList}>
              {ranking.length === 0 ? (
                <p className={styles.emptyState}>Noch keine Daten vorhanden.</p>
              ) : (
                ranking.map((entry, index) => (
                  <div className={styles.rankingRow} key={entry.name}>
                    <span className={styles.rankBadge}>{index + 1}</span>
                    <div>
                      <p className={styles.rankingName}>{entry.name}</p>
                      <p className={styles.rankingMeta}>
                        {entry.matches} Spiele · {entry.goals} Tore
                      </p>
                    </div>
                    <span className={styles.rankingPoints}>
                      {entry.points} Pkt
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={styles.card}>
            <h2>Spielverlauf</h2>
            <p className={styles.cardHint}>
              Die letzten Ergebnisse bleiben hier sichtbar.
            </p>
            <div className={styles.historyList}>
              {history.length === 0 ? (
                <p className={styles.emptyState}>Noch keine Spiele erfasst.</p>
              ) : (
                history.map((match) => (
                  <div className={styles.historyCard} key={match.id}>
                    <div className={styles.historyHeader}>
                      <span>{match.playedAt}</span>
                      <span>{match.results.length} Spieler</span>
                    </div>
                    <ul>
                      {match.results.map((entry) => (
                        <li key={entry.name}>
                          <span>{entry.name}</span>
                          <span>{entry.goals} Tore</span>
                          <span>{entry.points} Pkt</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
