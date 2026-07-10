import React from "react";
import Icon from "./Icon.jsx";

export default function LevelUpCeremony({ levelUp, onClose }) {
  if (!levelUp) return null;
  return (
    <div className="levelup-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="levelup-card card" role="dialog" aria-modal="true" aria-labelledby="levelup-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="levelup-icon"><Icon name="sparkles" size={22} /></div>
        <div className="mono vault-label">LEVEL UP</div>
        <h2 id="levelup-title" className="serif">
          Level {levelUp.oldRank.level}: {levelUp.oldRank.name} to Level {levelUp.newRank.level}: {levelUp.newRank.name}
        </h2>
        <p>{levelUp.newRank.unlock}</p>
        <div className="levelup-next">
          <span className="mono">Next target</span>
          <strong>{levelUp.nextRank ? `Level ${levelUp.nextRank.level}: ${levelUp.nextRank.name}` : "Max clearance reached"}</strong>
        </div>
        <button className="vault-primary" type="button" onClick={onClose}>Continue</button>
      </section>
    </div>
  );
}
