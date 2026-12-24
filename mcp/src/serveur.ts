import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createInterface } from 'node:readline';
import { Refus } from './erreurs';
import { adresseValide, ajouterMaison, avec, fichierMaisons } from './ha';
import { creerServeur, reglage } from './outils';

declare const __MP_VERSION__: string;
/** Demande une ligne dans le terminal ; `cache` : rien ne s'affiche pendant la saisie. */
function demander(question: string, cache = false): Promise<string> {
  return new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY }), hidden = rl as unknown as { _writeToOutput(text: string): void };
    if (cache) { let shown = false; hidden._writeToOutput = () => { if (!shown) { shown = true; process.stdout.write(question); } }; }
    rl.question(question, answer => { rl.close(); if (cache) process.stdout.write('\n'); resolve(answer.trim()); });
  });
}
async function configurer() {
  if (!process.stdin.isTTY) throw new Refus('Lancez cette commande vous-même dans un terminal.');
  console.log('Réglage d’une maison pour MP Nexus. Le jeton reste sur cet ordinateur.\n');
  const nom = await demander('Nom de la maison : ') || 'Maison', adresse = adresseValide(await demander('Adresse (exemple http://homeassistant.local:8123) : '));
  const jeton = await demander('Jeton longue durée (collez-le, il ne s’affiche pas, puis Entrée) : ', true); if (!jeton) throw new Refus('Aucun jeton saisi : rien n’a été enregistré.');
  const m = { nom, adresse, jeton }, version = await avec(m, l => l.projet()).then(f => f.version);
  await ajouterMaison(m); console.log(`\nLiaison bonne, MP Nexus ${version}. Réglage écrit dans ${fichierMaisons()}`);
}
// La sortie standard appartient au protocole : une bibliothèque bavarde le casserait.
const enCommande = process.argv[2] === 'configurer';
if (!enCommande) console.log = console.info = console.debug = console.warn = (...args: unknown[]) => { process.stderr.write(`${args.join(' ')}\n`); };
for (const nom of ['MP_NEXUS_ADRESSE', 'MP_NEXUS_JETON', 'MP_NEXUS_NOM', 'MP_NEXUS_PLANS', 'MP_NEXUS_DWG2DXF', 'MP_NEXUS_DOSSIER']) { const value = reglage(nom); if (value) process.env[nom] = value; else delete process.env[nom]; }
try {
  if (enCommande) await configurer();
  else await creerServeur(typeof __MP_VERSION__ === 'string' ? __MP_VERSION__ : 'dev').connect(new StdioServerTransport());
} catch (error) { console.error((error as Error).message); process.exitCode = 1; }
