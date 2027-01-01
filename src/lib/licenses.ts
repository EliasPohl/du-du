// Quellen und Lizenzen der mitgelieferten Inhalte (Bildschirm „Quellen und Lizenzen“).
import { APACHE_LICENSE, ARPHIC_LICENSE, FONT_LICENSE, PACKAGE_LICENSES } from './package-licenses';

export type Source = { title: string; use: string; license: string; url: string };

const REPO = 'https://github.com/EliasPohl/du-du/tree/develop';

export const SOURCES: Source[] = [
  { title: 'HanDeDict', use: 'Deutsche Bedeutungen, von uns gekürzt und berichtigt', license: 'CC BY-SA 2.0, creativecommons.org/licenses/by-sa/2.0', url: 'https://github.com/gugray/HanDeDict' },
  { title: 'CC-CEDICT', use: 'Englische Bedeutungen und Aussprache, von uns gekürzt', license: 'CC BY-SA 4.0, creativecommons.org/licenses/by-sa/4.0', url: 'https://www.mdbg.net/chinese/dictionary?page=cc-cedict' },
  { title: 'complete-hsk-vocabulary', use: 'Aufbereitete Wortliste', license: 'MIT, © Yanis Zafirópulos', url: 'https://github.com/drkameleon/complete-hsk-vocabulary' },
  { title: 'Unsere Fassung der Wortliste', use: 'Zum freien Herunterladen und Weitergeben', license: 'CC BY-SA, wie die Wörterbücher', url: `${REPO}/assets/data` },
  { title: 'Make Me a Hanzi', use: 'Strichfolge der Schriftzeichen', license: 'Strichformen aus Schriften von Arphic Technology, Arphic Public License', url: 'https://github.com/skishore/makemeahanzi' },
  { title: 'Unsere Fassung der Strichfolge', use: 'Im Dezember 2026 auf die Zeichen der App beschränkt und verpackt, frei zum Herunterladen', license: 'Arphic Public License', url: `${REPO}/assets/strokes` },
  { title: 'Kokoro v1.1-zh', use: 'Stimmen beim Vorlesen, am Computer erzeugt', license: 'Apache License 2.0', url: 'https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh' },
  { title: 'Figtree und Noto Serif SC', use: 'Schriften, Figtree um einige Pinyin-Buchstaben ergänzt, Noto Serif SC verkleinert', license: 'SIL Open Font License 1.1', url: 'https://openfontlicense.org' },
  { title: 'Material Design Icons', use: 'Symbole', license: 'Apache License 2.0, © Pictogrammers', url: 'https://pictogrammers.com/docs/general/license/' },
];

/** Alle Programmpakete mit ihren Copyright-Zeilen, darunter je Lizenz einmal der volle Text. */
const packages = PACKAGE_LICENSES.map((g) => `${g.packages.map((p) => (p.notice ? `${p.name}: ${p.notice}` : p.name)).join('\n')}\n\n${g.text}`).join('\n\n\n');

/**
 * Ein langer Text in Stücken, höchstens so hoch wie der Bildschirm: Ein höheres Element hält die Vorlesefunktion auf Android beim Wischen auf. Geteilt wird
 * an Leerzeilen, eine lange Liste auch zwischen zwei Zeilen. `gap`: Davor war eine Leerzeile.
 */
export const paragraphs = (text: string, most = 600): { text: string; gap: boolean }[] =>
  text.trim().split(/(?:\r?\n){2,}/).flatMap((block, b) => {
    const out: string[] = [];
    for (const line of block.split(/\r?\n/)) {
      if (out.length && out[out.length - 1].length + line.length < most) out[out.length - 1] += `\n${line}`;
      else out.push(line);
    }
    return out.map((part, i) => ({ text: part, gap: b > 0 && i === 0 }));
  });

/** Volle Texte zum Aufklappen. Die Lizenzen verlangen, dass sie beiliegen. */
export const LICENSE_TEXTS: { title: string; use: string; text: string }[] = [
  { title: 'Programmpakete', use: 'React Native, Expo und andere, meist MIT', text: packages },
  { title: 'Apache License 2.0', use: 'Kokoro, Symbole und Bausteine von Android', text: APACHE_LICENSE },
  { title: 'Arphic Public License', use: 'Strichfolge', text: ARPHIC_LICENSE },
  { title: 'SIL Open Font License 1.1', use: 'Schriften', text: FONT_LICENSE },
];
