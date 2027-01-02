/**
 * Ob dieser Browser zuhören kann. Chrome, Edge und Safari nennen ihre Spracherkennung `webkitSpeechRecognition`. Firefox bietet seit Version 160
 * auch eine an, ohne diesen Vorsatz. Sie hört aber nur zu, wenn eine Seite vorher ein Sprachpaket laden lässt, und meldet sich sonst nie (ADR 0009).
 */
export const hasRecognizer = (): boolean => (globalThis as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition !== undefined;
