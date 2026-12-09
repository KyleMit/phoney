import { memo } from 'react';
import { useAppVisible, usePhone } from '@/shell/phone/context';
import { fmtLongDate } from '@/lib/time';
import { cityById, cityClock, handAngles, offsetLabel } from '../worldTime';
import { fmt12, fmtHm } from '../time';
import { useTicker } from '../useTicker';
import type { City } from '../types';
import clock from '../Clock.module.css';
import styles from './WorldTab.module.css';

interface Props {
  /** City ids, in the order they were added. */
  cities: readonly string[];
  /** Just added with "+": pops in. */
  fresh: number | string | null;
}

/** The hour marks, every 30° (static, so built once). */
const TICKS = Array.from({ length: 12 }, (_, i) => ({
  deg: i * 30,
  style: { transform: `rotate(${i * 30}deg) translateY(-98px)` },
}));

/** Analog face, the time and date here, and a card per city. Ticks each second while on screen. */
export const WorldTab = memo(function WorldTab({ cities, fresh }: Props) {
  const visible = useAppVisible();
  const [now] = useTicker(visible ? 1000 : null);
  const d = new Date(now);
  // City cards only re-render when the minute changes.
  const minute = now - (now % 60_000);
  return (
    <>
      <div className={styles.top}>
        <AnalogFace now={now} />
        <div className={styles.now}>{fmtHm(d.getHours(), d.getMinutes())}</div>
        <div className={styles.date}>{fmtLongDate(d)}</div>
      </div>
      <div className={styles.list}>
        {cities.map((id) => {
          const city = cityById(id);
          return city && <CityRow key={id} city={city} at={minute} fresh={fresh === id} />;
        })}
      </div>
    </>
  );
});

const AnalogFace = memo(function AnalogFace({ now }: { now: number }) {
  const a = handAngles(new Date(now));
  return (
    <div className={styles.face} data-testid="clock-face">
      {TICKS.map((t) => (
        <div key={t.deg} className={styles.tick} style={t.style} />
      ))}
      <div className={styles.hourHand} style={{ transform: `rotate(${a.hour}deg)` }} />
      <div className={styles.minuteHand} style={{ transform: `rotate(${a.minute}deg)` }} />
      <div className={styles.secondHand} style={{ transform: `rotate(${a.second}deg)` }} />
      <div className={styles.pin} />
    </div>
  );
});

const CityRow = memo(function CityRow({
  city,
  at,
  fresh,
}: {
  city: City;
  at: number;
  fresh: boolean;
}) {
  const phone = usePhone();
  const t = cityClock(city, at);
  const tap = () => {
    const c = cityClock(city, Date.now());
    phone.sound('tap');
    phone.toast(`It’s ${fmt12(c.h, c.m).time} in ${city.name} 🌍`);
  };
  return (
    <div className={fresh ? `${styles.city} ${clock.pop}` : styles.city} onClick={tap}>
      <div className={styles.cityText}>
        <div className={styles.cityName}>{city.name}</div>
        <div className={styles.cityOff}>{offsetLabel(t.diff)}</div>
      </div>
      <div className={styles.cityTime}>{fmtHm(t.h, t.m)}</div>
    </div>
  );
});
