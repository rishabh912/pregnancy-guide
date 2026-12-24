import { useEffect, useRef } from 'react';
import Header from './components/Header.jsx';
import TabBar from './components/TabBar.jsx';
import { NotReviewed } from './components/notes.jsx';
import { usePageScroll, useRoute } from './lib/router.js';
import { useStore } from './lib/store.js';
import HomeHero from './pages/HomeHero.jsx';
import Welcome from './pages/Welcome.jsx';
import { PAGES } from './pages/index.js';

export default function App() {
  const { hash, name, id } = useRoute();
  const { ok, size } = useStore();
  const main = useRef(null);
  usePageScroll(main);

  useEffect(() => {
    document.documentElement.dataset.size = size;
  }, [size]);

  // The urgent signs are never held back by the first-visit notice.
  const welcome = !ok && name !== 'urgent-signs';
  const Page = PAGES[name] ?? PAGES.home; // an unknown address opens the home page

  return (
    <>
      <Header />
      <NotReviewed />
      {!welcome && Page === PAGES.home && <HomeHero />}
      <main ref={main} tabIndex={-1}>
        {welcome ? <Welcome /> : <Page key={hash} id={id} />}
      </main>
      <TabBar route={name} />
    </>
  );
}
