import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Aktuelle Zeit, die beim Zurückkehren in die App und jede Minute neu gelesen wird. Android hält die App oft über
 * Nacht im Speicher; ohne das zeigte die Startseite am Morgen noch Gruß, Minuten und fällige Wörter von gestern.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => { if (AppState.currentState !== 'background') setNow(new Date()); };
    const timer = setInterval(tick, 60_000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setNow(new Date()); });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return now;
}
