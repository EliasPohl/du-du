import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

/** Ob dieses Gerät eine Spracherkennung hat. */
export const hasRecognizer = (): boolean => ExpoSpeechRecognitionModule.isRecognitionAvailable();
