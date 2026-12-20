import NextLink from 'next/link';
import { localizeHref, t, type Locale } from '@/lib/i18n';
import type { Global, Property } from '@/lib/types';
import { ArrowLeft } from './Icons';
import { ImageSlider } from './ImageSlider';
import { Media } from './Media';
import { RichText } from './RichText';
import { SiteBlock } from './sections/SiteBlock';
import { SmartLink } from './SmartLink';
import styles from './PropertyDetail.module.css';

export const PROPERTIES_PATH = '/portfolio/our-properties';

/**
 * A property's page (2.1.X wireframe): back link and name with the key facts beside them, the photos,
 * the overview, Location & Connectivity, then the leasing and tenant support cards from Global.
 * Parts with nothing filled in are left out; the photos show a grey box until some are uploaded.
 */
export function PropertyDetail({ property, global, lang }: { property: Property; global: Global | null; lang: Locale }) {
  const words = t(lang);
  const place = [property.propertyType, [property.city, property.country].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
  const area = property.grossLeasableArea ? `${new Intl.NumberFormat(lang === 'fr' ? 'fr-CA' : 'en-US').format(property.grossLeasableArea)} ${words.squareFeet}` : null;
  // Each property can link its own supplemental schedule; otherwise the site-wide one in Global.
  const schedule = property.supplementalSchedule?.url ? property.supplementalSchedule : global?.supplementalSchedule?.url ? global.supplementalSchedule : null;
  const images = property.images ?? [];

  return (
    <>
      <header className={`container ${styles.head}`}>
        <div>
          <NextLink href={localizeHref(PROPERTIES_PATH, lang)} className={styles.back}><ArrowLeft />{words.backToProperties}</NextLink>
          <h1 className={styles.name}>{property.name}</h1>
        </div>
        <div className={styles.facts}>
          {place && <p>{place}</p>}
          {property.address && <p>{property.address}</p>}
          {area && <p>{area}</p>}
          {schedule && <SmartLink link={schedule} lang={lang} arrow className={`link-arrow ${styles.schedule}`} />}
        </div>
      </header>

      <ImageSlider label={words.photos.replace('{name}', property.name)} dotLabel={words.showPhoto}>
        {images.length
          ? images.map((image, i) => <Media key={i} media={image} lang={lang} alt={property.name} />)
          : <Media lang={lang} />}
      </ImageSlider>

      {property.description?.length ? (
        <section className="section">
          <div className={`container ${styles.overview}`}>
            <Media media={property.overviewImage} lang={lang} alt={property.name} className={styles.overviewImage} />
            <div>
              <h2 className={styles.heading}>{words.propertyOverview}</h2>
              <RichText blocks={property.description} lang={lang} className={styles.description} />
            </div>
          </div>
        </section>
      ) : null}

      {property.locationDetails?.length ? (
        <section className="section">
          <div className="container">
            <div className={styles.location}>
              <h2 className={styles.heading}>{words.locationConnectivity}</h2>
              <table className={styles.table}>
                <tbody>
                  {property.locationDetails.map((row) => (
                    <tr key={row.id}><th scope="row">{row.label}</th><td>{row.value}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      <SiteBlock section={{ block: 'Leasing and tenant support' }} lang={lang} />
    </>
  );
}
