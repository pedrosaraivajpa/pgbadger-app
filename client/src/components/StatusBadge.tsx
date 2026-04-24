interface StatusBadgeProps {
  status: 'processing' | 'done' | 'error';
}

const config = {
  processing: { label: 'Processando...', color: 'var(--warning)', icon: '⏳' },
  done:       { label: 'Concluído',      color: 'var(--success)', icon: '✅' },
  error:      { label: 'Erro',           color: 'var(--error)',   icon: '❌' },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, color, icon } = config[status];
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      padding: '2px 10px',
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 600,
      background: `${color}22`,
      color,
      border: `1px solid ${color}44`,
    }}>
      {icon} {label}
    </span>
  );
}
