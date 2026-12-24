import React from 'react';

const cards = [
  { key: 'deployments', label: 'Total deployments', icon: '↗', tone: 'blue' },
  { key: 'incidents', label: 'Active incidents', icon: '!', tone: 'amber' },
  { key: 'successRate', label: 'Success rate', icon: '✓', tone: 'green' },
];

export default function StatsCards({ stats, loading }) {
  return (
    <section className="stats-grid" aria-label="Deployment overview">
      {cards.map((card) => (
        <article className="stat-card" key={card.key}>
          <div className={`stat-icon ${card.tone}`} aria-hidden="true">{card.icon}</div>
          <div>
            <p className="stat-label">{card.label}</p>
            <strong className="stat-value">
              {loading ? <span className="skeleton skeleton-number" /> : stats[card.key]}
              {card.key === 'successRate' && !loading && <span className="stat-suffix">%</span>}
            </strong>
          </div>
          <span className="stat-caption">
            {card.key === 'deployments' ? 'Across all environments' : card.key === 'incidents' ? 'Needs attention' : 'Successful releases'}
          </span>
        </article>
      ))}
    </section>
  );
}
