const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
export const money = (n: number) => (n === 0 ? 'Free' : inr.format(n).replace('.00', ''));

export const hasStarted = (iso: string) => new Date(iso).getTime() <= Date.now();

export const parts = (iso: string) => {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString('en-IN', { day: '2-digit' }),
    month: d.toLocaleDateString('en-IN', { month: 'short' }),
    weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
    time: d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
    full: d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
  };
};

/** ISO (UTC) -> value for <input type="datetime-local"> in the viewer's timezone. */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const categoryColor: Record<string, string> = {
  concert: '#3d2ee6',
  conference: '#0b6e72',
  sports: '#b84a0b',
  theatre: '#9a1850',
};
export const colorFor = (category: string) => categoryColor[category] ?? '#475569';
