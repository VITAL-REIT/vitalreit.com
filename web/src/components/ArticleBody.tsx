import { t, type Locale } from '@/lib/i18n';
import { mediaUrl } from '@/lib/strapi';
import type { ArticleBlock } from '@/lib/types';
import { Media } from './Media';
import { RichText } from './RichText';
import { SmartLink } from './SmartLink';
import styles from './ArticleBody.module.css';

/**
 * A YouTube or Vimeo link as a player address, or null for any other link.
 * YouTube uses its privacy-enhanced player, which sets no cookies until the video is played.
 */
export function embedUrl(link: string): string | null {
  let url: URL;
  try { url = new URL(link); } catch { return null; }
  const host = url.hostname.replace(/^(www|m)\./, '');
  const id = (value: string | null | undefined, pattern: RegExp) => (value && pattern.test(value) ? value : null);
  const youtubeId = /^[\w-]{11}$/;
  if (host === 'youtu.be') return wrap(id(url.pathname.slice(1), youtubeId));
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, value] = url.pathname.split('/');
    return wrap(kind === 'watch' ? id(url.searchParams.get('v'), youtubeId) : ['embed', 'shorts', 'live'].includes(kind) ? id(value, youtubeId) : null);
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const vimeoId = url.pathname.split('/').find((part) => /^\d+$/.test(part));
    return vimeoId ? `https://player.vimeo.com/video/${vimeoId}` : null;
  }
  return null;

  function wrap(youtube: string | null) { return youtube ? `https://www.youtube-nocookie.com/embed/${youtube}` : null; }
}

/** A news article's body (3.2.X wireframe): text, images and videos with captions, quotes and callouts, in a narrow column. */
export function ArticleBody({ blocks, lang }: { blocks: ArticleBlock[]; lang: Locale }) {
  if (!blocks.length) return null;
  return (
    <div className={styles.body}>
      {blocks.map((block) => <Block key={`${block.__component}-${block.id}`} block={block} lang={lang} />)}
    </div>
  );
}

function Block({ block, lang }: { block: ArticleBlock; lang: Locale }) {
  switch (block.__component) {
    case 'article.text': return <RichText blocks={block.body} lang={lang} />;
    case 'article.quote': return (
      <figure className={styles.quote}>
        <blockquote>{block.quote}</blockquote>
        {block.attribution && <figcaption>{block.attribution}</figcaption>}
      </figure>
    );
    case 'article.callout': return (
      <aside className={styles.callout}>
        {block.heading && <h2 className={styles.calloutHeading}>{block.heading}</h2>}
        <p>{block.text}</p>
      </aside>
    );
    case 'article.media': return <MediaBlock block={block} lang={lang} />;
    default: return null;
  }
}

function MediaBlock({ block, lang }: { block: Extract<ArticleBlock, { __component: 'article.media' }>; lang: Locale }) {
  const words = t(lang);
  const fileSrc = mediaUrl(block.file?.url);
  const embed = block.videoUrl ? embedUrl(block.videoUrl) : null;
  let content: React.ReactNode;
  if (fileSrc && block.file?.mime?.startsWith('video/')) {
    content = <video className={styles.frame} src={fileSrc} controls preload="metadata" aria-label={block.caption || words.video} />;
  } else if (block.file) {
    content = <Media media={block.file} lang={lang} className={styles.image} />;
  } else if (embed) {
    content = <iframe className={styles.frame} src={embed} title={block.caption || words.video} loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />;
  } else if (block.videoUrl) {
    // A video link that isn't YouTube or Vimeo: link to it rather than guess how to embed it.
    content = <SmartLink link={{ label: words.watchVideo, url: block.videoUrl, openInNewTab: true }} lang={lang} arrow className="link-arrow" />;
  } else {
    return null;
  }
  return (
    <figure className={styles.media}>
      {content}
      {block.caption && <figcaption className={styles.caption}>{block.caption}</figcaption>}
    </figure>
  );
}
