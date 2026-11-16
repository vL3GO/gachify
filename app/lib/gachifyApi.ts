/** Development requests go through Vite's local server; production keeps the existing API. */
export function gachifyApi(file:'validate-uid.php'|'pity-import.php'|'community.php'):string {
  return import.meta.env.DEV?`/__gachify/${file}`:`https://api.gachify.sa/${file}`;
}
