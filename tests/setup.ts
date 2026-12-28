import * as locales from '../frontend/locales';
import { useWords } from '../frontend/i18n';
// The tests read the texts at once, where a browser waits for them.
useWords(locales);
