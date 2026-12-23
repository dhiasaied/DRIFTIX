import { useEffect, useState } from 'react';
import Experience from './three/Experience.jsx';
import Landing from './ui/Landing.jsx';
import Loader from './ui/Loader.jsx';
import Race from './ui/Race.jsx';
import { setSound, unlock } from './lib/audio.js';
import { useStore } from './store/useStore.js';

export default function App() {
  const screen = useStore((s) => s.screen);
  const sound = useStore((s) => s.sound);
  const [fonts, setFonts] = useState(false);

  // Canvas textures draw lettering, so the fonts have to be there first.
  useEffect(() => {
    const go = () => setFonts(true);
    Promise.all([document.fonts.load('900 40px "Londrina Solid"'), document.fonts.load('18px "Patrick Hand"')]).then(go, go);
    const timer = setTimeout(go, 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => setSound(sound), [sound]);
  useEffect(() => {
    const events = ['pointerdown', 'keydown'];
    events.forEach((e) => addEventListener(e, unlock));
    return () => events.forEach((e) => removeEventListener(e, unlock));
  }, []);

  return (
    <>
      {fonts && <Experience />}
      <div className={`vignette ${screen}`} aria-hidden="true" />
      {screen === 'landing' ? <Landing /> : <Race />}
      <div className="flap flap-top" aria-hidden="true"><b>DRIFTIX</b></div>
      <div className="flap flap-bottom" aria-hidden="true"><span>This side up</span></div>
      <Loader />
    </>
  );
}
