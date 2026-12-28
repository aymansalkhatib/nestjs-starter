/**
 * Joins the Postman collection of every module into one file to import. `--check`
 * changes nothing and fails when that file is out of date (CI).
 */
import { globSync, readFileSync, writeFileSync } from 'node:fs';

const MODULE_COLLECTIONS = 'src/modules/*/postman/*.postman_collection.json';
const OUTPUT = 'postman/nestjs-starter.postman_collection.json';

interface Collection {
  info: { _postman_id: string; name: string; description: string; schema: string };
  item: unknown[];
}

function read<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function join(paths: string[]): Collection {
  const { name, description } = read<{ name: string; description: string }>('package.json');
  const modules = paths.map((path) => read<Collection>(path));

  return {
    info: {
      // Fixed, so importing a newer version replaces the old one.
      _postman_id: '479df4eb-bac2-46af-a7e9-0513a5ea54ba',
      name,
      description: `${description}\n\nSet \`base_url\` in an environment and sign in: the tokens are saved for you.`,
      schema: modules[0].info.schema,
    },
    item: modules.map(({ info, item }) => ({
      name: info.name,
      description: info.description,
      item,
    })),
  };
}

const collection = `${JSON.stringify(join(globSync(MODULE_COLLECTIONS).sort()), null, 2)}\n`;

if (!process.argv.includes('--check')) {
  writeFileSync(OUTPUT, collection);
  console.log(`Wrote ${OUTPUT}`);
} else if (readFileSync(OUTPUT, 'utf8') !== collection) {
  console.error(`${OUTPUT} is out of date: run \`npm run postman:sync\``);
  process.exit(1);
}
