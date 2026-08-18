import { Font } from '@react-pdf/renderer';
// `?inline` forces a base64 data: URI at build time, so PDF generation never
// depends on a network fetch (dev server, CDN, or otherwise) to load a glyph.
import archivoVariable from '../assets/fonts/Archivo-Variable.ttf?inline';
import instrumentSansVariable from '../assets/fonts/InstrumentSans-Variable.ttf?inline';
import plexMonoRegular from '../assets/fonts/IBMPlexMono-Regular.ttf?inline';
import plexMonoMedium from '../assets/fonts/IBMPlexMono-Medium.ttf?inline';

let registered = false;

/** Registers the app's brand fonts with @react-pdf/renderer, once, from local assets. */
export function registerDocumentFonts() {
  if (registered) return;
  Font.register({ family: 'Archivo', src: archivoVariable });
  Font.register({ family: 'Instrument Sans', src: instrumentSansVariable });
  Font.register({
    family: 'IBM Plex Mono',
    fonts: [
      { src: plexMonoRegular, fontWeight: 400 },
      { src: plexMonoMedium, fontWeight: 500 },
    ],
  });
  registered = true;
}
