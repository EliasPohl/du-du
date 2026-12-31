/** Jede Übersetzung nur einmal. HanDeDict führt manche Wörter in mehreren Zeilen, 墙 hieß dadurch „Mauer; Wand; Mauer; Wand“. */
export const distinct = (text) => [...new Set(text.split('; '))].join('; ');
