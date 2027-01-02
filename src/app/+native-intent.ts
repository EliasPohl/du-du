// Welche Seite sich öffnet, wenn die App startet oder Android ihr Fenster neu anlegt. Expo Router fragt hier jedes Mal nach.
import { Platform } from 'react-native';
import { firstPage } from '../ui/start-link';

export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  return initial && Platform.OS === 'android' ? firstPage() : path;
}
