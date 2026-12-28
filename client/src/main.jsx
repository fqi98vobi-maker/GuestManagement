import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, url } from './api.js';
import { T } from './i18n.js';
import MapView, { placed } from './components/MapView.jsx';
import Calendar from './components/Calendar.jsx';
import PhotoCarousel from './components/PhotoCarousel.jsx';
import Summary from './components/Summary.jsx';
import Register from './pages/Register.jsx';
import Admin from './admin/Admin.jsx';
import './style.css';
import './design.css';

const Facts = ({ g, t }) => (
  <dl className="facts">
    {[
      [t.price, g.price ? `₩${g.price.toLocaleString()}` : t.ask],
      ...(g.weekendPrice ? [[t.weekend, `₩${g.weekendPrice.toLocaleString()}`]] : []),
      [t.capacity, g.capacity || t.ask],
      [t.period, g.openFrom || g.openTo ? `${g.openFrom || ''} ~ ${g.openTo || ''}` : t.always],
    ].map(([k, v]) => (
      <div key={k}>
        <dt>{k}</dt>
        <dd>{v}</dd>
      </div>
    ))}
  </dl>
);

function coverPhoto(g, say) {
  return [{ src: g.coverPhoto ? url(g.coverPhoto) : '/stay-visuals/stay.svg', alt: say(g.name) }];
}

function facilityPhotos(facility, say) {
  return (facility.photos || []).filter(Boolean).map((src) => ({
    src: url(src),
    alt: say(facility.name) || '',
  }));
}

function guesthouseFacilityPhotos(facilities, say) {
  return facilities.flatMap((facility) =>
    facilityPhotos(facility, say).map((photo) => ({
      ...photo,
      title: say(facility.name),
      description: say(facility.description),
    })),
  );
}

function GuesthouseCard({ g, say, t, featured = false }) {
  const facilities = g.facilities || [],
    amenities = g.amenities || [],
    facilityGallery = guesthouseFacilityPhotos(facilities, say),
    facilitiesWithoutPhotos = facilities.filter((facility) => !facility.photos?.some(Boolean)),
    detailsHref = `#/house/${g._id}`;
  return (
    <article className={`guesthouse-card ${featured ? 'home-stay' : 'stay'}`}>
      <div className={featured ? 'home-stay-image' : 'stay-image'}>
        <PhotoCarousel
          photos={coverPhoto(g, say)}
          previousLabel={t.previousPhoto}
          nextLabel={t.nextPhoto}
          slideLabel={t.photoNumber}
          illustrationLabel={t.illustration}
        />
        <span className={`badge ${g.status}`}>{t[g.status]}</span>
      </div>
      <div className={`guesthouse-card-content ${featured ? 'home-stay-content' : 'stay-content'}`}>
        <span className="home-stay-location">{g.address || t.homeLocation}</span>
        {featured ? (
          <h3 className="guesthouse-card-title"><a href={detailsHref}>{say(g.name)}</a></h3>
        ) : (
          <h2 className="guesthouse-card-title"><a href={detailsHref}>{say(g.name)}</a></h2>
        )}
        {say(g.summary) && <p className="card-summary">{say(g.summary)}</p>}
        {say(g.description) && <p className="card-description">{say(g.description)}</p>}
        <Facts g={g} t={t} />
        {amenities.length > 0 && (
          <div className="guesthouse-card-amenities">
            <h4>{t.amen}</h4>
            <ul className="chips">
              {amenities.map((amenity, index) => <li key={index}>{say(amenity)}</li>)}
            </ul>
          </div>
        )}
        {say(g.guide) && (
          <details className="guesthouse-card-guide">
            <summary>{t.info}</summary>
            <p>{say(g.guide)}</p>
          </details>
        )}
        <a className="guesthouse-card-link" href={detailsHref}>
          {t.viewDetails} <span aria-hidden="true">→</span>
        </a>
      </div>
      <section className="guesthouse-card-facilities">
        <div className="guesthouse-card-section-heading">
          <h3>{t.facilities}</h3>
          <span>{facilities.length}</span>
        </div>
        {facilityGallery.length > 0 && (
          <div className="guesthouse-card-facility-gallery">
            <PhotoCarousel
              photos={facilityGallery}
              previousLabel={t.previousPhoto}
              nextLabel={t.nextPhoto}
              slideLabel={t.photoNumber}
              illustrationLabel={t.illustration}
              showCaption
            />
          </div>
        )}
        {facilitiesWithoutPhotos.length > 0 && (
          <div className="guesthouse-card-facility-text">
            {facilitiesWithoutPhotos.map((facility) => (
              <article key={facility._id}>
                <h4>{say(facility.name)}</h4>
                <p>{say(facility.description)}</p>
              </article>
            ))}
          </div>
        )}
        {!facilities.length && (
          <p className="guesthouse-card-empty">{t.noFacilities}</p>
        )}
      </section>
    </article>
  );
}

function App() {
  const [l, setL] = useState('en'),
    [hash, setHash] = useState(location.hash),
    [list, setList] = useState([]),
    [done, setDone] = useState(null),
    [fail, setFail] = useState(false),
    [site, setSite] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  useEffect(() => {
    const on = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const t = T[l],
    [, page = '', id] = hash.split('/');
  useEffect(() => {
    if (page === 'admin') return;
    api('/guesthouses').then(
      (x) => {
        setList(x);
        setFail(false);
      },
      () => setFail(true),
    );
  }, [page]);
  // 관리자 화면에서 바꾼 사이트 설정을 바로 반영
  const admin = page === 'admin';
  const [langSet, setLangSet] = useState(false);
  useEffect(() => {
    api('/settings').then(
      (s) => {
        setSite(s);
        if (!langSet) setL((admin ? s.adminLang : s.publicLang) === 'en' ? 'en' : s.publicLang || s.adminLang ? 'zh' : 'en');
        setLangSet(true);
      },
      () => {},
    );
  }, [admin]);
  useEffect(() => {
    document.documentElement.lang = l;
    document.title = site.siteName?.[l] || site.siteName?.en || 'Guesthouse';
  }, [l, site]);
  const say = (v) => v?.[l] || v?.en;
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const maxPriceValue = maxPrice === '' ? null : Number(maxPrice);
  const minCapacityValue = minCapacity === '' ? null : Number(minCapacity);
  const visibleList = list.filter((stay) => {
    const searchable = [say(stay.name), stay.address, say(stay.summary)].filter(Boolean).join(' ').toLowerCase();
    const matchesSearch = !normalizedSearch || searchable.includes(normalizedSearch);
    const hasPrice = stay.price != null && Number.isFinite(Number(stay.price));
    const matchesPrice =
      maxPriceValue === null ||
      (Number.isFinite(maxPriceValue) && hasPrice && Number(stay.price) <= maxPriceValue);
    const matchesCapacity =
      minCapacityValue === null ||
      (Number.isFinite(minCapacityValue) &&
        (stay.capacity === 0 || Number(stay.capacity) >= minCapacityValue));
    return matchesSearch && matchesPrice && matchesCapacity;
  });
  const g = list.find((x) => x._id === id);
  if (page === 'admin') return <Admin l={l} toggle={() => setL(l === 'en' ? 'zh' : 'en')} />;
  return (
    <main className="public-site dark-theme">
      <nav className="site-nav" aria-label={l === 'en' ? 'Main navigation' : '主导航'}>
        <a className="brand" href="#/">{site.siteName?.[l] || site.siteName?.en || 'Guesthouse'}</a>
        <div className="site-links">
          <a href="#/list">{t.list}</a>
          <a href="#/register">{t.manageBooking}</a>
        </div>
        <button className="language-toggle" onClick={() => setL(l === 'en' ? 'zh' : 'en')}>
          {l === 'en' ? '中文' : 'English'}
        </button>
      </nav>
      {fail && <p role="alert">{t.offline}</p>}
      {page === '' && (
        <>
          <header className="hero">
            <div className="hero-copy">
              <span className="eyebrow">{t.stayThoughtfully}</span>
              <h1>{site.siteName?.[l] || site.siteName?.en || t.hero}</h1>
              <p>{say(site.intro) || t.intro}</p>
              <div className="hero-actions">
                <a className="cta" href="#/list">{t.browse}</a>
                <a className="cta secondary" href="#/register">{t.manageBooking}</a>
              </div>
            </div>
            <a className="hero-scroll" href="#home-featured">
              <span aria-hidden="true">↓</span> {t.homeDiscover}
            </a>
          </header>
          <section className="home-featured" id="home-featured">
            <header className="home-section-heading">
              <div>
                <span className="eyebrow">{t.homeFeaturedLabel}</span>
                <h2>{t.homeFeaturedTitle}</h2>
                <p>{t.homeFeaturedIntro}</p>
              </div>
              <a className="home-text-link" href="#/list">{t.homeViewAll} <span aria-hidden="true">→</span></a>
            </header>
            <div className="home-stays">
              {list.slice(0, 3).map((x) => (
                <GuesthouseCard key={x._id} g={x} say={say} t={t} featured />
              ))}
              {!list.length && (
                <p className="home-empty">{fail ? t.offline : t.homeNoStays}</p>
              )}
            </div>
          </section>
          <section className="home-benefits">
            <div className="home-section-heading">
              <div>
                <span className="eyebrow">{t.homeWhyEyebrow}</span>
                <h2>{t.homeWhyTitle}</h2>
              </div>
            </div>
            <div className="home-benefit-grid">
              {[
                [t.homeWhyBrowseTitle, t.homeWhyBrowseBody],
                [t.homeWhyDetailsTitle, t.homeWhyDetailsBody],
                [t.homeWhyBookingTitle, t.homeWhyBookingBody],
              ].map(([title, body], index) => (
                <article className="home-benefit" key={title}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </section>
          <section className="home-cta">
            <div>
              <span className="eyebrow">{t.stayThoughtfully}</span>
              <h2>{t.homeFinalTitle}</h2>
              <p>{t.homeFinalBody}</p>
            </div>
            <a className="cta" href="#/list">{t.browse} <span aria-hidden="true">→</span></a>
          </section>
          <footer className="home-footer">© {new Date().getFullYear()} {site.siteName?.[l] || site.siteName?.en || 'Guesthouse'}</footer>
        </>
      )}
      {page === 'list' && (
        <section className="page-content public-list">
          <header className="page-heading">
            <div>
              <span className="eyebrow">{t.stayThoughtfully}</span>
              <h1>{t.list}</h1>
              <p>{t.intro}</p>
            </div>
          </header>
          <div className="list-filters" role="search">
            <label>
              {t.searchNameOrPlace}
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>
            <label>
              {t.maxNightlyPrice}
              <input
                type="number"
                min="0"
                step="1000"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              />
            </label>
            <label>
              {t.minimumGuests}
              <input
                type="number"
                min="1"
                step="1"
                value={minCapacity}
                onChange={(event) => setMinCapacity(event.target.value)}
              />
            </label>
            <button
              className="list-filter-reset"
              type="button"
              onClick={() => {
                setSearchTerm('');
                setMaxPrice('');
                setMinCapacity('');
              }}
            >
              {t.clearFilters}
            </button>
          </div>
          {visibleList.map((x) => (
            <GuesthouseCard key={x._id} g={x} say={say} t={t} />
          ))}
          {!visibleList.length && <p className="list-no-results">{t.noSearchResults}</p>}
        </section>
      )}
      {page === 'house' && g && (
        <article className="page-content house-page">
          <div className="cover">
            <PhotoCarousel
              photos={coverPhoto(g, say)}
              previousLabel={t.previousPhoto}
              nextLabel={t.nextPhoto}
              slideLabel={t.photoNumber}
              illustrationLabel={t.illustration}
            />
            <h1>{say(g.name)}</h1>
          </div>
          <div className="detail">
            <div>
              <h2>{t.about}</h2>
              <p>{say(g.description)}</p>
              {g.facilities.length > 0 && (
                <>
                  <h2>{t.facilities}</h2>
                  <div className="facilities">
                    {g.facilities.map((x) => {
                      const photos = facilityPhotos(x, say);
                      return (
                        <article className={`facility-card${photos.length ? ' has-photos' : ''}`} key={x._id}>
                          {photos.length > 0 && (
                            <div className="facility-gallery">
                              <PhotoCarousel
                                photos={photos}
                                previousLabel={t.previousPhoto}
                                nextLabel={t.nextPhoto}
                                slideLabel={t.photoNumber}
                                illustrationLabel={t.illustration}
                              />
                            </div>
                          )}
                          <div className="facility-copy">
                            <h3>{say(x.name)}</h3>
                            <p>{say(x.description)}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
          {g.amenities.length > 0 && (
            <>
              <h2>{t.amen}</h2>
              <ul className="chips">
                {g.amenities.map((a, i) => (
                  <li key={i}>{say(a)}</li>
                ))}
              </ul>
            </>
          )}
          {say(g.guide) && (
            <>
              <h2>{t.info}</h2>
              <p>{say(g.guide)}</p>
            </>
          )}
              <h2>{t.where}</h2>
              <p>{g.address}</p>
              {placed(g) && (
                <>
                  <MapView
                    key={g._id}
                    points={[{ lat: g.lat, lng: g.lng, label: say(g.name) }]}
                    clockwiseLabel={t.rotateClockwise}
                    counterclockwiseLabel={t.rotateCounterclockwise}
                  />
                  <p>
                    <a href={`https://www.openstreetmap.org/directions?to=${g.lat}%2C${g.lng}`} target="_blank" rel="noreferrer">
                      {t.route}
                    </a>
                  </p>
                </>
              )}
            </div>
            <aside className="book">
              <span className={`badge ${g.status}`}>{t[g.status]}</span>
              <Facts g={g} t={t} />
              <Calendar key={g._id} id={g._id} t={t} />
              {['open', 'full'].includes(g.status) ? (
                <a className="cta" href={`#/register/${g._id}`}>
                  {t.reg}
                </a>
              ) : (
                <p role="alert">{t.blocked}</p>
              )}
            </aside>
          </div>
        </article>
      )}
      {page === 'register' && (
        <Register
          key={id || 'new'}
          preset={id}
          trip={{ guesthouse: '', checkIn: '', checkOut: '' }}
          list={list}
          t={t}
          l={l}
          retentionDays={site.retentionDays ?? 0}
          onDone={(r) => {
            setDone(r);
            location.hash = '#/success';
          }}
        />
      )}
      {((page === 'house' && !g && list.length > 0) || (page === 'success' && !done)) && (
        <p>
          {t.missing} <a href="#/">{t.home}</a>
        </p>
      )}
      {page === 'success' && done && (
        <section className="panel">
          <h1>{t.done}</h1>
          <p>{t.checkStatusLater}</p>
          <Summary r={done} list={list} t={t} l={l} />
          <a className="cta secondary" href="#/register">{t.manageBooking}</a>
        </section>
      )}
      {page !== '' && (
        <footer>
          © {new Date().getFullYear()} {say(site.siteName) || 'Guesthouse'}
        </footer>
      )}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
